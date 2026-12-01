/**
 * "Delete account" on the dashboard (src/lib/account/delete.ts, owner 2026-12-01). The pure parts and the texts run
 * always; the deletion itself runs against a real Postgres, an in-memory one (PGlite) with every migration applied,
 * with only Stripe and Clerk replaced. PGlite is not a dependency (see tests/reminders-tick.test.ts); without it
 * the database part is skipped:
 *   npm install --no-save @electric-sql/pglite && npx vitest run tests/account-delete.test.ts
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import type Stripe from "stripe";
import * as schema from "@/lib/db/schema";
import { LANGS } from "@/lib/i18n/locales";
import { CDICTS } from "@/lib/i18n/cdict/all";

interface Lite { exec(sql: string): Promise<unknown>; query<T>(sql: string): Promise<{ rows: T[] }> }
const PGLITE = "@electric-sql/pglite";
const lite = await import(/* @vite-ignore */ PGLITE).then((m: { PGlite: new () => Lite }) => new m.PGlite(), () => null);
const pg = lite as Lite;
const pdb = lite ? (await import("drizzle-orm/pglite")).drizzle(lite as never, { schema }) : null;

/** What Stripe and Clerk were asked to do, in order. */
const calls: string[] = [];
let stripeSubs: { id: string; status: string; metadata: Record<string, string> }[] = [];
let cancelFails: unknown = null;
let clerkFails = 0;

vi.mock("@/lib/db", async () => ({ db: () => pdb, hasDatabase: () => false, schema: await import("@/lib/db/schema") }));
vi.mock("@/lib/ops", () => ({ logOps: vi.fn(async () => undefined) }));
vi.mock("@/lib/stripe", () => ({
  stripe: () => ({
    subscriptions: {
      list: async () => ({ data: stripeSubs }),
      cancel: async (id: string) => { if (cancelFails) throw cancelFails; calls.push(`stripe.cancel ${id}`); return { id, status: "canceled" }; },
    },
  }),
}));
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({
    users: { deleteUser: async (id: string) => { if (clerkFails > 0) { clerkFails--; throw new Error("clerk is down"); } calls.push(`clerk.delete ${id}`); } },
  }),
}));

const { stillRunning, purgeAccountRows, deleteAccount } = await import("@/lib/account/delete");
const { syncSubscription, isForeignKeyViolation } = await import("@/lib/billing");
const { deletedEmail } = await import("@/lib/mail/deleted");

const count = async (table: string, where: string) => Number((await pg.query<{ n: number }>(`select count(*)::int as n from ${table} where ${where}`)).rows[0].n);

/** Member A with everything an account can hold, B whom A referred, C who has nothing to do with either. */
async function seed() {
  await pg.exec(`
    truncate stock_reminders, notifications, quiet_phone_mail, push_subscriptions, watches, subscriptions, referral_payouts, referral_rewards, ops_log, users cascade;
    insert into users (id, email, stripe_customer_id, ref_code, referred_by, referred_at) values
      ('a','a@example.com','cus_a','CODEA',null,null), ('b','b@example.com','cus_b',null,'a',now()), ('c','c@example.com',null,null,null,null);
    insert into subscriptions (id, user_id, plan, alert_limit, status) values ('sub_a','a','pro',20,'active'), ('sub_a_old','a','plus',10,'canceled'), ('sub_c','c','plus',10,'active');
    insert into watches (id, user_id, subscription_id, model, storages, colors, store_numbers) values
      ('wa1','a','sub_a','duo','["512GB"]','["Star White"]','["R041"]'), ('wa2','a','sub_a','duo','["512GB"]','["Star White"]','["R055"]'), ('wc1','c','sub_c','duo','["512GB"]','["Star White"]','["R041"]');
    insert into push_subscriptions (id, user_id, endpoint, p256dh, auth) values ('da','a','https://push.example/a','k','a'), ('dc','c','https://push.example/c','k','a');
    insert into notifications (id, watch_id, user_id, event_id, store_number, part_number, channel, status) values
      (1,'wa1','a',1,'R041','MK1G4LL/A','push','sent'), (2,'wa2','a',2,'R055','MK1G4LL/A','push','sent'), (3,'wc1','c',1,'R041','MK1G4LL/A','push','sent');
    insert into stock_reminders (notification_id, seq, user_id, status) values (1,1,'a','sent'), (1,2,'a','sent'), (3,1,'c','sent');
    insert into quiet_phone_mail (user_id, watch_id, event_id, store_number, part_number) values ('a','wa1',1,'R041','MK1G4LL/A'), ('c','wc1',1,'R041','MK1G4LL/A');
    insert into referral_payouts (id, user_id, amount_cents, method, handle, status) values (1,'a',1000,'paypal','a@example.com','paid'), (2,'a',500,'venmo','@a','requested');
    insert into referral_rewards (referrer_id, referred_id, invoice_id, amount_paid_cents, reward_cents, reason, paid_at, available_at, status, payout_id) values
      ('a','b','in_1',2000,1000,'subscription_create',now(),now(),'paid',1),
      ('a','b','in_2',1000,500,'subscription_update',now(),now(),'earned',2),
      ('c','b','in_3',1000,500,'subscription_update',now(),now(),'earned',null);
    insert into ops_log (source, level, message, data) values
      ('web','info','subscription set to cancel (pro)','{"userId":"a"}'), ('web','info','referral: payout requested','{"user":"a"}'), ('web','info','subscription set to cancel (plus)','{"userId":"c"}');
  `);
}

describe("delete account: the rules and the texts", () => {
  it("ends a subscription in any status that can still charge or run a plan", () => {
    for (const s of ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"]) expect(stillRunning(s), s).toBe(true);
    for (const s of ["canceled", "incomplete_expired", "", null, undefined]) expect(stillRunning(s), String(s)).toBe(false);
  });

  it("the confirmation email says it is gone, that the plan ended, and what stays (English)", () => {
    const { subject, text } = deletedEmail("en", "Pro");
    expect(subject).toBe("Your PickupChecker account has been deleted");
    expect(text).toContain("deleted, together with its alerts, devices and alert history");
    expect(text).toContain("Your Pro plan ended at the same time: it won't renew, and you won't be charged again.");
    expect(text).toContain("Stripe, as tax law requires");
    expect(text).toContain("If this wasn't you, reply to this email.");
  });

  it("leaves the plan line out when no plan was running, in every language", () => {
    for (const lang of LANGS) {
      const free = deletedEmail(lang, null), paid = deletedEmail(lang, "Max");
      expect(free.subject.length, lang).toBeGreaterThan(10);
      expect(free.text, lang).not.toContain("Max");
      expect(paid.text, lang).toContain("Max");
      expect(paid.text.split("\n").length, lang).toBe(free.text.split("\n").length + 2);
    }
    expect(deletedEmail("de-CH", "Pro").text).not.toContain("ß");
    expect(deletedEmail("ja", null).subject).not.toBe(deletedEmail("en", null).subject);
  });

  it("every language has the row's strings with their placeholders", () => {
    for (const lang of LANGS) {
      const d = CDICTS[lang].account.del;
      for (const [k, v] of Object.entries(d)) expect(v.length, `${lang}.${k}`).toBeGreaterThan(1);
      expect(d.plan, lang).toContain("{plan}");
      expect(d.planEnding, lang).toContain("{plan}");
      expect(d.planEnding, lang).toContain("{date}");
      expect(d.rewards, lang).toContain("{amount}");
      expect(d.confirmQ, lang).toContain("{email}");
      expect(d.failed, lang).toContain("hello@pickupchecker.com");
      if (lang !== "en") expect(d.lead, lang).not.toBe(CDICTS.en.account.del.lead);
    }
  });

  it("knows a foreign key violation, plain or wrapped by drizzle", () => {
    expect(isForeignKeyViolation({ code: "23503" })).toBe(true);
    expect(isForeignKeyViolation(Object.assign(new Error("Failed query"), { cause: { code: "23503" } }))).toBe(true);
    expect(isForeignKeyViolation({ code: "23505" })).toBe(false);
    expect(isForeignKeyViolation(null)).toBe(false);
  });
});

describe.skipIf(!lite)("delete account: against a real database", () => {
  beforeAll(async () => {
    const dir = new URL("../drizzle/", import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
      try { await pg.exec(readFileSync(new URL(f, dir), "utf8").replaceAll("--> statement-breakpoint", "")); }
      catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
    }
  });
  beforeEach(async () => { calls.length = 0; stripeSubs = []; cancelFails = null; clerkFails = 0; await seed(); });

  it("removes everything of the account and nothing of anyone else", async () => {
    const r = await purgeAccountRows("a");
    expect(r).toEqual({ accounts: 1, alerts: 2, devices: 1, notifications: 2 });
    for (const t of ["watches", "push_subscriptions", "notifications", "stock_reminders", "quiet_phone_mail", "subscriptions"]) expect(await count(t, "user_id = 'a'"), t).toBe(0);
    expect(await count("users", "id = 'a'")).toBe(0);
    // C keeps every row.
    for (const t of ["watches", "push_subscriptions", "notifications", "stock_reminders", "quiet_phone_mail", "subscriptions"]) expect(await count(t, "user_id = 'c'"), t).toBe(1);
    expect(await count("users", "id in ('b','c')")).toBe(2);
  });

  it("keeps what is a payment record, gives up what was not paid, and unlinks the accounts it referred", async () => {
    await purgeAccountRows("a");
    expect(await count("referral_payouts", "user_id = 'a' and status = 'paid'")).toBe(1);
    expect(await count("referral_payouts", "user_id = 'a' and status <> 'paid'")).toBe(0);
    expect(await count("referral_rewards", "referrer_id = 'a' and status = 'paid' and payout_id = 1")).toBe(1);
    expect(await count("referral_rewards", "referrer_id = 'a' and status = 'void' and void_reason = 'account deleted' and payout_id is null")).toBe(1);
    expect(await count("referral_rewards", "referrer_id = 'c' and status = 'earned'")).toBe(1);
    expect(await count("users", "id = 'b' and referred_by is null and referred_at is null")).toBe(1);
  });

  it("a second run finds nothing left", async () => {
    await purgeAccountRows("a");
    expect(await purgeAccountRows("a")).toEqual({ accounts: 0, alerts: 0, devices: 0, notifications: 0 });
  });

  it("ends the running subscriptions first, then the rows, then the sign-in account", async () => {
    // Stripe also knows one the table missed, one of another product's account and one already over.
    stripeSubs = [
      { id: "sub_a", status: "active", metadata: { userId: "a" } },
      { id: "sub_a_missed", status: "past_due", metadata: { userId: "a" } },
      { id: "sub_other_app", status: "active", metadata: { userId: "someone-else" } },
      { id: "sub_a_old", status: "canceled", metadata: { userId: "a" } },
    ];
    const r = await deleteAccount("a");
    expect(r.ended.sort()).toEqual(["sub_a", "sub_a_missed"]);
    expect(r.rows).toEqual({ accounts: 1, alerts: 2, devices: 1, notifications: 2 });
    expect(r.signInError).toBeNull();
    expect(calls.slice().sort()).toEqual(["clerk.delete a", "stripe.cancel sub_a", "stripe.cancel sub_a_missed"]);
    expect(calls[calls.length - 1]).toBe("clerk.delete a");
    // The log lines that named the account are gone; another member's stay.
    expect(await count("ops_log", "data->>'userId' = 'a' or data->>'user' = 'a'")).toBe(0);
    expect(await count("ops_log", "data->>'userId' = 'c'")).toBe(1);
  });

  it("deletes nothing when a plan could not be ended", async () => {
    cancelFails = new Error("stripe is down");
    await expect(deleteAccount("a")).rejects.toThrow("stripe is down");
    expect(await count("users", "id = 'a'")).toBe(1);
    expect(await count("watches", "user_id = 'a'")).toBe(2);
    expect(calls).toEqual([]);
  });

  it("a subscription Stripe no longer has is not a reason to stop", async () => {
    cancelFails = Object.assign(new Error("No such subscription"), { code: "resource_missing" });
    const r = await deleteAccount("a");
    expect(r.ended).toEqual([]);
    expect(await count("users", "id = 'a'")).toBe(0);
  });

  it("an account with no plan and no Stripe customer never calls Stripe", async () => {
    await pg.exec("insert into users (id, email) values ('free','free@example.com'); insert into watches (id, user_id, model, storages, colors, store_numbers) values ('wf','free','duo','[]','[]','[\"R041\"]');");
    const r = await deleteAccount("free");
    expect(r.ended).toEqual([]);
    expect(r.rows.alerts).toBe(1);
    expect(calls).toEqual(["clerk.delete free"]);
  });

  it("says so when the data is gone but Clerk refused twice", async () => {
    clerkFails = 2;
    const r = await deleteAccount("a");
    expect(r.signInError).toContain("clerk is down");
    expect(await count("users", "id = 'a'")).toBe(0);
    clerkFails = 1; // once is retried
    await seed();
    expect((await deleteAccount("a")).signInError).toBeNull();
  });

  it("the Stripe event that follows a deletion is not mirrored and not an error", async () => {
    await purgeAccountRows("a");
    const sub = { id: "sub_a", status: "canceled", customer: "cus_a", metadata: { userId: "a", plan: "pro" }, cancel_at_period_end: false, cancel_at: null, items: { data: [{ current_period_end: 1800000000, price: { id: "price_x", unit_amount: 1000, metadata: { plan: "pro" } } }] } };
    await expect(syncSubscription(sub as unknown as Stripe.Subscription)).resolves.toBeUndefined();
    expect(await count("subscriptions", "id = 'sub_a'")).toBe(0);
    // An account that exists is mirrored as before.
    await syncSubscription({ ...sub, id: "sub_c2", customer: "cus_c", status: "active", metadata: { userId: "c", plan: "pro" } } as unknown as Stripe.Subscription);
    expect(await count("subscriptions", "id = 'sub_c2' and user_id = 'c' and status = 'active' and plan = 'pro'")).toBe(1);
    expect(await count("users", "id = 'c' and stripe_customer_id = 'cus_c'")).toBe(1);
  });
});
