/**
 * The owner's side of a payout request (owner, 2026-12-01: 「有用户发出提现的请求时，在那个页面的首部会有个区域」):
 * the date to pay by, the table with its two buttons, and the lists behind the box at the top of /admin and the
 * number on the "Referrals" tab. The lists run against a real Postgres, an in-memory one (PGlite) with every
 * migration applied; PGlite is not a dependency (see tests/reminders-tick.test.ts), without it that part is skipped:
 *   npm install --no-save @electric-sql/pglite && npx vitest run tests/admin-payouts.test.ts
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as schema from "@/lib/db/schema";

interface Lite { exec(sql: string): Promise<unknown>; query<T>(sql: string): Promise<{ rows: T[] }> }
const PGLITE = "@electric-sql/pglite";
const lite = await import(/* @vite-ignore */ PGLITE).then((m: { PGlite: new () => Lite }) => new m.PGlite(), () => null);
const pg = lite as Lite;
const pdb = lite ? (await import("drizzle-orm/pglite")).drizzle(lite as never, { schema }) : null;

vi.mock("@/lib/db", async () => ({ db: () => pdb, hasDatabase: () => false, schema: await import("@/lib/db/schema") }));
vi.mock("@/lib/ops", () => ({ logOps: vi.fn(async () => undefined) }));

const { REFERRAL, payBy, adminPayouts, openPayouts, openPayoutCount, settlePayout } = await import("@/lib/referral");
const { PayoutTable } = await import("@/components/admin/Payouts");
type AdminPayout = Awaited<ReturnType<typeof adminPayouts>>[number];

const at = (iso: string) => new Date(`${iso}T15:00:00Z`);
const day = (d: Date) => d.toISOString().slice(0, 10);

describe("the day a request is to be paid by", () => {
  it("is five business days on: the upper end of what the member is told", () => {
    expect(REFERRAL.payoutBusinessDays).toBe(5);
    // Monday 30 November 2026 → Monday 7 December; a Friday lands on the next Friday.
    expect(day(payBy(at("2026-11-30")))).toBe("2026-12-07");
    expect(day(payBy(at("2026-12-04")))).toBe("2026-12-11");
  });
  it("does not count the weekend a request was made on", () => {
    expect(day(payBy(at("2026-12-05")))).toBe("2026-12-11");
    expect(day(payBy(at("2026-12-06")))).toBe("2026-12-11");
  });
  it("keeps the hour, so a request made in the evening is not due at midnight", () => {
    expect(payBy(at("2026-11-30")).toISOString()).toBe("2026-12-07T15:00:00.000Z");
    expect(day(payBy(at("2026-11-30"), 3))).toBe("2026-12-03");
  });
});

describe("the table the owner works through", () => {
  const row = (over: Partial<AdminPayout>): AdminPayout => ({ id: 7, userId: "user_x", email: "member@example.com", amountCents: 1250, method: "cashapp", handle: "$member", status: "requested", requestedAt: new Date(Date.now() - 3600_000), settledAt: null, note: null, rewards: 2, flags: null, ...over });
  const html = (rows: AdminPayout[]) => renderToStaticMarkup(createElement(PayoutTable, { payouts: rows }));

  it("says who, how much, where to send it and by when, with both buttons", () => {
    const fresh = row({});
    const out = html([fresh]);
    for (const part of ["member@example.com", "$12.50", "cashapp", "$member", day(payBy(fresh.requestedAt)), 'action="/api/admin/referrals"', 'name="id" value="7"', 'value="paid"', 'value="rejected"', "Mark paid", "Reject"]) expect(out).toContain(part);
    expect(out).not.toContain("overdue");
  });
  it("marks a request the promise has run out on", () => {
    expect(html([row({ requestedAt: new Date(Date.now() - 9 * 86_400_000) })])).toContain("overdue");
  });
  it("shows a flag on the rewards behind a request, and the account id once the email is gone", () => {
    const out = html([row({ flags: "plan ended 2026-12-01", email: null })]);
    expect(out).toContain("plan ended 2026-12-01");
    expect(out).toContain("user_x");
  });
  it("has no buttons and no date for a request that is settled", () => {
    const out = html([row({ status: "paid", settledAt: new Date(), note: "sent by PayPal" })]);
    expect(out).toContain("sent by PayPal");
    expect(out).not.toContain("<form");
    expect(out).not.toContain(day(payBy(new Date(Date.now() - 3600_000))));
  });
});

describe.skipIf(!lite)("the requests waiting for the owner, against a real database", () => {
  beforeAll(async () => {
    const dir = new URL("../drizzle/", import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
      for (const stmt of readFileSync(new URL(f, dir), "utf8").split("--> statement-breakpoint")) if (stmt.trim()) await pg.exec(stmt);
    }
  });
  beforeEach(async () => {
    await pg.exec(`
      truncate referral_payouts, referral_rewards, subscriptions, users cascade;
      insert into users (id, email, ref_code) values ('a','a@example.com','CODEA'), ('b','b@example.com','CODEB'), ('c','c@example.com','CODEC');
      insert into users (id, email, referred_by, referred_at) values ('a1','a1@example.com','a',now()), ('b1','b1@example.com','b',now()), ('c1','c1@example.com','c',now());
      insert into referral_payouts (id, user_id, amount_cents, method, handle, status, requested_at, settled_at, note) values
        (1,'a',1000,'paypal','a@example.com','requested', now() - interval '1 day', null, null),
        (2,'b',2000,'venmo','@bbbbb','requested', now() - interval '6 days', null, null),
        (3,'c',1500,'cashapp','$ccc','paid', now() - interval '20 days', now() - interval '18 days', 'sent');
      insert into referral_rewards (referrer_id, referred_id, invoice_id, amount_paid_cents, reward_cents, currency, reason, paid_at, available_at, status, payout_id, flag) values
        ('a','a1','in_a1',2000,1000,'usd','subscription_create', now() - interval '20 days', now() - interval '6 days', 'earned', 1, null),
        ('b','b1','in_b1',2000,1000,'usd','subscription_create', now() - interval '30 days', now() - interval '16 days', 'earned', 2, 'plan ended 2026-11-20'),
        ('b','b1','in_b2',2000,1000,'usd','subscription_update', now() - interval '29 days', now() - interval '15 days', 'earned', 2, null),
        ('c','c1','in_c1',3000,1500,'usd','subscription_create', now() - interval '40 days', now() - interval '26 days', 'paid', 3, null);`);
  });

  it("lists only the open ones, the oldest first, with what the owner needs to pay", async () => {
    const open = await openPayouts();
    expect(open.map((p) => p.id)).toEqual([2, 1]);
    expect(open[0]).toMatchObject({ email: "b@example.com", amountCents: 2000, method: "venmo", handle: "@bbbbb", status: "requested", rewards: 2, flags: "plan ended 2026-11-20" });
    expect(open[1]).toMatchObject({ email: "a@example.com", amountCents: 1000, method: "paypal", rewards: 1, flags: null });
    expect(await openPayoutCount()).toBe(2);
  });
  it("leaves the full list as it was: every request, open ones on top", async () => {
    expect((await adminPayouts()).map((p) => p.id)).toEqual([1, 2, 3]);
  });
  it("drops a request from the box once the owner has marked it paid or rejected it", async () => {
    expect(await settlePayout(2, "paid", "sent by Venmo")).toBe(true);
    expect((await openPayouts()).map((p) => p.id)).toEqual([1]);
    expect(await openPayoutCount()).toBe(1);
    expect(await settlePayout(1, "rejected", null)).toBe(true);
    expect(await openPayouts()).toEqual([]);
    expect(await openPayoutCount()).toBe(0);
    // Paid rewards are paid; a rejected request's reward is free to be asked for again.
    const rows = (await pg.query<{ invoice_id: string; status: string; payout_id: number | null }>(`select invoice_id, status, payout_id from referral_rewards order by invoice_id`)).rows;
    expect(rows.find((r) => r.invoice_id === "in_b1")).toMatchObject({ status: "paid" });
    expect(rows.find((r) => r.invoice_id === "in_a1")).toMatchObject({ status: "earned", payout_id: null });
  });
});
