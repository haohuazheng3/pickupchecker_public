import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * applyRefund against a ledger held in memory (2026-11-24). Until that day a refund was matched to a reward by its
 * amount alone: refunding the second month's renewal (which earns nothing) voided the first month's reward, because
 * both cost the same. A refund now touches only the reward earned on that very payment (rewardOfCharge).
 */
interface Row { id: number; referred_id: string; status: string; payout_id: number | null; amount_paid_cents: number; reward_cents: number; currency: string; paid_at: Date; void_reason: string | null; flag: string | null }
const state = vi.hoisted(() => ({ ours: true, rewards: [] as Row[], recomputed: [] as number[], logs: [] as string[], writes: 0 }));

vi.mock("@/lib/ops", () => ({ logOps: async (_source: string, _level: string, message: string) => { state.logs.push(message); } }));
vi.mock("@/lib/db", async () => {
  const schema = await import("../src/lib/db/schema");
  const { PgDialect } = await import("drizzle-orm/pg-core");
  const dialect = new PgDialect();
  const byId = (id: unknown) => state.rewards.find((r) => r.id === Number(id));
  return {
    schema,
    db: () => ({
      select: () => ({ from: () => ({ where: () => ({ limit: async () => (state.ours ? [{ id: "user_b" }] : []) }) }) }),
      execute: async (q: Parameters<typeof dialect.sqlToQuery>[0]) => {
        const { sql, params } = dialect.sqlToQuery(q);
        const text = sql.replace(/\s+/g, " ").trim();
        if (text.startsWith("select id, status, payout_id, amount_paid_cents, currency, paid_at from referral_rewards where referred_id =")) {
          return { rows: state.rewards.filter((r) => r.referred_id === params[0]).map((r) => ({ ...r, paid_at: r.paid_at.toISOString() })) };
        }
        state.writes++;
        if (text.startsWith("update referral_rewards set status = 'void', void_reason = 'refunded' where id =")) {
          const r = byId(params[0]);
          if (r?.status === "earned") { r.status = "void"; r.void_reason = "refunded"; }
        } else if (text.startsWith("update referral_rewards set reward_cents =")) {
          const r = byId(params[1]);
          if (r?.status === "earned") { r.reward_cents = Number(params[0]); r.flag = "part refund"; }
        } else if (text.startsWith("update referral_rewards set flag = 'refunded after payout' where id =")) {
          const r = byId(params[0]);
          if (r) r.flag = "refunded after payout";
        } else if (text.startsWith("update referral_payouts p set amount_cents =")) {
          state.recomputed.push(Number(params[0]));
        } else {
          throw new Error(`a statement this ledger does not know: ${text}`);
        }
        return { rows: [] };
      },
    }),
  };
});

import { applyRefund } from "@/lib/referral";

const DAY = 86_400;
const t0 = Math.floor(Date.parse("2026-11-21T12:00:00Z") / 1000);
const reward = (id: number, paidAtSec: number, o: Partial<Row> = {}): Row => ({ id, referred_id: "user_b", status: "earned", payout_id: null, amount_paid_cents: 500, reward_cents: 250, currency: "usd", paid_at: new Date(paidAtSec * 1000), void_reason: null, flag: null, ...o });
const charge = (id: string, created: number, o: Record<string, unknown> = {}) => ({ id, amount: 500, amount_refunded: 500, refunded: true, currency: "usd", customer: "cus_b", created, ...o });

beforeEach(() => { state.ours = true; state.rewards = []; state.recomputed = []; state.logs = []; state.writes = 0; });

describe("a refund and the referral ledger", () => {
  it("leaves the first month's reward alone when the second month's renewal is refunded", async () => {
    state.rewards = [reward(1, t0)];
    // The renewal: the same $5, a month later, never rewarded. Refunded in full, and Stripe says so twice.
    for (let i = 0; i < 2; i++) expect(await applyRefund(charge("ch_renewal", t0 + 30 * DAY))).toBe(true);
    expect(state.rewards[0]).toMatchObject({ status: "earned", reward_cents: 250, void_reason: null, flag: null });
    expect(state.writes).toBe(0);
    expect(state.logs.filter((m) => m.includes("matched no reward"))).toHaveLength(2);
    expect(state.logs.some((m) => m.includes("refund applied"))).toBe(false);
  });

  it("voids the reward of the payment that was refunded, made seconds before the invoice was paid", async () => {
    state.rewards = [reward(1, t0, { payout_id: 7 })];
    expect(await applyRefund(charge("ch_first", t0 - 3))).toBe(true);
    expect(state.rewards[0]).toMatchObject({ status: "void", void_reason: "refunded" });
    expect(state.recomputed).toEqual([7]);
    expect(state.logs).toEqual(["referral: refund applied to a reward"]);
  });

  it("takes one reward per refund: the same refund again does not reach the account's next reward of that amount", async () => {
    // Two $5 payments ten days apart, both rewarded (a second plan in the first 30 days).
    state.rewards = [reward(1, t0), reward(2, t0 + 10 * DAY)];
    for (let i = 0; i < 3; i++) await applyRefund(charge("ch_second", t0 + 10 * DAY - 2));
    expect(state.rewards.map((r) => r.status)).toEqual(["earned", "void"]);
    for (let i = 0; i < 3; i++) await applyRefund(charge("ch_renewal", t0 + 40 * DAY));
    expect(state.rewards.map((r) => r.status)).toEqual(["earned", "void"]);
  });

  it("halves what was kept after a part refund, and only flags a reward already paid out", async () => {
    state.rewards = [reward(1, t0, { amount_paid_cents: 1500, reward_cents: 750 }), reward(2, t0 + DAY, { status: "paid" })];
    await applyRefund(charge("ch_upgrade", t0 - 1, { amount: 1500, amount_refunded: 500, refunded: false }));
    expect(state.rewards[0]).toMatchObject({ status: "earned", reward_cents: 500, flag: "part refund" });
    await applyRefund(charge("ch_paid_out", t0 + DAY));
    expect(state.rewards[1]).toMatchObject({ status: "paid", reward_cents: 250, flag: "refunded after payout" });
  });

  it("says a charge is not ours when its customer is not this site's, and reads nothing", async () => {
    state.ours = false;
    state.rewards = [reward(1, t0)];
    expect(await applyRefund(charge("ch_other_product", t0))).toBe(false);
    expect(await applyRefund({ ...charge("ch_no_customer", t0), customer: null })).toBe(false);
    expect(state.rewards[0].status).toBe("earned");
    expect(state.writes).toBe(0);
  });
});
