/**
 * One tick of the "Still in stock" reminders (src/lib/stock/reminders.ts), run as the poller runs it against a real
 * Postgres: an in-memory one (PGlite) with every migration applied, and only the push send itself replaced.
 * The rows are the owner's account on 2026-11-25 ("很多门店都有货，但是并没有半个小时给我推送一次"): Apple Twelve Oaks
 * restocked at 9:47 AM and was still listed at 1:42 PM. Since 2026-12-03 an alert gets at most two reminders: here it
 * has had one, so the second is due, and after that it is left alone. A member with no device gets alerts by email,
 * and since that day the reminders too (as many, one email).
 *
 * PGlite is 27 MB and not a dependency (the poller hosts install the dev ones too). The run is skipped without it:
 *   npm install --no-save @electric-sql/pglite && npx vitest run tests/reminders-tick.test.ts
 */
import { beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import * as schema from "@/lib/db/schema";

interface Lite { exec(sql: string): Promise<unknown>; query<T>(sql: string): Promise<{ rows: T[] }> }
const PGLITE = "@electric-sql/pglite";
const lite = await import(/* @vite-ignore */ PGLITE).then((m: { PGlite: new () => Lite }) => new m.PGlite(), () => null);
const pg = lite as Lite;
const pdb = lite ? (await import("drizzle-orm/pglite")).drizzle(lite as never, { schema }) : null;
const sent: { rows: { id: string; userId: string }[]; payload: { title: string; body: string; tag: string; url: string } }[] = [];
const errors: string[] = [];
const mails: { to: string; lines: number; still: boolean | undefined }[] = [];

vi.mock("@/lib/mail/resend", async (orig) => ({
  ...(await orig<typeof import("@/lib/mail/resend")>()),
  sendAlertEmail: vi.fn(async (to: string, lines: unknown[], _watchId: string, _lang: string, opts?: { still?: boolean }) => { mails.push({ to, lines: lines.length, still: opts?.still }); return "mail-1"; }),
}));
vi.mock("@/lib/db", async () => ({ db: () => pdb, schema: await import("@/lib/db/schema") }));
vi.mock("@/lib/ops", () => ({ logOps: vi.fn(async () => undefined) }));
vi.mock("@/lib/errors", async (orig) => ({ ...(await orig<typeof import("@/lib/errors")>()), recordError: vi.fn(async (_s: string, m: string) => { errors.push(m); }) }));
vi.mock("@/lib/push/server", async (orig) => ({
  ...(await orig<typeof import("@/lib/push/server")>()),
  pushConfigured: () => true,
  notifyPushStopped: vi.fn(async () => undefined),
  sendPushToRows: vi.fn(async (rows: { id: string; userId: string }[], payload: never) => { sent.push({ rows, payload }); return { sent: rows.length, failed: 0, disabled: 0, firstId: rows[0]?.id ?? null, disabledRows: [], errors: [] }; }),
}));

const NOW = new Date("2026-11-25T18:42:00Z"); // 1:42 PM in Detroit
const reminders = () => pg.query<{ id: number; seq: number; status: string }>("select notification_id as id, seq, status from stock_reminders order by notification_id, seq").then((r) => r.rows);

beforeAll(async () => {
  if (!lite) return;
  const dir = new URL("../drizzle/", import.meta.url);
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    try { await pg.exec(readFileSync(new URL(f, dir), "utf8").replaceAll("--> statement-breakpoint", "")); }
    catch (e) { throw new Error(`${f}: ${(e as Error).message}`); }
  }
  const fresh = "'2026-11-25T18:41:50Z'";
  await pg.exec(`
    insert into users (id, email) values ('u1','u1@example.com'),('u2','u2@example.com'),('u3','u3@example.com');
    insert into subscriptions (id, user_id, plan, alert_limit, status) values ('s1','u1','max',50,'active'),('s2','u2','max',50,'active');
    insert into push_subscriptions (id, user_id, endpoint, p256dh, auth) values ('d1','u1','https://push.example/1','k','a');
    insert into watches (id, user_id, model, storages, colors, store_numbers, active, paused, created_at) values
      ('w041','u1','duo','["512GB"]','["Star White"]','["R041"]',true,false,'2026-11-05'),
      ('w055','u1','duo','["512GB"]','["Star White"]','["R055"]',true,false,'2026-11-05'),
      ('w616','u1','duo','["512GB"]','["Star White"]','["R616"]',true,false,'2026-11-05'),
      ('w192','u1','duo','["512GB"]','["Star White"]','["R192"]',true,true ,'2026-11-05'),
      ('w132','u1','duo','["512GB"]','["Star White"]','["R132"]',true,false,'2026-11-05'),
      ('w763','u1','duo','["512GB"]','["Star White"]','["R763"]',true,false,'2026-11-05'),
      ('w230','u1','duo','["512GB"]','["Star White"]','["R230"]',true,false,'2026-11-05'),
      ('w763n','u1','duo','["512GB"]','["Night Sky"]','["R763"]',true,false,'2026-11-05'),
      ('x041','u2','duo','["512GB"]','["Star White"]','["R041"]',true,false,'2026-11-05'),
      ('y041','u3','duo','["512GB"]','["Star White"]','["R041"]',true,false,'2026-11-05');
    insert into store_sku_status (store_number, part_number, status, quote, since, last_checked_at, pending_status) values
      ('R041','MK1G4LL/A','available','Available Today','2026-11-25T14:47:21Z',${fresh},null),
      ('R055','MK1G4LL/A','available','Available Today','2026-11-24T23:00:00Z',${fresh},null),
      ('R616','MK1G4LL/A','available','Available Today','2026-11-25T17:07:31Z',${fresh},null),
      ('R192','MK1G4LL/A','available','Available Today','2026-11-25T14:58:57Z',${fresh},null),
      ('R132','MK1G4LL/A','available','Available Today','2026-11-25T18:36:59Z',${fresh},null),
      ('R763','MK1G4LL/A','available','Available Today','2026-11-25T14:54:36Z',${fresh},'unavailable'),
      ('R763','MK1H4LL/A','available','Available Today','2026-11-25T14:54:36Z','2026-11-25T18:39:00Z',null),
      ('R230','MK1G4LL/A','unavailable','Currently unavailable','2026-11-25T16:00:00Z',${fresh},null);
    insert into notifications (id, watch_id, user_id, event_id, store_number, part_number, channel, status, created_at) values
      (1,'w041','u1',1,'R041','MK1G4LL/A','push','sent','2026-11-25T14:47:22Z'),   -- 1 reminder, at 16:47: its second is due
      (2,'w055','u1',2,'R055','MK1G4LL/A','push','sent','2026-11-25T01:00:00Z'),   -- 8 PM yesterday in Detroit: its day is over
      (3,'w616','u1',3,'R616','MK1G4LL/A','push','sent','2026-11-25T17:07:32Z'),   -- reminded 10 minutes ago
      (4,'w192','u1',4,'R192','MK1G4LL/A','push','sent','2026-11-25T14:58:58Z'),   -- rule paused
      (5,'w132','u1',5,'R132','MK1G4LL/A','push','sent','2026-11-25T15:10:15Z'),   -- an older batch of the same pair
      (6,'w132','u1',6,'R132','MK1G4LL/A','push','sent','2026-11-25T18:37:00Z'),   -- its newest alert, 5 minutes old
      (7,'w763','u1',7,'R763','MK1G4LL/A','push','sent','2026-11-25T14:54:37Z'),   -- a sell-out waiting for its confirmation
      (8,'w763n','u1',8,'R763','MK1H4LL/A','push','sent','2026-11-25T14:54:37Z'),  -- last checked 3 minutes ago: stale
      (9,'w230','u1',9,'R230','MK1G4LL/A','push','sent','2026-11-25T15:00:00Z'),   -- sold out
      (10,'x041','u2',1,'R041','MK1G4LL/A','email','sent','2026-11-25T14:47:22Z'), -- a member with no push device
      (11,'y041','u3',1,'R041','MK1G4LL/A','push','sent','2026-11-25T14:47:22Z'),  -- no plan any more
      (12,'w041','u1',0,'R041','MK1G4LL/A','push','failed','2026-11-25T18:00:00Z');-- a failed send is not an alert
    insert into push_subscriptions (id, user_id, endpoint, p256dh, auth) values ('d3','u3','https://push.example/3','k','a');
    insert into stock_reminders (notification_id, seq, user_id, status, created_at) values
      (1,1,'u1','sent','2026-11-25T16:47:57Z'),
      (3,1,'u1','sent','2026-11-25T18:32:00Z'),
      (5,1,'u1','sent','2026-11-25T15:40:17Z');
  `);
});

describe.skipIf(!lite)("one tick, as the poller runs it", () => {
  it("sends the second reminder of the listing that is due, and nothing else", async () => {
    const { sendStockReminders } = await import("@/lib/stock/reminders");
    const stats = await sendStockReminders({ us: true, intl: true }, NOW);
    expect(errors).toEqual([]);
    expect(stats).toEqual({ due: 2, sent: 2, failed: 0 }); // u1's phone, and u2's email
    expect(sent).toHaveLength(1);
    expect(mails).toEqual([{ to: "u2@example.com", lines: 1, still: true }]); // no device: the reminder goes the way the alert went
    expect(sent[0].rows.map((r) => r.id)).toEqual(["d1"]);
    expect(sent[0].payload.title).toContain("iPhone Duo 512GB Star White");
    expect(sent[0].payload.body).toMatch(/^Still in stock · Apple Twelve Oaks · Novi, MI/);
    expect(sent[0].payload.url).toBe("/stores/michigan/novi/twelveoaks?from=push");
    const rows = await reminders();
    expect(rows.filter((r) => r.id === 1).map((r) => [r.seq, r.status])).toEqual([[1, "sent"], [2, "sent"]]);
    expect(rows.filter((r) => r.id === 10).map((r) => [r.seq, r.status])).toEqual([[1, "sent"]]);
    expect(rows).toHaveLength(5);
  });
  it("the next tick repeats nothing; 15 seconds before the half hour neither", async () => {
    const { sendStockReminders } = await import("@/lib/stock/reminders");
    expect(await sendStockReminders({ us: true, intl: true }, new Date(NOW.getTime() + 15_000))).toEqual({ due: 0, sent: 0, failed: 0 });
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-25T19:11:40Z' where last_checked_at = '2026-11-25T18:41:50Z'");
    expect(await sendStockReminders({ us: true, intl: true }, new Date("2026-11-25T19:11:45Z"))).toMatchObject({ sent: 2 }); // R616 (19:02) and R132's newest alert (19:07)
    expect(sent.slice(1).map((s) => s.payload.body.split(" · ")[1]).sort()).toEqual(["Apple Eastwood Towne Center", "Apple Woodland"]);
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-25T19:11:55Z' where last_checked_at = '2026-11-25T19:11:40Z'");
    expect(await sendStockReminders({ us: true, intl: true }, new Date("2026-11-25T19:12:00Z"))).toEqual({ due: 1, sent: 1, failed: 0 }); // Twelve Oaks, 30 minutes on: the phone has had its two; the email member gets a second
    expect(mails).toHaveLength(2);
    expect((await reminders()).filter((r) => r.id === 10).map((r) => r.seq)).toEqual([1, 2]);
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-25T19:42:10Z' where last_checked_at = '2026-11-25T19:11:55Z'");
    expect(await sendStockReminders({ us: true, intl: true }, new Date("2026-11-25T19:42:15Z"))).toEqual({ due: 1, sent: 1, failed: 0 }); // R132's newest alert: its second push
    expect(mails).toHaveLength(2); // and no third email
    expect((await reminders()).filter((r) => r.id === 10).map((r) => r.seq)).toEqual([1, 2]);
    expect((await reminders()).filter((r) => r.id === 1).map((r) => r.seq)).toEqual([1, 2]);
    expect((await reminders()).filter((r) => r.id === 3).map((r) => r.seq)).toEqual([1, 2]);
    expect((await reminders()).filter((r) => r.id === 5).map((r) => r.seq)).toEqual([1]); // the older batch is not followed
    expect((await reminders()).filter((r) => r.id === 6).map((r) => r.seq)).toEqual([1, 2]); // 19:07 and 19:42
    expect(sent).toHaveLength(4); // the 19:42 tick also sent R132's newest alert its second reminder
  });
  it("a host with no US duty leaves the US stores alone, and at night nobody is asked", async () => {
    const { sendStockReminders } = await import("@/lib/stock/reminders");
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-25T19:59:55Z'");
    expect(await sendStockReminders({ us: false, intl: true }, new Date("2026-11-25T20:00:00Z"))).toEqual({ due: 0, sent: 0, failed: 0 });
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-26T02:29:55Z'");
    expect(await sendStockReminders({ us: true, intl: false }, new Date("2026-11-26T02:30:00Z"))).toEqual({ due: 0, sent: 0, failed: 0 }); // 9:30 PM in Detroit
    await pg.exec("update store_sku_status set last_checked_at = '2026-11-26T14:59:55Z'");
    expect(await sendStockReminders({ us: true, intl: false }, new Date("2026-11-26T15:00:00Z"))).toEqual({ due: 0, sent: 0, failed: 0 }); // 10 AM the next day: still listed, yesterday's alerts
    expect(errors).toEqual([]);
    expect(sent).toHaveLength(4); // the 19:42 tick also sent R132's newest alert its second reminder
  });
});
