import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Stripe endpoint has listened to charge.refunded since 2026-11-21 (owner: 「加上」), and the Stripe account is
 * shared with other products: every refund on the account arrives here. The route must answer 200 for all of them
 * (a 500 makes Stripe retry for days and can get the endpoint switched off, which would stop plan syncing), void the
 * reward when the refund is ours, and never let a referral fault keep a plan from being synced.
 */
const state = vi.hoisted(() => ({
  seen: new Set<string>(), synced: 0, errors: [] as string[], refunds: [] as unknown[], accrued: [] as string[], flagged: [] as string[],
  ours: false, refundFails: false, accrueFails: false,
}));

vi.mock("@/lib/env", () => ({ env: { stripeWebhookSecret: () => "whsec_fixture" } }));
vi.mock("@/lib/stripe", () => ({ stripe: () => ({ webhooks: { constructEvent: (body: string) => JSON.parse(body) }, subscriptions: { retrieve: async () => { throw Object.assign(new Error("no permission"), { type: "StripePermissionError", code: "more_permissions_required" }); } } }) }));
vi.mock("@/lib/errors", () => ({ errorMessage: (e: unknown) => (e instanceof Error ? e.message : String(e)), recordError: async (_s: string, m: string) => { state.errors.push(m); } }));
vi.mock("@/lib/ops", () => ({ logOps: async () => undefined }));
vi.mock("@/lib/billing", () => ({ syncSubscription: async () => { state.synced++; } }));
vi.mock("@/lib/referral", () => ({
  applyRefund: async (charge: unknown) => { state.refunds.push(charge); if (state.refundFails) throw new Error("database is away"); return state.ours; },
  accrueFromInvoice: async (inv: { id: string }) => { if (state.accrueFails) throw new Error("ledger is away"); state.accrued.push(inv.id); return "reward"; },
  flagPlanEnded: async (userId: string) => { state.flagged.push(userId); },
}));
vi.mock("@/lib/db", async () => {
  const schema = await import("../src/lib/db/schema");
  let pending = "";
  return {
    schema,
    db: () => ({
      insert: () => ({ values: (v: { id: string }) => ({ onConflictDoNothing: () => ({ returning: async () => {
        if (state.seen.has(v.id)) return [];
        state.seen.add(v.id); pending = v.id; return [{ id: v.id }];
      } }) }) }),
      delete: () => ({ where: async () => { state.seen.delete(pending); } }),
      update: () => ({ set: () => ({ where: async () => undefined }) }),
    }),
  };
});

import { POST } from "@/app/api/stripe/webhook/route";

const deliver = (event: unknown) => POST(new Request("https://x/api/stripe/webhook", { method: "POST", body: JSON.stringify(event), headers: { "stripe-signature": "t=1" } }));
const refund = (o: Record<string, unknown> = {}) => ({ id: "evt_refund_1", type: "charge.refunded", created: 1795250000, data: { object: { id: "ch_1", object: "charge", amount: 2000, amount_refunded: 2000, refunded: true, currency: "usd", customer: "cus_someone", metadata: {}, ...o } } });
const tagged = { app: "pickupchecker", userId: "user_b" };

beforeEach(() => {
  state.seen.clear(); state.synced = 0; state.errors.length = 0; state.refunds.length = 0; state.accrued.length = 0; state.flagged.length = 0;
  state.ours = false; state.refundFails = false; state.accrueFails = false;
});

describe("charge.refunded on the shared Stripe account", () => {
  it("answers 200 and touches nothing for another product's refund", async () => {
    const res = await deliver(refund());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ignored: "other app" });
    expect(state.refunds).toHaveLength(1);
    // A charge carries no app tag, so the check runs before the tag filter and before the event log.
    expect(state.seen.size).toBe(0);
    expect(state.synced).toBe(0);
    expect(state.errors).toEqual([]);
  });

  it("hands our customer's refund to the ledger, part refunds included, however often Stripe repeats it", async () => {
    state.ours = true;
    const part = refund({ amount_refunded: 500, refunded: false });
    for (let i = 0; i < 3; i++) {
      const res = await deliver(part);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ received: true });
    }
    expect(state.refunds).toHaveLength(3);
    expect(state.refunds[0]).toMatchObject({ id: "ch_1", amount: 2000, amount_refunded: 500, refunded: false, currency: "usd", customer: "cus_someone" });
  });

  it("answers 500 only when the ledger could not be read, so Stripe sends it again", async () => {
    state.refundFails = true;
    const res = await deliver(refund());
    expect(res.status).toBe(500);
    expect(state.errors[0]).toContain("charge.refunded");
    state.refundFails = false;
    expect((await deliver(refund())).status).toBe(200);
  });
});

describe("the referral ledger never stands in a plan's way", () => {
  const invoice = { id: "evt_inv_1", type: "invoice.paid", created: 1795250000, data: { object: { id: "in_1", amount_paid: 500, currency: "usd", billing_reason: "subscription_create", parent: { subscription_details: { subscription: "sub_1", metadata: tagged } }, lines: { data: [{ period: { end: 1797850000 } }] } } } };

  it("earns from a paid invoice", async () => {
    const res = await deliver(invoice);
    expect(res.status).toBe(200);
    expect(state.accrued).toEqual(["in_1"]);
  });

  it("still syncs the plan when the ledger fails, and tells the owner", async () => {
    state.accrueFails = true;
    const res = await deliver(invoice);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(state.errors).toHaveLength(1);
    expect(state.errors[0]).toContain("referral reward for invoice in_1");
    // The event stays recorded as handled: Stripe is not asked to repeat a payment the plan already reflects.
    expect(state.seen.has("evt_inv_1")).toBe(true);
  });

  it("does not earn from a failed payment", async () => {
    const res = await deliver({ ...invoice, id: "evt_inv_2", type: "invoice.payment_failed" });
    expect(res.status).toBe(200);
    expect(state.accrued).toEqual([]);
  });

  it("notes a plan that ended on the referred account's unpaid rewards", async () => {
    const res = await deliver({ id: "evt_sub_1", type: "customer.subscription.deleted", created: 1795250000, data: { object: { id: "sub_1", metadata: tagged } } });
    expect(res.status).toBe(200);
    expect(state.synced).toBe(1);
    expect(state.flagged).toEqual(["user_b"]);
  });
});
