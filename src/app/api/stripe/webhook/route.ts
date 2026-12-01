import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { env } from "@/lib/env";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { syncSubscription } from "@/lib/billing";
import { recordError, errorMessage } from "@/lib/errors";
import { logOps } from "@/lib/ops";
import { accrueFromInvoice, applyRefund, flagPlanEnded } from "@/lib/referral";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * subscriptions.retrieve needs a permission the organisation key may lack ("Permission denied … on
 * account"). That is not a failure of ours: return null and let the subscription events carry the data.
 */
async function retrieveIfAllowed(subId: string, where: string): Promise<Stripe.Subscription | null> {
  try {
    return await stripe().subscriptions.retrieve(subId);
  } catch (e) {
    const err = e as { statusCode?: number; code?: string; message?: string };
    if (err.statusCode === 403 || /permission/i.test(err.message ?? "")) {
      await logOps("web", "info", `stripe ${where}: subscription retrieve not permitted, relying on subscription events`, { subId });
      return null;
    }
    throw e;
  }
}

/** Stripe → us. Signature-verified, idempotent by event id. */
export async function POST(req: Request) {
  const secret = env.stripeWebhookSecret();
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "not configured" }, { status: 503 });
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, sig, secret);
  } catch (e) {
    return NextResponse.json({ error: `invalid signature: ${errorMessage(e)}` }, { status: 400 });
  }
  // A refund voids the referral reward of that payment (lib/referral.ts). A charge carries no app tag: it is ours
  // when its customer is one of this site's (applyRefund says). Idempotent: it works from the charge's totals.
  if (event.type === "charge.refunded") {
    try {
      const ours = await applyRefund(event.data.object as Stripe.Charge);
      return NextResponse.json(ours ? { received: true } : { ignored: "other app" });
    } catch (e) {
      await recordError("web", `stripe webhook ${event.type}: ${errorMessage(e)}`, { eventId: event.id });
      return NextResponse.json({ error: "handler failed" }, { status: 500 });
    }
  }
  // The Stripe account is shared with sibling products: only objects tagged app=pickupchecker are
  // ours. Our sessions and subscriptions always carry that tag; invoices carry it on the subscription.
  const obj = event.data.object as { metadata?: Record<string, string>; parent?: { subscription_details?: { metadata?: Record<string, string> } } };
  const tag = obj?.metadata?.app ?? obj?.parent?.subscription_details?.metadata?.app;
  if (tag !== "pickupchecker") return NextResponse.json({ ignored: tag ? "other app" : "untagged object" });

  const d = db();
  const dup = await d.insert(schema.stripeEvents).values({ id: event.id, type: event.type }).onConflictDoNothing().returning({ id: schema.stripeEvents.id });
  if (dup.length === 0) return NextResponse.json({ duplicate: true });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        // The subscription itself arrives as customer.subscription.created (same second, full object).
        // Retrieving it here needs the "Subscriptions" permission the organisation key does not have,
        // so: remember the customer, try the retrieve, and treat a permission error as "nothing to do".
        const s = event.data.object as Stripe.Checkout.Session;
        const customerId = typeof s.customer === "string" ? s.customer : s.customer?.id;
        const userId = s.metadata?.userId ?? s.client_reference_id ?? undefined;
        if (customerId && userId) await d.update(schema.users).set({ stripeCustomerId: customerId }).where(eq(schema.users.id, userId));
        if (s.mode === "subscription" && s.subscription) {
          const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
          const sub = await retrieveIfAllowed(subId, event.type);
          if (sub) await syncSubscription(sub);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await syncSubscription(sub);
        // A plan that ended: unpaid referral rewards from this account get a note for the owner (never a failure here).
        if (event.type === "customer.subscription.deleted" && sub.metadata?.userId) await flagPlanEnded(sub.metadata.userId, new Date(event.created * 1000)).catch(() => undefined);
        break;
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        // Renewals: the invoice carries the new period; a retrieve is only a bonus (see above).
        const inv = event.data.object as Stripe.Invoice;
        // Referral reward: half of a referred account's payment in its first 30 days (lib/referral.ts). Its own
        // try: a fault there is recorded for the owner and never keeps the plan from being synced below.
        if (event.type === "invoice.paid") {
          try { await accrueFromInvoice(inv, event.created); } catch (e) { await recordError("web", `referral reward for invoice ${inv.id}: ${errorMessage(e)}`, { eventId: event.id }); }
        }
        const subRef = inv.parent?.subscription_details?.subscription;
        const subId = typeof subRef === "string" ? subRef : subRef?.id;
        if (!subId) break;
        const sub = await retrieveIfAllowed(subId, event.type);
        if (sub) { await syncSubscription(sub); break; }
        const periodEnd = inv.lines?.data?.reduce<number | null>((a, l) => (l.period?.end && (!a || l.period.end > a) ? l.period.end : a), null);
        await d
          .update(schema.subscriptions)
          .set({ status: event.type === "invoice.paid" ? "active" : "past_due", ...(periodEnd ? { currentPeriodEnd: new Date(periodEnd * 1000) } : {}), updatedAt: new Date() })
          .where(eq(schema.subscriptions.id, subId));
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // The event id was recorded before the handler ran. Forget it on failure, or Stripe's retry of
    // this 500 would be dropped as a "duplicate" and the work never done (2026-11-17: invoice.paid
    // deadlocked with customer.subscription.created in the same second). Every branch is idempotent.
    await d.delete(schema.stripeEvents).where(eq(schema.stripeEvents.id, event.id)).catch(() => undefined);
    await recordError("web", `stripe webhook ${event.type}: ${errorMessage(e)}`, { eventId: event.id });
    return NextResponse.json({ error: "handler failed" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
