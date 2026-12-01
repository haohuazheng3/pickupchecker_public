/**
 * The email for a member whose phones stopped confirming pushes (push/platform.ts phonesQuiet).
 *
 * Why it exists (2026-11-25): the push service answers 201 for a Home Screen app that was deleted or silenced, the
 * device row stays enabled, "has a phone" pauses the member's email, and they get nothing at all.
 *
 * What the owner asked for the same day ("邮件提醒不要像是设备提醒那么频繁…是关于有货，而不是提醒他们之前出了问题…更多的是将一些
 * restock 进行合并，除非一些新店有货就需要进行提醒…确定用户已经买到手机就不要过多邮件提醒"):
 *  - it is the ordinary "in stock" email, nothing about the phone;
 *  - restocks are merged: an alert is not emailed at once but queued (quiet_phone_mail), and everything queued within
 *    QUIET_MAIL_HOLD_MS of a member's first one goes out as one email;
 *  - only a new store sends one: a store already named in an email to the member in the last
 *    QUIET_MAIL_STORE_EVERY_MS is not news, and its repeat restocks are folded away;
 *  - only what is still on the shelf when the email goes: a unit gone within minutes is of no use to someone who is
 *    not looking at their phone;
 *  - no email at all if a phone confirmed a push meanwhile (the hold gives this very push the time to be confirmed);
 *  - a member whose plan is set to end most likely has their phone: one email a week (QUIET_MAIL_ENDING_EVERY_MS).
 *    Nothing we store says for certain that someone bought one; a cancelled plan beside a silent phone is the nearest;
 *  - never more than QUIET_MAIL_MAX_PER_DAY a day to anyone.
 *
 * Replay of the week before (248 members, 9,743 pushed alerts): one email per alert sweep 8,744; this rule about 909
 * (130 a day; 731 of them to the 70 members whose plan still renews).
 */
import { and, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";
import { db, schema } from "../db";
import { STORE_INDEX, itemFor } from "../apple/catalog";
import { sendAlertEmail, type AlertLine } from "../mail/resend";
import { recordError, errorMessage } from "../errors";
import { logOps } from "../ops";
import { phonesQuiet } from "../push/platform";
import { effectivePlan } from "../plans";
import { langOfUser } from "../i18n/notify";

/** Restocks within this long of a member's first queued one are merged into one email. */
export const QUIET_MAIL_HOLD_MS = 10 * 60 * 1000;
/** A store named in an email to the member is not a "new store" again for this long. */
export const QUIET_MAIL_STORE_EVERY_MS = 24 * 3600 * 1000;
/** The most of these emails one member gets in 24 hours, however many stores come back. */
export const QUIET_MAIL_MAX_PER_DAY = 3;
/** A member whose plan is set to end: at most one in this long. */
export const QUIET_MAIL_ENDING_EVERY_MS = 7 * 24 * 3600 * 1000;
const KEEP_MS = 14 * 24 * 3600 * 1000;

export interface QuietHit { userId: string; watchId: string; eventId: number | null; storeNumber: string; partNumber: string; quote: string | null }

/** The alert was pushed to phones that confirm nothing: remember it for the merged email (no email is sent here). */
export async function queueQuietPhoneMail(hits: QuietHit[], now: Date): Promise<void> {
  if (hits.length === 0) return;
  await db().insert(schema.quietPhoneMail).values(hits.map((h) => ({ ...h, createdAt: now })));
}

/* ------------------------------------------------------------------ the decision (pure) */

export interface PendingLine { id: number; storeNumber: string; partNumber: string; createdAt: Date; inStock: boolean }

export interface MemberMailState {
  /** Store → when an email to this member last named it. */
  told: Map<string, Date>;
  /** These emails sent to the member in the last 24 hours. */
  sentLastDay: number;
  lastEmailAt: Date | null;
  /** The plan is set to end (or there is none any more). */
  ending: boolean;
  /** Still true that none of the member's phones confirms pushes. */
  phonesStillQuiet: boolean;
}

export type QuietMailPlan =
  | { kind: "wait" }
  | { kind: "close"; note: string }
  | { kind: "send"; send: PendingLine[]; drop: PendingLine[] };

export function planQuietMail(pending: PendingLine[], s: MemberMailState, now: Date): QuietMailPlan {
  if (pending.length === 0) return { kind: "wait" };
  const oldest = Math.min(...pending.map((p) => p.createdAt.getTime()));
  if (now.getTime() - oldest < QUIET_MAIL_HOLD_MS) return { kind: "wait" };
  if (!s.phonesStillQuiet) return { kind: "close", note: "a phone confirmed a push" };
  const live = pending.filter((p) => p.inStock);
  if (live.length === 0) return { kind: "close", note: "sold out again" };
  const isNew = (store: string) => {
    const t = s.told.get(store);
    return !t || now.getTime() - t.getTime() >= QUIET_MAIL_STORE_EVERY_MS;
  };
  if (!live.some((p) => isNew(p.storeNumber))) return { kind: "close", note: "no new store" };
  if (s.ending && s.lastEmailAt && now.getTime() - s.lastEmailAt.getTime() < QUIET_MAIL_ENDING_EVERY_MS) return { kind: "close", note: "plan ending: one a week" };
  if (s.sentLastDay >= QUIET_MAIL_MAX_PER_DAY) return { kind: "close", note: "daily ceiling" };
  // One email with everything of theirs that is on the shelf now: the new store, and repeats that came with it.
  return { kind: "send", send: live, drop: pending.filter((p) => !p.inStock) };
}

/* ------------------------------------------------------------------ the sender (every poller host, each tick) */

export interface QuietMailStats { members: number; sent: number; closed: number; failed: number }

let lastPrune = 0;

/**
 * Sends the merged emails that are due. Every host runs it; a member's rows are claimed in one UPDATE, so one host
 * sends. A failed send closes its rows instead of trying again: a late "in stock" email is worse than none.
 */
export async function flushQuietPhoneMail(now = new Date()): Promise<QuietMailStats> {
  const stats: QuietMailStats = { members: 0, sent: 0, closed: 0, failed: 0 };
  const d = db();
  const q = schema.quietPhoneMail;
  const open = and(isNull(q.sentAt), isNull(q.closedAt));
  if (now.getTime() - lastPrune > 3_600_000) {
    lastPrune = now.getTime();
    await d.delete(q).where(lt(q.createdAt, new Date(now.getTime() - KEEP_MS))).catch(() => undefined);
  }
  const due = await d.select({ userId: q.userId }).from(q).where(open).groupBy(q.userId)
    .having(sql`min(${q.createdAt}) <= ${new Date(now.getTime() - QUIET_MAIL_HOLD_MS)}`).limit(100);
  if (due.length === 0) return stats;
  const userIds = due.map((r) => r.userId);
  const dayAgo = new Date(now.getTime() - QUIET_MAIL_STORE_EVERY_MS);
  const [rows, sentRows, users, subs, devices] = await Promise.all([
    d.select().from(q).where(and(open, inArray(q.userId, userIds))),
    d.select({ userId: q.userId, storeNumber: q.storeNumber, sentAt: q.sentAt }).from(q).where(and(inArray(q.userId, userIds), gt(q.sentAt, dayAgo))),
    d.select({ id: schema.users.id, email: schema.users.email, locale: schema.users.locale, quietPhoneEmailAt: schema.users.quietPhoneEmailAt }).from(schema.users).where(inArray(schema.users.id, userIds)),
    d.select().from(schema.subscriptions).where(inArray(schema.subscriptions.userId, userIds)),
    d.select().from(schema.pushSubscriptions).where(and(inArray(schema.pushSubscriptions.userId, userIds), isNull(schema.pushSubscriptions.disabledAt))),
  ]);
  const st = schema.storeSkuStatus;
  const status = rows.length === 0 ? [] : await d
    .select({ store: st.storeNumber, part: st.partNumber, status: st.status, pending: st.pendingStatus, quote: st.quote })
    .from(st)
    .where(and(inArray(st.storeNumber, [...new Set(rows.map((r) => r.storeNumber))]), inArray(st.partNumber, [...new Set(rows.map((r) => r.partNumber))])));
  // On the shelf, with no sell-out waiting for its confirmation.
  const shelf = new Map(status.filter((s) => s.status === "available" && s.pending == null).map((s) => [`${s.store}|${s.part}`, s.quote]));

  for (const userId of userIds) {
    const mine = rows.filter((r) => r.userId === userId);
    const user = users.find((u) => u.id === userId);
    if (mine.length === 0) continue;
    stats.members++;
    const ids = mine.map((r) => r.id);
    const close = async (which: number[], note: string) => {
      if (which.length === 0) return;
      const r = await d.update(q).set({ closedAt: now, note }).where(and(inArray(q.id, which), open)).returning({ id: q.id });
      stats.closed += r.length;
    };
    if (!user) { await close(ids, "no such member"); continue; }
    const told = new Map<string, Date>();
    const sentTimes = new Set<number>();
    for (const r of sentRows) {
      if (r.userId !== userId || !r.sentAt) continue;
      sentTimes.add(r.sentAt.getTime());
      const was = told.get(r.storeNumber);
      if (!was || was < r.sentAt) told.set(r.storeNumber, r.sentAt);
    }
    const { sub } = effectivePlan(subs.filter((s) => s.userId === userId));
    const plan = planQuietMail(
      mine.map((r) => ({ id: r.id, storeNumber: r.storeNumber, partNumber: r.partNumber, createdAt: r.createdAt, inStock: shelf.has(`${r.storeNumber}|${r.partNumber}`) })),
      { told, sentLastDay: sentTimes.size, lastEmailAt: user.quietPhoneEmailAt, ending: !sub || sub.cancelAtPeriodEnd, phonesStillQuiet: phonesQuiet(devices.filter((x) => x.userId === userId), now) },
      now,
    );
    if (plan.kind === "wait") continue;
    if (plan.kind === "close") { await close(ids, plan.note); continue; }

    // Claimed in one statement: of two hosts that got this far, one gets the rows.
    const claimed = await d.update(q).set({ sentAt: now }).where(and(inArray(q.id, plan.send.map((p) => p.id)), open)).returning({ id: q.id });
    if (claimed.length === 0) continue;
    await close(plan.drop.map((p) => p.id), "sold out again");
    const got = new Set(claimed.map((c) => c.id));
    const lines: AlertLine[] = [];
    const seen = new Set<string>();
    let watchId = "";
    for (const r of mine) {
      const key = `${r.storeNumber}|${r.partNumber}`;
      if (!got.has(r.id) || seen.has(key)) continue;
      const store = STORE_INDEX.get(r.storeNumber);
      const item = store ? itemFor(r.partNumber, store.country) : null;
      if (!store || !item) continue;
      seen.add(key);
      watchId ||= r.watchId;
      lines.push({ item, store, quote: shelf.get(key) ?? r.quote });
    }
    try {
      if (lines.length === 0) throw new Error("nothing in the catalog to name");
      const providerId = await sendAlertEmail(user.email, lines, watchId, langOfUser(user.locale));
      await d.update(schema.users).set({ quietPhoneEmailAt: now }).where(eq(schema.users.id, userId));
      stats.sent++;
      await logOps("poller", "info", `alert email sent too: no phone confirmed a push in 7 days (${lines.length} line(s), ${new Set(lines.map((l) => l.store.storeNumber)).size} store(s))`, { userId, providerId }).catch(() => undefined);
    } catch (e) {
      stats.failed++;
      await d.update(q).set({ sentAt: null, closedAt: now, note: "send failed" }).where(inArray(q.id, [...got])).catch(() => undefined);
      await recordError("poller", `quiet-phone alert email failed: ${errorMessage(e)}`, { userId });
    }
  }
  return stats;
}
