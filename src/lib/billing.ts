import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { db, schema } from "./db";
import { stripe } from "./stripe";
import { env } from "./env";
import { logOps } from "./ops";
import { notifyText } from "./i18n/notify";
import type { Lang } from "./i18n/locales";
import { SPEED, PLANS, comparePlans, planFromPrice, planInForce, priceIdFor, effectivePlan, type PaidPlanKey } from "./plans";

/**
 * Pure: the subscription is set to end (and will not renew). Two ways Stripe records that: `cancel_at_period_end`
 * (our "Cancel subscription", the dashboard's "at period end") and `cancel_at`, a time — what Stripe's customer
 * portal ("Billing and invoices") sets, with `cancel_at_period_end` left false. 2026-11-15: a Max member cancelled
 * in the portal; reading only cancel_at_period_end kept him as renewing in our database (and on his account page).
 */
export function endsScheduled(sub: Pick<Stripe.Subscription, "cancel_at_period_end" | "cancel_at">): boolean {
  return Boolean(sub.cancel_at_period_end) || sub.cancel_at != null;
}

/**
 * Pure: the update that takes a scheduled end back, whichever way it was set (null when nothing is scheduled).
 * Clearing cancel_at_period_end clears the cancel_at Stripe filled in with it; a portal cancellation has only
 * cancel_at, which takes "" to unset — setting cancel_at_period_end false alone would leave it ending.
 */
export function keepGoingParams(sub: Pick<Stripe.Subscription, "cancel_at_period_end" | "cancel_at">): Stripe.SubscriptionUpdateParams | null {
  if (sub.cancel_at_period_end) return { cancel_at_period_end: false };
  if (sub.cancel_at != null) return { cancel_at: "" };
  return null;
}

/** Upsert a subscription row from a Stripe subscription object (idempotent). */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const userId = sub.metadata?.userId;
  if (!userId) return;
  const item = sub.items.data[0];
  const price = item?.price as (Stripe.Price & { metadata?: Record<string, string> }) | undefined;
  const pricePlan = planFromPrice(price ? { id: price.id, metadata: price.metadata, unit_amount: price.unit_amount } : { id: null });
  // A waiting downgrade: the price is already the lower plan, the plan paid for stays in force to the period's end.
  const { plan, nextPlan } = planInForce(pricePlan, sub.metadata, item?.current_period_end);
  const alertLimit = PLANS[plan].limit;
  const periodEnd = item?.current_period_end ? new Date(item.current_period_end * 1000) : null;
  // An account its member deleted (lib/account/delete.ts): the deletion ended this subscription at Stripe, and the
  // event that says so arrives after the rows are gone. Nothing to mirror, and not an error for Stripe to retry.
  const [owner] = await db().select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (!owner) {
    await logOps("web", "info", "stripe: subscription event for an account that no longer exists, nothing mirrored", { subscriptionId: sub.id, status: sub.status });
    return;
  }
  const fields = { plan, alertLimit, status: sub.status, priceId: price?.id ?? null, currentPeriodEnd: periodEnd, cancelAtPeriodEnd: endsScheduled(sub), nextPlan, updatedAt: new Date() };
  try {
    await db()
      .insert(schema.subscriptions)
      .values({ id: sub.id, userId, model: "all", ...fields })
      .onConflictDoUpdate({ target: schema.subscriptions.id, set: fields });
  } catch (e) {
    // The account went between the check above and this write (the foreign key on user_id): the same case.
    if (isForeignKeyViolation(e)) return;
    throw e;
  }
  // Link the customer id to the user for the billing portal.
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  await db().update(schema.users).set({ stripeCustomerId: customerId }).where(eq(schema.users.id, userId));
  // Every rule of this user hangs off the current subscription (informational; coverage is computed).
  await db().update(schema.watches).set({ subscriptionId: sub.id, updatedAt: new Date() }).where(eq(schema.watches.userId, userId));
}

/** Postgres 23503, as the driver reports it or wrapped by drizzle ("Failed query", the reason in .cause). */
export function isForeignKeyViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string } } | null;
  return err?.code === "23503" || err?.cause?.code === "23503";
}

export async function activeSubscriptionsFor(userId: string) {
  return db().select().from(schema.subscriptions).where(eq(schema.subscriptions.userId, userId));
}

/** Plan in force + the subscription row behind it (null on the free plan). */
export async function userPlan(userId: string) {
  return effectivePlan(await activeSubscriptionsFor(userId));
}

/**
 * Create a Checkout Session for a paid plan; returns the hosted URL. Subscriptions renew monthly
 * until cancelled — there is deliberately no one-off month. Link is offered next to cards via the
 * payment method configuration named in STRIPE_PMC_ID.
 */
/** Stripe's own locales for ours (Checkout, the billing portal). English: Stripe picks from the browser, as before. */
const STRIPE_LOCALE: Partial<Record<Lang, string>> = { ja: "ja", ko: "ko", "zh-TW": "zh-TW", "zh-HK": "zh-HK", de: "de", "de-CH": "de", fr: "fr", "fr-CA": "fr-CA", it: "it", es: "es", "es-MX": "es-419", nl: "nl", sv: "sv", tr: "tr" };

export async function createCheckout(userId: string, email: string, plan: PaidPlanKey, watchId?: string | null, lang: Lang = "en"): Promise<string> {
  const existing = await db().select().from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  const customerId = existing[0]?.stripeCustomerId ?? undefined;
  try {
    return await checkoutSession(userId, email, plan, watchId ?? null, customerId, lang);
  } catch (e) {
    // A customer id we stored no longer exists on Stripe (deleted, or test data): forget it and start fresh.
    const err = e as { code?: string; param?: string };
    if (customerId && err?.code === "resource_missing" && err?.param === "customer") {
      await db().update(schema.users).set({ stripeCustomerId: null }).where(eq(schema.users.id, userId));
      return checkoutSession(userId, email, plan, watchId ?? null, undefined, lang);
    }
    throw e;
  }
}

async function checkoutSession(userId: string, email: string, plan: PaidPlanKey, watchId: string | null, customerId: string | undefined, lang: Lang = "en"): Promise<string> {
  const s = stripe();
  const site = env.siteUrl();
  const meta = { userId, plan, watchId: watchId ?? "", app: "pickupchecker" };
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    // Payment methods are dynamic: a PickupChecker-specific configuration (card + Link on) keeps the
    // shared account's other products untouched. Without it Stripe uses the account default.
    payment_method_configuration: env.stripePmc() || undefined,
    line_items: [{ price: priceIdFor(plan), quantity: 1 }],
    customer: customerId,
    customer_email: customerId ? undefined : email,
    ...(STRIPE_LOCALE[lang] ? { locale: STRIPE_LOCALE[lang] } : {}),
    client_reference_id: userId,
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    success_url: `${site}/checkout/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}${watchId ? `&watch=${encodeURIComponent(watchId)}` : ""}`,
    cancel_url: `${site}/account?checkout=cancelled`,
    metadata: meta,
    subscription_data: { metadata: meta },
    custom_text: {
      // The line under Stripe's button in the page's own language: Arabic has no Stripe Checkout locale, so English there.
      submit: { message: notifyText(STRIPE_LOCALE[lang] ? lang : "en").checkoutSubmit(PLANS[plan].name, PLANS[plan].limit, SPEED.fastSec, SPEED.checkSec, SPEED.alertSec) },
    },
    // Per-session branding: the Stripe account is shared with sibling products, so the brand is set here.
    branding_settings: { display_name: "PickupChecker", background_color: "#f6f7f5", button_color: "#0a7f49", border_style: "rounded" },
  } as Stripe.Checkout.SessionCreateParams);
  if (!session.url) throw new Error("Stripe did not return a checkout URL");
  return session.url;
}

/** Stripe refused because the API key lacks a permission (a restricted key), not because of the request. */
export function isPermissionError(e: unknown): boolean {
  const err = e as { type?: string; statusCode?: number; message?: string };
  return err?.type === "StripePermissionError" || err?.statusCode === 403 || /permission/i.test(err?.message ?? "");
}

export class BillingPermissionError extends Error {
  constructor(public missing: string) { super(`Stripe key lacks ${missing}`); }
}

/** What switching plans would do, shown before the user confirms. Money in cents (USD). */
export interface PlanChangePreview {
  from: PaidPlanKey; to: PaidPlanKey; upgrade: boolean;
  /** A downgrade, or going back to the plan paid for: nothing changes today, `to` starts on `renewsAt`. */
  atRenewal: boolean;
  /** Charged today (an upgrade); 0 for a downgrade, which is never refunded or credited. */
  nowCents: number;
  /** Stripe's own figure (invoice preview) or our estimate from the days left in the period. */
  exact: boolean;
  /** The monthly price from the next renewal on, after any lasting discount. */
  monthlyCents: number;
  renewsAt: string | null;
  daysLeft: number;
  /** "Visa ·· 4242" when Stripe lets us read it. */
  card: string | null;
  /** Unix seconds: the moment the preview prices, sent back on confirm so the charge matches it. */
  prorationDate: number;
}

type Disc = { coupon?: Coupon | string | null; source?: { coupon?: Coupon | string | null } | null; end?: number | null };
type Coupon = { percent_off?: number | null; amount_off?: number | null; duration?: string | null };

/** The share of a price that is still paid under the subscription's discounts (1 = none, 0 = free). */
function paidShare(discounts: unknown[]): number {
  let share = 1;
  for (const d of discounts) {
    if (!d || typeof d !== "object") continue;
    const c = ((d as Disc).coupon ?? (d as Disc).source?.coupon) as Coupon | string | null | undefined;
    if (c && typeof c === "object" && c.percent_off) share *= 1 - c.percent_off / 100;
  }
  return Math.max(0, share);
}

export async function previewPlanChange(subscriptionId: string, to: PaidPlanKey): Promise<PlanChangePreview> {
  const s = stripe();
  // Discounts with their coupons (a promo code may take some or all of the price), when the key may read them.
  const sub = await s.subscriptions.retrieve(subscriptionId, { expand: ["discounts.source.coupon"] })
    .catch(() => s.subscriptions.retrieve(subscriptionId, { expand: ["discounts"] }))
    .catch(() => s.subscriptions.retrieve(subscriptionId));
  const item = sub.items.data[0];
  if (!item) throw new Error("subscription has no item");
  const pricePlan = planFromPrice({ id: item.price.id, metadata: item.price.metadata, unit_amount: item.price.unit_amount });
  const { plan: from, nextPlan } = planInForce(pricePlan, sub.metadata, item.current_period_end);
  const now = Math.floor(Date.now() / 1000);
  const start = item.current_period_start, end = item.current_period_end;
  const left = Math.max(0, Math.min(1, (end - now) / Math.max(1, end - start)));
  const share = paidShare((sub.discounts ?? []) as unknown[]);
  const newCents = PLANS[to].priceUsd * 100;
  const atRenewal = comparePlans(to, from) <= 0;
  let nowCents = 0, exact = true;
  if (!atRenewal) {
    // An upgrade is priced from the plan paid for this period (a waiting downgrade is undone first, at no charge).
    const oldCents = nextPlan ? PLANS[from].priceUsd * 100 : item.price.unit_amount ?? PLANS[from].priceUsd * 100;
    nowCents = Math.round((newCents - oldCents) * left * share); exact = false;
    if (!nextPlan) {
      try {
        // Exact, when the key may read invoices: the invoice Stripe would raise right now for the switch.
        const inv = await s.invoices.createPreview({
          customer: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
          subscription: sub.id,
          subscription_details: { items: [{ id: item.id, price: priceIdFor(to) }], proration_behavior: "always_invoice", proration_date: now },
        });
        nowCents = inv.total; exact = true;
      } catch { /* estimate stands */ }
    }
  }
  let card: string | null = null;
  const pm = sub.default_payment_method ?? null;
  if (pm) {
    try {
      const m = typeof pm === "string" ? await s.paymentMethods.retrieve(pm) : pm;
      if (m.card) card = `${m.card.brand.charAt(0).toUpperCase()}${m.card.brand.slice(1)} ·· ${m.card.last4}`;
      else if (m.type === "link") card = "Link";
    } catch { /* not readable with this key */ }
  }
  return {
    from, to, upgrade: comparePlans(to, from) > 0, atRenewal, nowCents, exact,
    monthlyCents: Math.round(newCents * share), renewsAt: end ? new Date(end * 1000).toISOString() : null,
    daysLeft: Math.round(((end - now) / 86400) * 10) / 10, card, prorationDate: now,
  };
}

/**
 * Move an existing subscription to another paid plan, after the user confirmed the preview.
 *  • Upgrade: the difference for the days left is invoiced at once, and with pending_if_incomplete the new plan only
 *    takes hold once that payment succeeds: a card that needs the bank's confirmation (3-D Secure) or is declined
 *    leaves the old plan in place ({ pending: true }). A downgrade still waiting is undone first, at no charge, so the
 *    difference is counted from the plan actually paid for.
 *  • Downgrade: nothing is charged, refunded or credited (owner, 2026-11-11: no Stripe balance). The price moves to
 *    the lower plan without proration, so the next renewal bills it; the plan paid for stays in force until then
 *    (metadata paid_plan / paid_until, read by planInForce). Choosing the paid plan again undoes it.
 */
export async function changePlan(subscriptionId: string, plan: PaidPlanKey, prorationDate?: number): Promise<{ pending?: boolean; startsAt?: string | null }> {
  const s = stripe();
  try {
    const sub = await s.subscriptions.retrieve(subscriptionId);
    const item = sub.items.data[0];
    if (!item) throw new Error("subscription has no item");
    const pricePlan = planFromPrice({ id: item.price.id, metadata: item.price.metadata, unit_amount: item.price.unit_amount });
    const { plan: paid, nextPlan } = planInForce(pricePlan, sub.metadata, item.current_period_end);
    // A plan change keeps the subscription going (pending updates take no other parameters, so separately).
    const keepGoing = keepGoingParams(sub);
    if (keepGoing) await s.subscriptions.update(subscriptionId, keepGoing);
    if (comparePlans(plan, paid) <= 0) {
      // Already so: the plan it renews on (the paid one, or the downgrade already waiting).
      if (plan === pricePlan) return { startsAt: nextPlan ? new Date(item.current_period_end * 1000).toISOString() : null };
      const back = plan === paid;
      const updated = await s.subscriptions.update(subscriptionId, {
        items: [{ id: item.id, price: priceIdFor(plan) }],
        proration_behavior: "none",
        metadata: back ? { plan, paid_plan: "", paid_until: "" } : { plan, paid_plan: paid, paid_until: String(item.current_period_end) },
      });
      await syncSubscription(updated);
      return { startsAt: back ? null : new Date(item.current_period_end * 1000).toISOString() };
    }
    if (nextPlan) {
      // Back to the price paid for this period first (nothing charged), so the upgrade charges only the difference from it.
      await s.subscriptions.update(subscriptionId, { items: [{ id: item.id, price: priceIdFor(paid) }], proration_behavior: "none", metadata: { plan: paid, paid_plan: "", paid_until: "" } });
    }
    const now = Math.floor(Date.now() / 1000);
    const at = prorationDate && prorationDate <= now && now - prorationDate < 30 * 60 && prorationDate >= item.current_period_start ? prorationDate : now;
    const updated = await s.subscriptions.update(subscriptionId, {
      items: [{ id: item.id, price: priceIdFor(plan) }],
      proration_behavior: "always_invoice",
      proration_date: at,
      payment_behavior: "pending_if_incomplete",
    });
    if (updated.pending_update) {
      if (nextPlan) await syncSubscription(updated);
      return { pending: true };
    }
    const tagged = await s.subscriptions.update(subscriptionId, { metadata: { ...updated.metadata, plan } }).catch(() => updated);
    await syncSubscription(tagged);
    return {};
  } catch (e) {
    if (isPermissionError(e)) throw new BillingPermissionError("Subscriptions write");
    throw e;
  }
}

/**
 * Cancel at the end of the paid period — the plan keeps working until then and nothing more is charged —
 * or take that back before the period ends. Same as the customer portal's "cancel at period end".
 */
export async function setCancelAtPeriodEnd(subscriptionId: string, cancel: boolean): Promise<{ endsAt: string | null }> {
  try {
    // Resuming undoes the end however it was set (a portal cancellation has cancel_at only: keepGoingParams).
    const s = stripe();
    let params: Stripe.SubscriptionUpdateParams | null = { cancel_at_period_end: true };
    if (!cancel) params = keepGoingParams(await s.subscriptions.retrieve(subscriptionId));
    const updated = params ? await s.subscriptions.update(subscriptionId, params) : await s.subscriptions.retrieve(subscriptionId);
    await syncSubscription(updated);
    const end = updated.items.data[0]?.current_period_end;
    return { endsAt: end ? new Date(end * 1000).toISOString() : null };
  } catch (e) {
    if (isPermissionError(e)) throw new BillingPermissionError("Subscriptions write");
    throw e;
  }
}

let portalConfig: string | null = null;
/** PickupChecker's own customer-portal configuration (invoices, card, cancel at period end), found or created once. */
async function portalConfiguration(): Promise<string> {
  if (portalConfig) return portalConfig;
  if (env.stripePortalConfig()) return (portalConfig = env.stripePortalConfig());
  const s = stripe();
  const list = await s.billingPortal.configurations.list({ limit: 100 });
  const mine = list.data.find((c) => c.metadata?.app === "pickupchecker" && c.active);
  if (mine) return (portalConfig = mine.id);
  const site = env.siteUrl();
  const created = await s.billingPortal.configurations.create({
    metadata: { app: "pickupchecker" },
    business_profile: { headline: "PickupChecker — iPhone pickup alerts", privacy_policy_url: `${site}/privacy`, terms_of_service_url: `${site}/terms` },
    default_return_url: `${site}/account`,
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      // Plan switching happens in place through the API; Stripe's portal cannot list three monthly prices of one product.
      subscription_update: { enabled: false },
    },
  });
  return (portalConfig = created.id);
}

export async function portalUrl(customerId: string, flow?: { subscriptionId: string; returnTo: string }, lang: Lang = "en"): Promise<string> {
  const site = env.siteUrl();
  const session = await stripe().billingPortal.sessions.create({
    customer: customerId,
    configuration: await portalConfiguration(),
    return_url: `${site}/account`,
    ...(STRIPE_LOCALE[lang] ? { locale: STRIPE_LOCALE[lang] } : {}),
    ...(flow ? { flow_data: { type: "subscription_update", subscription_update: { subscription: flow.subscriptionId }, after_completion: { type: "redirect", redirect: { return_url: `${site}${flow.returnTo}` } } } } : {}),
  } as Stripe.BillingPortal.SessionCreateParams);
  return session.url;
}
