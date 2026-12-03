/**
 * Plans are about how many alert rules a user may have running. One rule = one store × one exact
 * configuration (model, storage, colour):
 *   free — 0 alerts (browse only; a signed-in account with no subscription)
 *   plus — $5/month, 10 alerts      pro — $10/month, 20 alerts      max — $20/month, 50 alerts
 * Paid plans are Stripe subscriptions that renew monthly until cancelled (no one-off month).
 * A user can save more rules than the plan allows; only the oldest `limit` active ones send alerts.
 * Changing plans (lib/billing.ts changePlan): an upgrade is charged for the days left and starts at once; a
 * downgrade starts at the next renewal — nothing is refunded or credited, the plan paid for stays until then
 * (owner, 2026-11-11: no Stripe credit balance, and no "upgrade, use, downgrade, cancel" refund path).
 */
import { env } from "./env";

export type PlanKey = "free" | "plus" | "pro" | "max";
export type PaidPlanKey = Exclude<PlanKey, "free">;

export interface PlanDef { key: PlanKey; name: string; priceUsd: number; limit: number; blurb: string }

export const PLANS: Record<PlanKey, PlanDef> = {
  free: { key: "free", name: "Free", priceUsd: 0, limit: 0, blurb: "Live stock, map and restock log." },
  plus: { key: "plus", name: "Plus", priceUsd: 5, limit: 10, blurb: "10 alerts" },
  pro: { key: "pro", name: "Pro", priceUsd: 10, limit: 20, blurb: "20 alerts" },
  max: { key: "max", name: "Max", priceUsd: 20, limit: 50, blurb: "50 alerts" },
};
/**
 * The speed every paid plan gets, as sold on the pricing page, the plan pickers and Stripe Checkout.
 *  • fastSec: the stores paid alerts point at are asked every 5 s (the poller's fast lane, stock/fastlane.ts);
 *    every store every 15 s (24 h max gap 30 s, measured 2026-11-02). A first "available" is re-asked
 *    within a second (instant confirm) and the push is handed off 0.26 s (p50) / 1.4 s (p90) after that,
 *    so "about 3 s" is conservative.
 *  • alertSec is the time until the push is SENT: handed to (accepted by) Apple's, Google's or Mozilla's push service.
 *    When it then shows on the phone depends on the phone and its network and is not measured, so copy says "push
 *    sent about 3 s after…", never "reaches your phone" / "your phone is told" (tests/service-copy.test.ts). A typical iPhone Duo restock sells out in 60–80 s (median 79 s, 1,265 in 7 days to
 *    2026-11-02; 9% within 30 s, a floor: shorter listings can fall between two 15 s checks); the live figures come
 *    from content/siteFacts.ts and every page's sell-out section (stock/sellouts.ts).
 *    These are the plan. What is actually achieved (median / p95 interval per lane, first check → push accepted)
 *    is measured live in content/serviceStats.ts and shown on /how-it-works#measured and /service-report.
 *  • OTHER_TRACKERS: the range of check intervals other iPhone stock trackers state about themselves, read on
 *    their own sites on 2026-11-09 (content/trackers.ts): Store Stock Checker "every 5 seconds", InStock Radar an
 *    8-second check for paid stores, ManzanaTracker and Apple Inventory Check about 5 minutes (the latter's FAQ also
 *    says 15). Their claims, not our measurements; never call our 5 s the fastest or shortest — Store Stock Checker
 *    states the same. Keep the "N seconds to M minutes" shape: the ja/ar/es dictionaries parse it.
 */
export const SPEED = { fastSec: 5, checkSec: 15, alertSec: 3 } as const;
export const OTHER_TRACKERS = "5 seconds to 15 minutes";
/** The one way the site states its cadence (labels, footer, intros): every mention reads the same. */
export const CHECK_NOTE = `every ${SPEED.checkSec} s, ${SPEED.fastSec} s with an alert`;
export const CHECK_SENTENCE = `every store is checked every ${SPEED.checkSec} seconds, and the stores your alerts point at every ${SPEED.fastSec}`;
/**
 * "Still in stock" pushes after an alert, while that configuration stays listed (owner 2026-11-22; lib/stock/reminders.ts).
 * At most `max` of them per alert (owner 2026-12-03: the restock alert is the one that matters, "一直有货的提醒呢，就最多两个，
 * 所以总共是三个"), and none after the store's clock next reads toHour. From 2026-11-25 they ran all day; before that, 2 hours.
 */
export const REMIND = { everyMin: 30, max: 2, fromHour: 8, toHour: 21 } as const;
/** The one way the site states that rule. */
export const REMIND_NOTE = `up to ${REMIND.max} "Still in stock" pushes, ${REMIND.everyMin} minutes apart, while it stays listed (${REMIND.fromHour} AM–${REMIND.toHour - 12} PM store time)`;
export const SPEED_PERKS = [
  `Your stores checked every ${SPEED.fastSec} s, all 269 every ${SPEED.checkSec} s`,
  `Push sent about ${SPEED.alertSec} s after a restock is confirmed`,
] as const;
export const SPEED_LINE = `Your stores are checked every ${SPEED.fastSec} s (every store every ${SPEED.checkSec} s), with a push sent about ${SPEED.alertSec} s after a restock is confirmed.`;
export const PLAN_ORDER: PlanKey[] = ["free", "plus", "pro", "max"];
export const PAID_PLANS: PaidPlanKey[] = ["plus", "pro", "max"];
/** What a visitor without a plan may line up in the wizard: exactly what Plus will switch on. */
export const FREE_PICK_LIMIT = 10;
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];
/** Hard cap on saved rules per account (paid or not): above the largest plan, so abuse stays bounded. */
export const SAVE_CAP = 100;

export function isPaidPlan(v: unknown): v is PaidPlanKey {
  return v === "plus" || v === "pro" || v === "max";
}

export function priceIdFor(plan: PaidPlanKey): string {
  return plan === "max" ? env.stripePriceMax() : plan === "pro" ? env.stripePricePro() : env.stripePriceMonthly();
}

/** Stripe price → plan: price metadata first, then the configured ids, then the amount. */
export function planFromPrice(price: { id?: string | null; metadata?: Record<string, string> | null; unit_amount?: number | null } | null | undefined): PaidPlanKey {
  if (!price) return "plus";
  if (isPaidPlan(price.metadata?.plan)) return price.metadata!.plan as PaidPlanKey;
  if (price.id && price.id === env.stripePriceMax()) return "max";
  if (price.id && price.id === env.stripePricePro()) return "pro";
  if (price.id && price.id === env.stripePriceMonthly()) return "plus";
  const cents = price.unit_amount ?? 0;
  return cents >= 2000 ? "max" : cents >= 1000 ? "pro" : "plus";
}

export interface SubLike { plan: string; status: string; alertLimit: number; id?: string; currentPeriodEnd?: Date | string | null; cancelAtPeriodEnd?: boolean; nextPlan?: string | null }

/**
 * A subscription's plan for this period and the one it renews on. A downgrade moves the Stripe price to the lower
 * plan without proration (nothing refunded or credited) and records on the subscription the plan already paid for
 * (metadata paid_plan) and the end of that period (paid_until, unix seconds): until then the paid plan stays in
 * force. Once the period rolls over, paid_until no longer matches and the price's plan is the plan.
 */
export function planInForce(pricePlan: PaidPlanKey, meta: Record<string, string> | null | undefined, periodEnd: number | null | undefined): { plan: PaidPlanKey; nextPlan: PaidPlanKey | null } {
  const paid = meta?.paid_plan;
  if (isPaidPlan(paid) && periodEnd && Number(meta?.paid_until) === periodEnd && comparePlans(paid, pricePlan) > 0) return { plan: paid, nextPlan: pricePlan };
  return { plan: pricePlan, nextPlan: null };
}

/**
 * The plan in force: the active subscription with the highest limit, else free. A waiting downgrade (`nextPlan`)
 * applies once its period has ended even if the renewal's webhook has not been synced yet.
 */
export function effectivePlan<T extends SubLike>(subs: T[], now: number = Date.now()): { plan: PlanDef; sub: T | null } {
  const active = subs.filter((s) => ACTIVE_STATUSES.includes(s.status)).map((s) => {
    const ended = isPaidPlan(s.nextPlan) && s.currentPeriodEnd != null && new Date(s.currentPeriodEnd).getTime() <= now;
    return ended ? { s, plan: s.nextPlan as string, limit: PLANS[s.nextPlan as PaidPlanKey].limit } : { s, plan: s.plan, limit: s.alertLimit };
  });
  if (active.length === 0) return { plan: PLANS.free, sub: null };
  const best = active.reduce((a, b) => (b.limit > a.limit ? b : a));
  const def = isPaidPlan(best.plan) ? PLANS[best.plan] : { ...PLANS.plus, limit: best.limit };
  return { plan: { ...def, limit: Math.max(def.limit, best.limit) }, sub: best.s };
}

/** Which active rules send alerts: the oldest `limit` ones (ties by id, so the order is stable). */
export function coveredWatchIds(watches: { id: string; active: boolean; createdAt: Date | string }[], limit: number): Set<string> {
  return new Set(
    watches
      .filter((w) => w.active)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id))
      .slice(0, Math.max(0, limit))
      .map((w) => w.id),
  );
}

export function comparePlans(a: PlanKey, b: PlanKey): number {
  return PLAN_ORDER.indexOf(a) - PLAN_ORDER.indexOf(b);
}
