/**
 * A phone that stopped confirming pushes no longer keeps the member's email paused (owner 2026-11-25: "给这类的用户搞成
 * 邮件提醒…邮件提醒不要像是设备提醒那么频繁，就是邮件提醒他们是关于有货，而不是提醒他们之前出了问题…更多的是将一些 restock 进行合并，
 * 除非一些新店有货就需要进行提醒…确定用户已经买到手机就不要过多邮件提醒").
 *
 * Found that day: the push service answers 201 for a Home Screen app that was deleted or silenced, the row stays
 * enabled, "has a phone" pauses the email, and the member gets nothing: 254 of 820 paying members with a phone,
 * 9,632 alerts in a week. Now their alerts are merged into an ordinary "in stock" email: queued, sent ten minutes
 * later as one message, only when a store is new to them that day and still has the unit, once a week for a member
 * whose plan is ending (src/lib/stock/quietPhoneMail.ts).
 *
 * The last part runs the whole path (notifyRestocks, then flushQuietPhoneMail as the poller's tick does) against a
 * real Postgres: an in-memory one (PGlite) with every migration applied; only the push send and the email send
 * themselves are replaced. PGlite is not a dependency (27 MB); without it that part is skipped:
 *   npm install --no-save @electric-sql/pglite && npx vitest run tests/quiet-phone-email.test.ts
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import * as schema from "@/lib/db/schema";
import { phoneConfirms, phonesQuiet, PHONE_QUIET_AFTER_MS, type PhoneSigns } from "@/lib/push/platform";
import {
  planQuietMail, QUIET_MAIL_ENDING_EVERY_MS, QUIET_MAIL_HOLD_MS, QUIET_MAIL_MAX_PER_DAY, QUIET_MAIL_STORE_EVERY_MS,
  type MemberMailState, type PendingLine,
} from "@/lib/stock/quietPhoneMail";

const NOW = new Date("2026-11-25T23:00:00Z");
const ago = (days: number, from = NOW) => new Date(from.getTime() - days * 86_400_000);
const phone = (p: Partial<PhoneSigns>): PhoneSigns => ({ platform: "ios", createdAt: ago(20), lastSentAt: ago(0.02), lastDeliveredAt: null, ...p });

describe("does this phone still get the pushes?", () => {
  it("yes while it confirms: within the week, or the last push we sent however long ago", () => {
    expect(phoneConfirms(phone({ lastDeliveredAt: ago(0.01) }), NOW)).toBe(true);
    expect(phoneConfirms(phone({ lastDeliveredAt: ago(6.9) }), NOW)).toBe(true);
    // A rule that restocks rarely: the last push went out 9 days ago and the phone confirmed it. Nothing is missing.
    expect(phoneConfirms(phone({ lastSentAt: ago(9), lastDeliveredAt: new Date(ago(9).getTime() + 1500) }), NOW)).toBe(true);
    // The receipt is stamped by another machine: a clock a few seconds behind still counts.
    expect(phoneConfirms(phone({ lastSentAt: ago(9), lastDeliveredAt: new Date(ago(9).getTime() - 20_000) }), NOW)).toBe(true);
  });

  it("no once pushes went out for a week and none came back confirmed", () => {
    // Confirmed until 9 days ago, pushed to ever since (the 150 members of 2026-11-25).
    expect(phoneConfirms(phone({ lastDeliveredAt: ago(9) }), NOW)).toBe(false);
    // Never confirmed although pushed to for weeks (the 41 with a version that can report, and the 63 that cannot).
    expect(phoneConfirms(phone({ lastDeliveredAt: null }), NOW)).toBe(false);
    expect(phoneConfirms(phone({ lastDeliveredAt: ago(7.1) }), NOW)).toBe(false);
  });

  it("too new, or never pushed to: cannot tell yet, so it counts", () => {
    expect(phoneConfirms(phone({ createdAt: ago(2), lastDeliveredAt: null }), NOW)).toBe(true);
    expect(phoneConfirms(phone({ createdAt: ago(30), lastSentAt: null, lastDeliveredAt: null }), NOW)).toBe(true);
    expect(phoneConfirms(phone({ createdAt: ago(7.1), lastDeliveredAt: null }), NOW)).toBe(false);
  });

  it("a member's phones are quiet only when none of them confirms; computers are not phones", () => {
    const dead = phone({ lastDeliveredAt: ago(12) });
    const live = phone({ lastDeliveredAt: ago(1) });
    const mac = phone({ platform: "desktop", lastDeliveredAt: ago(0.1) });
    expect(phonesQuiet([dead], NOW)).toBe(true);
    expect(phonesQuiet([dead, phone({ lastDeliveredAt: null })], NOW)).toBe(true);
    expect(phonesQuiet([dead, live], NOW)).toBe(false); // the reinstalled app's old row beside the new one
    expect(phonesQuiet([dead, mac], NOW)).toBe(true); // a confirming Mac does not make up for the phone
    expect(phonesQuiet([mac], NOW)).toBe(false); // computers only: already "email too" by the older rule
    expect(phonesQuiet([], NOW)).toBe(false);
    expect(phonesQuiet([phone({ platform: "android", lastDeliveredAt: ago(30) })], NOW)).toBe(true);
  });

  it("a week of silence", () => {
    expect(PHONE_QUIET_AFTER_MS).toBe(7 * 24 * 3600 * 1000);
  });
});

/* ------------------------------------------------------------------ what goes into an email, and when */

describe("the merged email: restocks are collected, a new store sends one", () => {
  const min = (m: number) => new Date(NOW.getTime() - m * 60_000);
  const line = (p: Partial<PendingLine> & { storeNumber: string }): PendingLine => ({ id: Math.round(Math.random() * 1e9), partNumber: "MK1G4LL/A", createdAt: min(12), inStock: true, ...p });
  const state = (p: Partial<MemberMailState> = {}): MemberMailState => ({ told: new Map(), sentLastDay: 0, lastEmailAt: null, ending: false, phonesStillQuiet: true, ...p });

  it("waits ten minutes from the member's first queued restock, so a wave of stores is one email", () => {
    expect(QUIET_MAIL_HOLD_MS).toBe(10 * 60 * 1000);
    expect(planQuietMail([line({ storeNumber: "R041", createdAt: min(9.9) })], state(), NOW)).toEqual({ kind: "wait" });
    const wave = [line({ storeNumber: "R041", createdAt: min(10) }), line({ storeNumber: "R055", createdAt: min(9) }), line({ storeNumber: "R132", createdAt: min(1) })];
    const plan = planQuietMail(wave, state(), NOW);
    expect(plan.kind).toBe("send");
    expect(plan.kind === "send" && plan.send.map((l) => l.storeNumber)).toEqual(["R041", "R055", "R132"]);
    expect(planQuietMail([], state(), NOW)).toEqual({ kind: "wait" });
  });

  it("a store already named in an email today is not news; a new one is, and the repeats ride along", () => {
    expect(QUIET_MAIL_STORE_EVERY_MS).toBe(24 * 3600 * 1000);
    const told = new Map([["R041", new Date(NOW.getTime() - 3 * 3_600_000)]]);
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ told, sentLastDay: 1 }), NOW)).toEqual({ kind: "close", note: "no new store" });
    const plan = planQuietMail([line({ storeNumber: "R041" }), line({ storeNumber: "R055" })], state({ told, sentLastDay: 1 }), NOW);
    expect(plan.kind === "send" && plan.send.map((l) => l.storeNumber)).toEqual(["R041", "R055"]);
    // The next day the same store is news again.
    const yesterday = new Map([["R041", new Date(NOW.getTime() - 24 * 3_600_000)]]);
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ told: yesterday }), NOW).kind).toBe("send");
  });

  it("only what is still on the shelf: gone within the ten minutes, no email about it", () => {
    expect(planQuietMail([line({ storeNumber: "R041", inStock: false })], state(), NOW)).toEqual({ kind: "close", note: "sold out again" });
    const plan = planQuietMail([line({ storeNumber: "R041", inStock: false }), line({ storeNumber: "R055" })], state(), NOW);
    expect(plan.kind === "send" && [plan.send.map((l) => l.storeNumber), plan.drop.map((l) => l.storeNumber)]).toEqual([["R055"], ["R041"]]);
    // The new store sold out and only an already-named one is left: nothing new to say.
    const told = new Map([["R055", new Date(NOW.getTime() - 3_600_000)]]);
    expect(planQuietMail([line({ storeNumber: "R041", inStock: false }), line({ storeNumber: "R055" })], state({ told }), NOW)).toEqual({ kind: "close", note: "no new store" });
  });

  it("no email once a phone confirmed a push in the meantime", () => {
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ phonesStillQuiet: false }), NOW)).toEqual({ kind: "close", note: "a phone confirmed a push" });
  });

  it("a plan set to end (most likely they have their phone): one email a week", () => {
    expect(QUIET_MAIL_ENDING_EVERY_MS).toBe(7 * 24 * 3600 * 1000);
    const days = (n: number) => new Date(NOW.getTime() - n * 86_400_000);
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ ending: true, lastEmailAt: days(3) }), NOW)).toEqual({ kind: "close", note: "plan ending: one a week" });
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ ending: true, lastEmailAt: days(7) }), NOW).kind).toBe("send");
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ ending: true, lastEmailAt: null }), NOW).kind).toBe("send");
    // A plan that renews is not held to the week.
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ ending: false, lastEmailAt: days(0.2), sentLastDay: 1 }), NOW).kind).toBe("send");
  });

  it("never more than three a day to anyone", () => {
    expect(QUIET_MAIL_MAX_PER_DAY).toBe(3);
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ sentLastDay: 2 }), NOW).kind).toBe("send");
    expect(planQuietMail([line({ storeNumber: "R041" })], state({ sentLastDay: 3 }), NOW)).toEqual({ kind: "close", note: "daily ceiling" });
  });
});

/* ------------------------------------------------------------------ the whole path */

interface Lite { exec(sql: string): Promise<unknown>; query<T>(sql: string): Promise<{ rows: T[] }> }
const PGLITE = "@electric-sql/pglite";
const lite = await import(/* @vite-ignore */ PGLITE).then((m: { PGlite: new () => Lite }) => new m.PGlite(), () => null);
const pg = lite as Lite;
const pdb = lite ? (await import("drizzle-orm/pglite")).drizzle(lite as never, { schema }) : null;

const pushes: string[] = []; // user ids a banner went to
const emails: { to: string; stores: string[] }[] = [];
const ops: string[] = [];
const errors: string[] = [];
let emailFails = false;

vi.mock("@/lib/db", async () => ({ db: () => pdb, schema: await import("@/lib/db/schema") }));
vi.mock("@/lib/ops", () => ({ logOps: vi.fn(async (_s: string, level: string, m: string) => { if (level !== "debug") ops.push(m); }) }));
vi.mock("@/lib/errors", async (orig) => ({ ...(await orig<typeof import("@/lib/errors")>()), recordError: vi.fn(async (_s: string, m: string) => { errors.push(m); }) }));
vi.mock("@/lib/push/server", async (orig) => ({
  ...(await orig<typeof import("@/lib/push/server")>()),
  pushConfigured: () => true,
  notifyPushStopped: vi.fn(async () => false),
  sendPushNudge: vi.fn(async () => false),
  sendPushToRows: vi.fn(async (rows: { id: string; userId: string }[]) => { pushes.push(rows[0].userId); return { sent: rows.length, failed: 0, disabled: 0, firstId: rows[0]?.id ?? null, disabledRows: [], errors: [] }; }),
}));
vi.mock("@/lib/mail/resend", async (orig) => ({
  ...(await orig<typeof import("@/lib/mail/resend")>()),
  sendAlertEmail: vi.fn(async (to: string, lines: { store: { storeNumber: string } }[]) => {
    if (emailFails) throw new Error("resend is down");
    emails.push({ to: to.split("@")[0], stores: lines.map((l) => l.store.storeNumber).sort() });
    return `re_${emails.length}`;
  }),
}));

const T0 = new Date("2026-11-25T15:00:00Z");
const at = (h: number, m = 0) => new Date(T0.getTime() + h * 3_600_000 + m * 60_000);
const iso = (d: Date) => `'${d.toISOString()}'`;
const PART = "MK1G4LL/A"; // iPhone Duo 512GB Star White
const STORES = ["R041", "R055", "R132", "R616", "R192", "R763"];
let nextEvent = 100;

/** One restock of 512GB Star White at a store, as the poller reports it: pushes, and the emails sent on the spot. */
async function restock(store: string, when: Date) {
  const { notifyRestocks } = await import("@/lib/stock/notify");
  pushes.length = 0; emails.length = 0;
  await pg.exec(`update store_sku_status set status = 'available', pending_status = null where store_number = '${store}'`);
  await notifyRestocks([{ storeNumber: store, partNumber: PART, kind: "restock", quote: "Available Today", firstSeen: false, at: when }], [++nextEvent], when);
  return { pushed: [...new Set(pushes)].sort(), emailed: emails.map((e) => e.to).sort() };
}
/** The poller's tick: the merged emails that are due at `when`. */
async function tick(when: Date, times = 1) {
  const { flushQuietPhoneMail } = await import("@/lib/stock/quietPhoneMail");
  emails.length = 0;
  await Promise.all(Array.from({ length: times }, () => flushQuietPhoneMail(when)));
  return Object.fromEntries(emails.map((e) => [e.to, e.stores]).sort());
}
const notes = (user: string) => pg.query<{ note: string | null; n: number }>(`select note, count(*)::int n from quiet_phone_mail where user_id = '${user}' and closed_at is not null group by 1 order by 1`).then((r) => Object.fromEntries(r.rows.map((x) => [x.note, x.n])));
const open = () => pg.query<{ n: number }>("select count(*)::int n from quiet_phone_mail where sent_at is null and closed_at is null").then((r) => r.rows[0].n);

beforeAll(async () => {
  if (!lite) return;
  const dir = new URL("../drizzle/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    try { await pg.exec(readFileSync(new URL(f, dir), "utf8").replaceAll("--> statement-breakpoint", "")); }
    catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
  }
  const members = ["quiet", "never", "ending", "live", "fresh", "mac", "nodevice", "both", "mixed"];
  await pg.exec(`
    insert into users (id, email, email_with_push) values ${members.map((m) => `('${m}','${m}@example.com',${m === "both"})`).join(",")};
    insert into subscriptions (id, user_id, plan, alert_limit, status, cancel_at_period_end) values ${members.map((m) => `('s_${m}','${m}','plus',10,'active',${m === "ending"})`).join(",")};
    insert into watches (id, user_id, model, storages, colors, store_numbers, active, paused, created_at) values
      ${members.flatMap((m) => STORES.map((s) => `('w_${m}_${s}','${m}','duo','["512GB"]','["Star White"]','["${s}"]',true,false,'2026-11-05')`)).join(",")};
    insert into store_sku_status (store_number, part_number, status, quote, since, last_checked_at, pending_status) values
      ${STORES.map((s) => `('${s}','${PART}','unavailable','Currently unavailable',${iso(at(-5))},${iso(at(0))},null)`).join(",")};
    insert into push_subscriptions (id, user_id, endpoint, p256dh, auth, platform, standalone, created_at, last_sent_at, last_delivered_at) values
      -- confirmed until nine days ago, pushed to ever since: the app was deleted or silenced; the plan still renews
      ('d_quiet','quiet','https://push.example/quiet','k','a','ios',true,${iso(ago(20, T0))},${iso(at(-1))},${iso(ago(9, T0))}),
      -- pushed to for weeks, never one receipt
      ('d_never','never','https://push.example/never','k','a','ios',true,${iso(ago(20, T0))},${iso(at(-1))},null),
      -- the same, and the plan is set to end: most likely they have their phone
      ('d_ending','ending','https://push.example/ending','k','a','ios',true,${iso(ago(20, T0))},${iso(at(-1))},${iso(ago(12, T0))}),
      -- a phone that gets them
      ('d_live','live','https://push.example/live','k','a','ios',true,${iso(ago(20, T0))},${iso(at(-1))},${iso(at(-1))}),
      -- registered two days ago, nothing confirmed yet: too new to tell
      ('d_fresh','fresh','https://push.example/fresh','k','a','ios',true,${iso(ago(2, T0))},${iso(at(-1))},null),
      -- computers only: every alert also by email (2026-11-18)
      ('d_mac','mac','https://push.example/mac','k','a','desktop',false,${iso(ago(20, T0))},${iso(at(-1))},${iso(at(-1))}),
      -- set by hand to push + email, with a phone that confirms
      ('d_both','both','https://push.example/both','k','a','ios',true,${iso(ago(20, T0))},${iso(at(-1))},${iso(at(-1))}),
      -- the old row of a reinstalled app beside the one in use
      ('d_mixed1','mixed','https://push.example/mixed1','k','a','ios',true,${iso(ago(25, T0))},${iso(at(-1))},null),
      ('d_mixed2','mixed','https://push.example/mixed2','k','a','ios',true,${iso(ago(10, T0))},${iso(at(-1))},${iso(at(-2))});
  `);
});

beforeEach(() => { ops.length = 0; errors.length = 0; emailFails = false; });

const EVERY_ALERT = ["both", "mac", "nodevice"]; // emailed on the spot, as before this rule

describe.skipIf(!lite)("restocks, as the poller alerts for them", () => {
  it("a wave of two stores: pushed at once to everyone; the quiet phones' email comes ten minutes later, as one", async () => {
    const first = await restock("R041", at(0));
    expect(first.pushed).toEqual(["both", "ending", "fresh", "live", "mac", "mixed", "never", "quiet"]);
    expect(first.emailed).toEqual(EVERY_ALERT); // nothing yet for the quiet phones
    const second = await restock("R055", at(0, 1));
    expect(second.emailed).toEqual(EVERY_ALERT);
    expect(await tick(at(0, 5))).toEqual({}); // still collecting
    // Three hosts reach the tick in the same second: one email per member.
    expect(await tick(at(0, 10), 3)).toEqual({ ending: ["R041", "R055"], never: ["R041", "R055"], quiet: ["R041", "R055"] });
    expect(ops.filter((m) => m.startsWith("alert email sent too: no phone confirmed a push in 7 days (2 line(s), 2 store(s))"))).toHaveLength(3);
    expect(await open()).toBe(0);
    expect(errors).toEqual([]);
    // The alert log is unchanged: the merged email is not a notification row.
    const mail = await pg.query<{ user_id: string }>("select distinct user_id from notifications where channel = 'email' and status = 'sent'");
    expect(mail.rows.map((r) => r.user_id)).toEqual(["nodevice"]);
  });

  it("the same store again that day: pushed, not emailed again", async () => {
    const r = await restock("R041", at(2));
    expect(r.pushed).toContain("quiet");
    expect(r.emailed).toEqual(EVERY_ALERT);
    expect(await tick(at(2, 11))).toEqual({});
    expect((await notes("quiet"))["no new store"]).toBe(1);
  });

  it("a new store: emailed; not the member whose plan is ending, who had theirs this week", async () => {
    await restock("R132", at(3));
    expect(await tick(at(3, 11))).toEqual({ never: ["R132"], quiet: ["R132"] });
    expect((await notes("ending"))["plan ending: one a week"]).toBe(1);
  });

  it("three a day at most, however many stores come back", async () => {
    await restock("R616", at(4));
    expect(await tick(at(4, 11))).toEqual({ never: ["R616"], quiet: ["R616"] }); // the third today
    await restock("R192", at(5));
    expect(await tick(at(5, 11))).toEqual({});
    expect((await notes("quiet"))["daily ceiling"]).toBe(1);
  });

  it("sold out before the ten minutes are up: no email about it", async () => {
    await restock("R763", at(30));
    await pg.exec("update store_sku_status set status = 'unavailable' where store_number = 'R763'");
    expect(await tick(at(30, 11))).toEqual({});
    expect((await notes("never"))["sold out again"]).toBe(1);
  });

  it("the phone confirms a push while the email waits: no email, and none after", async () => {
    await restock("R763", at(40));
    await pg.exec(`update push_subscriptions set last_delivered_at = ${iso(at(40, 5))} where id = 'd_quiet'`);
    expect(await tick(at(40, 11))).toEqual({ never: ["R763"] });
    expect((await notes("quiet"))["a phone confirmed a push"]).toBe(1);
    const later = await restock("R192", at(41));
    expect(later.pushed).toContain("quiet");
    const queued = await pg.query<{ n: number }>("select count(*)::int n from quiet_phone_mail where user_id = 'quiet' and sent_at is null and closed_at is null");
    expect(queued.rows[0].n).toBe(0); // not even queued any more
    await tick(at(41, 11));
  });

  it("an email that fails is not retried late", async () => {
    emailFails = true;
    await restock("R041", at(60));
    expect(await tick(at(60, 11))).toEqual({});
    expect(errors.filter((m) => m.startsWith("quiet-phone alert email failed"))).toHaveLength(1);
    expect((await notes("never"))["send failed"]).toBe(1);
    emailFails = false;
    expect(await tick(at(60, 30))).toEqual({});
  });

  it("a week on, the member whose plan is ending hears of a store once more", async () => {
    await restock("R055", at(8 * 24));
    const sent = await tick(at(8 * 24, 11));
    expect(sent.ending).toEqual(["R055"]);
    expect(sent.never).toEqual(["R055"]);
  });
});

describe("the alert path", () => {
  const src = readFileSync("src/lib/stock/notify.ts", "utf8");
  it("queues for quiet phones only where the email is not already going, and only alerts that were pushed", () => {
    expect(src).toContain("if (!emailToo && phonesQuiet(devices, now)) {");
    expect(src).toContain("const pushed = g.hits.filter((h) => !byEmail.includes(h));");
    expect(src).toContain("const mail = emailPlan(g.hits, byEmail, devices.length > 0, emailToo);");
  });
  it("every poller host sends the merged emails on its tick", () => {
    const loop = readFileSync("poller/main.ts", "utf8");
    expect(loop).toContain("await flushQuietPhoneMail();");
  });
  it("a quiet phone gets no reminder emails: reminders go by email only to a member with no device at all", () => {
    // Owner, 2026-12-03: email alerts get as many follow-ups as a phone does. That is the member whose alerts go by
    // email because no device is on; the merged email of a quiet phone and the email copies are not repeated.
    const reminders = readFileSync("src/lib/stock/reminders.ts", "utf8");
    expect(reminders).not.toContain("phonesQuiet");
    expect(reminders).not.toContain("queueQuietPhoneMail");
    expect(reminders).not.toContain("emailWithPush");
    expect(reminders.match(/sendAlertEmail\(/g)).toHaveLength(1);
    expect(reminders).toMatch(/if \(!\(devicesOf\.get\(b\[0\]\.userId\) \?\? \[\]\)\.length\) mailOf\.set/);
  });
});
