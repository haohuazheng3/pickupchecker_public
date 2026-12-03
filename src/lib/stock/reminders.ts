/**
 * "Still in stock" reminders (owner, 2026-11-22: a competitor repeats while a store has not sold out; "every half
 * hour"). A restock still alerts once (notify.ts). While that configuration then stays listed, the members who got
 * that alert get a push every REMIND.everyMin minutes:
 *  • at most REMIND.max of them per alert (owner 2026-12-03: the alert at the restock is what matters, then two more
 *    while it stays listed, three banners in all). A new batch is a new alert with its own two;
 *  • until the store's clock next reads REMIND.toHour (9 PM): the day of the alert, or the next day for an alert sent
 *    at night. Until 2026-11-25 they stopped after 2 hours; the owner's own stores then stayed listed all afternoon
 *    with no word after the fourth push ("很多门店都有货，但是并没有半个小时给我推送一次"). Not "until it sells out":
 *    that day 80 % of all store × configuration pairs were listed, some for 8 days: 1,900 banners every half hour;
 *  • from REMIND.fromHour to REMIND.toHour in the store's own zone;
 *  • the way the alert went: by push to a member with a device; by email to a member with none, who gets every
 *    alert by email (owner 2026-12-03: "邮件的提醒的话，就根据设备提醒一样的次数"), one email for all their stores.
 *    Until then reminders were push only. The email copies some members get beside a push are not repeated;
 *  • only while the last check (≤ FRESH_MS old) says available, with no sell-out waiting for its confirmation;
 *  • only while the rule is on, unpaused and covered by the plan: turning it off stops them at the next tick.
 * Each reminder is claimed in stock_reminders before it is sent, so a restart or a second host never repeats one.
 */
import { and, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { PART_INDEX, STORE_INDEX, countryOfStore, itemFor, modelKeyFor, storeTimeZone } from "../apple/catalog";
import { errorMessage, recordError } from "../errors";
import { langOfUser } from "../i18n/notify";
import { logOps } from "../ops";
import { sendAlertEmail } from "../mail/resend";
import { REMIND, coveredWatchIds, effectivePlan } from "../plans";
import { restockPayload } from "../push/payload";
import { enabledSubscriptionsFor, notifyPushStopped, pushConfigured, sendPushToRows } from "../push/server";
import { ruleMatches, trackInFlight } from "./notify";

const MIN = 60_000;
export const EVERY_MS = REMIND.everyMin * MIN;
/** Configurations of one store that restocked seconds apart share one banner. */
export const TOGETHER_MS = 2 * MIN;
/** Never remind from data older than this. */
export const FRESH_MS = 90_000;
/** A listing that just came back is left to the restock alert (notify.ts records it once the sends finish). */
export const SETTLE_MS = 60_000;
/** Banners sent side by side: at 8 AM a whole zone's night alerts come due in one tick. */
const SEND_AT_ONCE = 20;

/** One alert that was sent, with the reminders that followed it. */
export interface Alerted {
  id: number;
  watchId: string;
  userId: string;
  storeNumber: string;
  partNumber: string;
  sentAt: Date;
  /** Since when the pair's current listing is up. */
  since: Date | null;
  /** The reminders already claimed for this alert: the highest seq, and when it was claimed. */
  count: number;
  lastAt: Date | null;
}

/** Pure: is it daytime (REMIND.fromHour–toHour) on this clock? */
export function inReminderHours(now: Date, timeZone: string): boolean {
  let hour: number;
  try {
    hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(now));
  } catch {
    return false; // An unknown zone: no reminder rather than one at 3 AM.
  }
  return hour >= REMIND.fromHour && hour < REMIND.toHour;
}

/**
 * Pure: the last time this clock read REMIND.toHour:00, where the reminders of every alert sent before it ended.
 * Null for an unknown zone. Read off the wall clock, so it is an hour out on the two days a year the clocks change.
 */
export function reminderDayStart(now: Date, timeZone: string): Date | null {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now);
    const n = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const sinceSec = ((n("hour") - REMIND.toHour + 24) % 24) * 3600 + n("minute") * 60 + n("second");
    if (!Number.isFinite(sinceSec)) return null;
    return new Date(Math.floor(now.getTime() / 1000) * 1000 - sinceSec * 1000);
  } catch {
    return null;
  }
}

/** Pure: when this alert's next reminder is due (half an hour after the alert, then after each reminder). */
export function nextReminderAt(a: Pick<Alerted, "sentAt" | "lastAt">): Date {
  return new Date((a.lastAt ?? a.sentAt).getTime() + EVERY_MS);
}

/** Pure: each rule × store × configuration follows its newest alert only (a new batch starts its own day of reminders). */
export function newestPerPair<T extends Pick<Alerted, "id" | "watchId" | "storeNumber" | "partNumber" | "sentAt">>(rows: T[]): T[] {
  const newest = new Map<string, T>();
  for (const r of rows) {
    const k = `${r.watchId}|${r.storeNumber}|${r.partNumber}`;
    const had = newest.get(k);
    if (!had || r.sentAt > had.sentAt || (r.sentAt.getTime() === had.sentAt.getTime() && r.id > had.id)) newest.set(k, r);
  }
  return [...newest.values()];
}

/**
 * Pure: the banners to send now, one per member × store. A banner goes out when one of its configurations is due,
 * and takes along the ones due within TOGETHER_MS. An alert sent before the store's last REMIND.toHour has had its day.
 */
export function planReminders<T extends Alerted>(alerts: T[], now: Date, zoneOf: (storeNumber: string) => string | null): T[][] {
  const byBanner = new Map<string, { a: T; at: number }[]>();
  for (const a of alerts) {
    if (a.count >= REMIND.max) continue;
    if (a.since && a.since > a.sentAt && now.getTime() - a.since.getTime() < SETTLE_MS) continue;
    const at = nextReminderAt(a).getTime();
    if (at > now.getTime() + TOGETHER_MS) continue;
    const zone = zoneOf(a.storeNumber);
    if (!zone || !inReminderHours(now, zone)) continue;
    const dayStart = reminderDayStart(now, zone);
    if (!dayStart || a.sentAt <= dayStart) continue;
    const k = `${a.userId}|${a.storeNumber}`;
    byBanner.set(k, [...(byBanner.get(k) ?? []), { a, at }]);
  }
  return [...byBanner.values()].filter((g) => g.some((x) => x.at <= now.getTime())).map((g) => g.sort((x, y) => x.at - y.at).map((x) => x.a));
}

export interface ReminderStats { due: number; sent: number; failed: number }

/** One tick, for the stores of the countries this host polls. */
export function sendStockReminders(duty: { us: boolean; intl: boolean }, now = new Date()): Promise<ReminderStats> {
  return trackInFlight(tick(duty, now));
}

/** Stores that share a clock, and the 9 PM that began their reminder day. */
export interface ReminderZone { storeNumbers: string[]; dayStart: Date }

/** Pure: of these stores, the ones where it is daytime now, grouped by zone. */
export function openZones(storeNumbers: string[], now: Date, zoneOf: (storeNumber: string) => string | null): ReminderZone[] {
  const byZone = new Map<string, ReminderZone>();
  for (const num of storeNumbers) {
    const zone = zoneOf(num);
    if (!zone || !inReminderHours(now, zone)) continue;
    const dayStart = reminderDayStart(now, zone);
    if (!dayStart) continue;
    const z = byZone.get(zone) ?? { storeNumbers: [], dayStart };
    z.storeNumbers.push(num);
    byZone.set(zone, z);
  }
  return [...byZone.values()];
}

/**
 * The alerts that may be due a reminder in these zones. Only those come back (2,700 alerts were live at once on
 * 11-25, and this runs every 15 s on every host): sent since the zone's day began, the newest of their rule × store ×
 * configuration, the pair listed on a fresh check, reminded fewer than REMIND.max times, and not for almost half an hour.
 */
export function dueQuery(d: ReturnType<typeof db>, zones: ReminderZone[], now: Date) {
  const n = schema.notifications, w = schema.watches, s = schema.storeSkuStatus;
  const soon = new Date(now.getTime() + TOGETHER_MS - EVERY_MS);
  return d
    .select({
      id: n.id, watchId: n.watchId, userId: n.userId, storeNumber: n.storeNumber, partNumber: n.partNumber, sentAt: n.createdAt,
      since: s.since, quote: s.quote, email: schema.users.email, locale: schema.users.locale,
      model: w.model, storages: w.storages, colors: w.colors, storeNumbers: w.storeNumbers,
      count: sql<number>`coalesce((select max(r.seq) from stock_reminders r where r.notification_id = ${n.id}), 0)::int`,
      lastAt: sql<Date | string | null>`(select max(r.created_at) from stock_reminders r where r.notification_id = ${n.id})`,
    })
    .from(n)
    .innerJoin(w, eq(w.id, n.watchId))
    .innerJoin(schema.users, eq(schema.users.id, n.userId))
    .innerJoin(s, and(eq(s.storeNumber, n.storeNumber), eq(s.partNumber, n.partNumber)))
    .where(and(
      // The earliest day start of all, for notifications_at_idx (migration 0023); each zone's own bound follows.
      gt(n.createdAt, new Date(Math.min(...zones.map((z) => z.dayStart.getTime())))),
      or(...zones.map((z) => and(inArray(n.storeNumber, z.storeNumbers), gt(n.createdAt, z.dayStart)))),
      eq(n.status, "sent"),
      eq(w.active, true),
      eq(w.paused, false),
      eq(s.status, "available"),
      isNull(s.pendingStatus),
      gt(s.lastCheckedAt, new Date(now.getTime() - FRESH_MS)),
      sql`not exists (select 1 from notifications newer where newer.watch_id = ${n.watchId} and newer.store_number = ${n.storeNumber} and newer.part_number = ${n.partNumber} and newer.status = 'sent' and newer.created_at > ${n.createdAt})`,
      // Not yet reminded REMIND.max times.
      sql`coalesce((select max(r.seq) from stock_reminders r where r.notification_id = ${n.id}), 0) < ${REMIND.max}`,
      // Not reminded, and not alerted, for almost half an hour (a reminder is always later than its alert).
      lte(n.createdAt, soon),
      sql`not exists (select 1 from stock_reminders recent where recent.notification_id = ${n.id} and recent.created_at > ${soon})`,
    ));
}

async function tick(duty: { us: boolean; intl: boolean }, now: Date): Promise<ReminderStats> {
  const stats: ReminderStats = { due: 0, sent: 0, failed: 0 };
  if (!(duty.us || duty.intl)) return stats;
  // This host's stores where it is daytime: at night there is nothing to ask the database.
  const zoneOf = (num: string) => { const store = STORE_INDEX.get(num); return store ? storeTimeZone(store) : null; };
  const zones = openZones([...STORE_INDEX.keys()].filter((num) => (countryOfStore(num) === "us" ? duty.us : duty.intl)), now, zoneOf);
  if (zones.length === 0) return stats;
  const d = db();
  const w = schema.watches, r = schema.stockReminders;
  const rows = await dueQuery(d, zones, now);
  const alerts = newestPerPair(rows).filter((x) => {
    const item = PART_INDEX.get(x.partNumber);
    return !!item && ruleMatches(x, modelKeyFor(item.model), item.storage, item.color, x.storeNumber);
  }).map((x) => ({ ...x, lastAt: x.lastAt ? new Date(x.lastAt) : null }));
  const banners = planReminders(alerts, now, zoneOf);
  if (banners.length === 0) return stats;

  const userIds = [...new Set(banners.map((b) => b[0].userId))];
  const [rules, subs, devicesOf] = await Promise.all([
    d.select({ id: w.id, userId: w.userId, active: w.active, createdAt: w.createdAt }).from(w).where(inArray(w.userId, userIds)),
    d.select().from(schema.subscriptions).where(inArray(schema.subscriptions.userId, userIds)),
    enabledSubscriptionsFor(userIds),
  ]);
  const coveredOf = new Map(userIds.map((u) => [u, coveredWatchIds(rules.filter((x) => x.userId === u), effectivePlan(subs.filter((x) => x.userId === u)).plan.limit)]));

  const send = async (banner: (typeof banners)[number]) => {
    const { userId, email, locale, storeNumber } = banner[0];
    const devices = devicesOf.get(userId) ?? [];
    const covered = banner.filter((h) => coveredOf.get(userId)?.has(h.watchId));
    if (!devices.length || !covered.length || !pushConfigured()) return;
    const setStatus = (ids: { id: number; seq: number }[], status: "sent" | "failed") =>
      Promise.all(ids.map((c) => d.update(r).set({ status }).where(and(eq(r.notificationId, c.id), eq(r.seq, c.seq)))));
    let claimed: { id: number; seq: number }[] = [];
    try {
      claimed = await d.insert(r)
        .values(covered.map((h) => ({ notificationId: h.id, seq: h.count + 1, userId, createdAt: now })))
        .onConflictDoNothing()
        .returning({ id: r.notificationId, seq: r.seq });
      const hits = covered.filter((h) => claimed.some((c) => c.id === h.id));
      if (!hits.length) return;
      stats.due += hits.length;
      const store = STORE_INDEX.get(storeNumber)!;
      const lang = langOfUser(locale);
      const lines = hits.map((h) => ({ item: itemFor(h.partNumber, store.country)!, store, quote: h.quote }));
      // No events: a reminder's receipt must not mark the restock alert itself as delivered.
      const res = await sendPushToRows(devices, restockPayload(lines, hits[0].watchId, now, lang, { still: true }), { source: "poller", events: [] });
      if (res.sent === 0 && res.disabledRows.length) await notifyPushStopped(userId, email, res.disabledRows, now, lang).catch(() => undefined);
      if (res.sent > 0) stats.sent += hits.length;
      else stats.failed += hits.length;
      await setStatus(claimed, res.sent > 0 ? "sent" : "failed");
    } catch (e) {
      stats.failed += claimed.length;
      await recordError("poller", `still-in-stock reminder failed: ${errorMessage(e)}`, { userId, store: storeNumber }).catch(() => undefined);
      await setStatus(claimed, "failed").catch(() => undefined);
    }
  };
  // A member with no device gets alerts by email, and the reminders with them: one email for all their stores.
  const mailOf = new Map<string, (typeof banners)[number]>();
  let mailed = 0;
  for (const b of banners) if (!(devicesOf.get(b[0].userId) ?? []).length) mailOf.set(b[0].userId, [...(mailOf.get(b[0].userId) ?? []), ...b]);
  const mail = async (group: (typeof banners)[number]) => {
    const { userId, email, locale } = group[0];
    const covered = group.filter((h) => coveredOf.get(userId)?.has(h.watchId));
    if (!covered.length || !email) return;
    const setStatus = (ids: { id: number; seq: number }[], status: "sent" | "failed") =>
      Promise.all(ids.map((c) => d.update(r).set({ status }).where(and(eq(r.notificationId, c.id), eq(r.seq, c.seq)))));
    let claimed: { id: number; seq: number }[] = [];
    try {
      claimed = await d.insert(r)
        .values(covered.map((h) => ({ notificationId: h.id, seq: h.count + 1, userId, createdAt: now })))
        .onConflictDoNothing()
        .returning({ id: r.notificationId, seq: r.seq });
      const hits = covered.filter((h) => claimed.some((c) => c.id === h.id));
      if (!hits.length) return;
      stats.due += hits.length;
      const lines = hits.map((h) => { const store = STORE_INDEX.get(h.storeNumber)!; return { item: itemFor(h.partNumber, store.country)!, store, quote: h.quote }; });
      await sendAlertEmail(email, lines, hits[0].watchId, langOfUser(locale), { still: true });
      stats.sent += hits.length;
      mailed += 1;
      await setStatus(claimed, "sent");
    } catch (e) {
      stats.failed += claimed.length;
      await recordError("poller", `still-in-stock reminder email failed: ${errorMessage(e)}`, { userId }).catch(() => undefined);
      await setStatus(claimed, "failed").catch(() => undefined);
    }
  };
  for (let i = 0; i < banners.length; i += SEND_AT_ONCE) await Promise.all(banners.slice(i, i + SEND_AT_ONCE).map(send));
  const mails = [...mailOf.values()];
  for (let i = 0; i < mails.length; i += SEND_AT_ONCE) await Promise.all(mails.slice(i, i + SEND_AT_ONCE).map(mail));
  if (stats.due) await logOps("poller", "debug", `still-in-stock reminders: ${stats.sent} sent, ${stats.failed} failed`, { ...stats, banners: banners.length, emails: mailed }).catch(() => undefined);
  return stats;
}
