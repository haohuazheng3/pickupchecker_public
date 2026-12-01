/**
 * Referral rewards (owner, 2026-11-21): a member shares /?ref=<code>; an account created from that link is theirs,
 * and half of what that account pays in its first 30 days is paid to them in cash.
 *
 *  • Who: only a NEW account can be referred (the code is read once, when the account is created), never one's own
 *    second mailbox (sameMailbox). Anyone who has had a plan can refer.
 *  • What: 50% of each invoice the referred account actually pays within 30 days of its first payment — the first
 *    month, and an upgrade's charge if it comes in that month. Renewals never count; a $0 invoice (a 100% promotion
 *    code) earns nothing. The owner's example reads "upgrade from $5 to $20 in the first month adds $7.50": that is
 *    the case when the upgrade comes right away; later in the month Stripe charges the days left, and the reward is
 *    half of that charge. Half of what was paid can never be more than what was paid (a late upgrade for cents must
 *    not earn $7.50).
 *  • When: a reward clears HOLD_DAYS (14) after its payment: the refund window (7 days) is over by then. A refund
 *    before payout voids it (charge.refunded, if Stripe sends that event; otherwise the owner voids it in /admin).
 *  • Paying: the member asks once at least MIN_PAYOUT ($10) has cleared, naming PayPal, Venmo or Cash App; the owner
 *    sends the money by hand and marks the request paid in /admin/referrals. Nothing here moves money.
 *
 * Every write is one idempotent statement (unique invoice id, one open request per member): the site runs without
 * transactions (db/schema.ts).
 */
import { randomBytes } from "node:crypto";
import { eq, sql, type SQL } from "drizzle-orm";
import type Stripe from "stripe";
import { db, schema } from "./db";
import { logOps } from "./ops";
import { REFERRAL_COOKIE, REFERRAL_COOKIE_DAYS, cleanRefCodeClient } from "./referralLink";

export const REFERRAL = {
  /** The referrer's share of what the referred account pays. */
  share: 0.5,
  /** Payments count for this long after the referred account's first payment. */
  windowDays: 30,
  /** A reward can be paid out this long after its payment. */
  holdDays: 14,
  /** The least a payout request can ask for, in cents. */
  minPayoutCents: 1000,
  /** A request is paid within this many business days: the upper end of the "3 to 5" the member reads in the box. */
  payoutBusinessDays: 5,
  /** A refunded charge belongs to the reward whose payment was made within this many minutes of it (rewardOfCharge). */
  refundMatchMinutes: 60,
  /** The cookie the link leaves, and how long it lasts (lib/referralLink.ts, shared with the browser). */
  cookie: REFERRAL_COOKIE,
  cookieDays: REFERRAL_COOKIE_DAYS,
} as const;

export const PAYOUT_METHODS = ["paypal", "venmo", "cashapp"] as const;
export type PayoutMethod = (typeof PAYOUT_METHODS)[number];

const DAY = 86_400_000;

/* ------------------------------------------------------------------ pure rules (tests/referral.test.ts) */

/** Eight characters without look-alikes (no 0/o, 1/l/i): easy to read aloud and to type. */
export function newRefCode(): string {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(randomBytes(8), (b) => abc[b % abc.length]).join("");
}
/** A code as it may arrive in a URL or cookie, or null. */
export const cleanRefCode = cleanRefCodeClient;

/** The mailbox behind an address: lower case, "+tag" dropped, Gmail's dots dropped ("j.doe+x@gmail.com" = "jdoe@gmail.com"). */
export function mailbox(email: string): string {
  const [local = "", domain = ""] = email.trim().toLowerCase().split("@");
  const d = domain === "googlemail.com" ? "gmail.com" : domain;
  const l = local.split("+")[0];
  return `${d === "gmail.com" ? l.replace(/\./g, "") : l}@${d}`;
}
export const sameMailbox = (a: string, b: string): boolean => mailbox(a) === mailbox(b);

/** What one paid invoice of a referred account earns its referrer: cents, or why nothing. */
export function rewardFor(i: { amountPaidCents: number; currency: string; reason: string | null | undefined; paidAt: Date; firstPaidAt: Date }): { cents: number } | { skip: string } {
  if (i.reason === "subscription_cycle") return { skip: "renewal" };
  if (i.reason !== "subscription_create" && i.reason !== "subscription_update") return { skip: `billing reason ${i.reason ?? "unknown"}` };
  if (!(i.amountPaidCents > 0)) return { skip: "nothing paid" };
  if (i.currency.toLowerCase() !== "usd") return { skip: `currency ${i.currency}` };
  if (i.paidAt.getTime() - i.firstPaidAt.getTime() > REFERRAL.windowDays * DAY) return { skip: "after the first 30 days" };
  const cents = Math.floor(i.amountPaidCents * REFERRAL.share);
  return cents > 0 ? { cents } : { skip: "nothing paid" };
}

/** A reward after a refund of `refundedCents` on a charge of `chargeCents`: what is left of it (0 = void). */
export function rewardAfterRefund(chargeCents: number, refundedCents: number): number {
  return Math.max(0, Math.floor(Math.max(0, chargeCents - refundedCents) * REFERRAL.share));
}

/**
 * The reward a refunded charge belongs to, among one account's rewards, or null. A charge does not name its invoice,
 * so it is found by what the two share: the amount, the currency and the moment (a charge and its invoice's "paid"
 * are seconds apart). The amount alone is not enough: the second month's renewal costs what the first month did, and
 * its refund would take the first month's reward (found 2026-11-24, before any reward existed). Voided rewards are
 * searched too, so the same refund arriving again finds the same row and not the next one of that amount.
 */
export function rewardOfCharge<T extends { amountPaidCents: number; currency: string; paidAt: Date }>(rewards: T[], charge: { amount: number; currency: string; created: number }): T | null {
  const at = charge.created * 1000;
  const gap = (r: T) => Math.abs(r.paidAt.getTime() - at);
  let best: T | null = null;
  for (const r of rewards) {
    if (r.amountPaidCents !== charge.amount || r.currency.toLowerCase() !== charge.currency.toLowerCase()) continue;
    if (gap(r) > REFERRAL.refundMatchMinutes * 60_000) continue;
    if (!best || gap(r) < gap(best)) best = r;
  }
  return best;
}

/** A payout handle as the member typed it → the stored form, or null when it cannot be one. */
export function cleanHandle(method: PayoutMethod, raw: string): string | null {
  const s = raw.trim();
  if (method === "paypal") return /^[^\s@]{1,64}@[^\s@]{1,80}\.[a-z]{2,}$/i.test(s) && s.length <= 120 ? s.toLowerCase() : null;
  if (method === "venmo") { const m = s.replace(/^@/, ""); return /^[A-Za-z0-9_-]{5,30}$/.test(m) ? `@${m}` : null; }
  const m = s.replace(/^\$/, "");
  return /^[A-Za-z][A-Za-z0-9_]{0,19}$/.test(m) ? `$${m}` : null;
}

export type RewardState = "pending" | "available" | "requested" | "paid" | "void";
export interface RewardRow { rewardCents: number; status: string; availableAt: Date; paidAt: Date; payoutId: number | null }
/** Where a reward stands for its referrer. */
export function rewardState(r: Pick<RewardRow, "status" | "availableAt" | "payoutId">, now: Date): RewardState {
  if (r.status === "void") return "void";
  if (r.status === "paid") return "paid";
  if (r.payoutId != null) return "requested";
  return r.availableAt.getTime() <= now.getTime() ? "available" : "pending";
}
export interface ReferralTotals { pendingCents: number; availableCents: number; requestedCents: number; paidCents: number }
export function totalsOf(rows: RewardRow[], now: Date): ReferralTotals {
  const t: ReferralTotals = { pendingCents: 0, availableCents: 0, requestedCents: 0, paidCents: 0 };
  for (const r of rows) {
    const s = rewardState(r, now);
    if (s === "pending") t.pendingCents += r.rewardCents;
    else if (s === "available") t.availableCents += r.rewardCents;
    else if (s === "requested") t.requestedCents += r.rewardCents;
    else if (s === "paid") t.paidCents += r.rewardCents;
  }
  return t;
}
/**
 * The day a payout request is to be paid by: REFERRAL.payoutBusinessDays weekdays after it was made. Counted in UTC
 * and without public holidays: it is the owner's reminder in /admin, not a promise worded to the hour.
 */
export function payBy(requestedAt: Date, days: number = REFERRAL.payoutBusinessDays): Date {
  const d = new Date(requestedAt.getTime());
  for (let left = days; left > 0; ) {
    d.setUTCDate(d.getUTCDate() + 1);
    const weekday = d.getUTCDay();
    if (weekday !== 0 && weekday !== 6) left--;
  }
  return d;
}

/** "$2.50": rewards are always US dollars. */
export const usd = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

/* ------------------------------------------------------------------ the link and who it brought */

/** The member's code, made on first use. */
export async function ensureRefCode(userId: string): Promise<string> {
  const [u] = await db().select({ code: schema.users.refCode }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (u?.code) return u.code;
  for (let i = 0; i < 5; i++) {
    const code = newRefCode();
    try {
      const r = await db().execute(sql`update users set ref_code = ${code} where id = ${userId} and ref_code is null returning ref_code`);
      if (r.rows.length) return code;
      const [again] = await db().select({ code: schema.users.refCode }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
      if (again?.code) return again.code;
    } catch { /* the code is taken (unique index): try another */ }
  }
  throw new Error("could not make a referral code");
}

/**
 * Credit a new account to the member whose link it came from. Only an account made within the last day that has
 * never had a plan and is nobody's yet; never one's own code or second mailbox. Returns whether it was credited.
 */
export async function attributeNewAccount(userId: string, email: string, rawCode: string | null | undefined): Promise<boolean> {
  const code = cleanRefCode(rawCode);
  if (!code) return false;
  const [ref] = await db().select({ id: schema.users.id, email: schema.users.email }).from(schema.users).where(eq(schema.users.refCode, code)).limit(1);
  if (!ref || ref.id === userId || sameMailbox(ref.email, email)) return false;
  const r = await db().execute(sql`
    update users set referred_by = ${ref.id}, referred_at = now()
     where id = ${userId} and referred_by is null and created_at > now() - interval '1 day'
       and not exists (select 1 from subscriptions s where s.user_id = users.id)
    returning id`);
  if (r.rows.length) await logOps("web", "info", "referral: new account credited", { referred: userId, referrer: ref.id });
  return r.rows.length > 0;
}

/* ------------------------------------------------------------------ Stripe → the ledger */

/** invoice.paid: half of a referred account's payment in its first 30 days goes to the ledger. Idempotent by invoice. */
export async function accrueFromInvoice(inv: Stripe.Invoice, eventCreated: number): Promise<"reward" | "none"> {
  const userId = inv.parent?.subscription_details?.metadata?.userId;
  if (!userId || !inv.id) return "none";
  const [u] = await db().select({ referredBy: schema.users.referredBy }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  if (!u?.referredBy || u.referredBy === userId) return "none";
  const paidAt = new Date((inv.status_transitions?.paid_at ?? eventCreated) * 1000);
  // The account's first payment: its earliest plan or earliest reward, whichever came first (this invoice if neither).
  const f = await db().execute(sql`
    select least((select min(created_at) from subscriptions where user_id = ${userId}), (select min(paid_at) from referral_rewards where referred_id = ${userId})) as first`);
  const firstRaw = (f.rows[0] as { first: Date | string | null } | undefined)?.first;
  const first = firstRaw ? new Date(firstRaw) : paidAt;
  const res = rewardFor({ amountPaidCents: inv.amount_paid ?? 0, currency: inv.currency ?? "usd", reason: inv.billing_reason, paidAt, firstPaidAt: first.getTime() < paidAt.getTime() ? first : paidAt });
  if ("skip" in res) {
    // A payment in another currency would need a rate we do not have: say so instead of guessing.
    if (res.skip.startsWith("currency")) await logOps("web", "warn", `referral: invoice ${inv.id} not rewarded (${res.skip}); enter it by hand if it should count`, { referred: userId, referrer: u.referredBy, amountPaid: inv.amount_paid });
    return "none";
  }
  const available = new Date(paidAt.getTime() + REFERRAL.holdDays * DAY);
  const ins = await db().execute(sql`
    insert into referral_rewards (referrer_id, referred_id, invoice_id, amount_paid_cents, reward_cents, currency, reason, paid_at, available_at)
    values (${u.referredBy}, ${userId}, ${inv.id}, ${inv.amount_paid}, ${res.cents}, ${(inv.currency ?? "usd").toLowerCase()}, ${inv.billing_reason ?? "unknown"}, ${paidAt}, ${available})
    on conflict (invoice_id) do nothing returning id`);
  if (ins.rows.length) await logOps("web", "info", "referral: reward earned", { referrer: u.referredBy, referred: userId, invoice: inv.id, rewardCents: res.cents });
  return ins.rows.length ? "reward" : "none";
}

/** A request's amount is whatever its rewards add up to: recomputed after one of them changes. */
async function recomputePayout(payoutId: number): Promise<void> {
  await db().execute(sql`
    update referral_payouts p set amount_cents = coalesce((select sum(reward_cents) from referral_rewards r where r.payout_id = p.id and r.status <> 'void'), 0)
     where p.id = ${payoutId} and p.status = 'requested'`);
}

/**
 * charge.refunded: the reward of a refunded payment is void (a part refund leaves half of what was kept). Returns
 * false when the charge is not one of this site's customers (the Stripe account is shared with other products).
 * A reward already paid out is flagged for the owner instead of changed. Only the reward earned on that very payment
 * is touched (rewardOfCharge): a refund of a renewal, which earned nothing, changes nothing.
 */
export async function applyRefund(charge: Pick<Stripe.Charge, "id" | "amount" | "amount_refunded" | "refunded" | "currency" | "customer" | "created">): Promise<boolean> {
  const customer = typeof charge.customer === "string" ? charge.customer : charge.customer?.id;
  if (!customer) return false;
  const [u] = await db().select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.stripeCustomerId, customer)).limit(1);
  if (!u) return false;
  const found = await db().execute(sql`
    select id, status, payout_id, amount_paid_cents, currency, paid_at from referral_rewards where referred_id = ${u.id}`);
  const rewards = (found.rows as { id: number | string; status: string; payout_id: number | string | null; amount_paid_cents: number | string; currency: string; paid_at: Date | string }[])
    .map((r) => ({ id: r.id, status: r.status, payout_id: r.payout_id, amountPaidCents: Number(r.amount_paid_cents), currency: r.currency, paidAt: new Date(r.paid_at) }));
  const row = rewardOfCharge(rewards, charge);
  if (!row) {
    // A renewal's refund, or a payment that earned nothing: the account's rewards stay as they are. Said in the log
    // so the owner can check the one case this cannot see (a payment that cleared long after its charge was made).
    if (rewards.some((r) => r.status === "earned")) await logOps("web", "info", "referral: a refund matched no reward of this account (a renewal, or a payment that earned nothing)", { referred: u.id, charge: charge.id, amountCents: charge.amount, chargedAt: new Date(charge.created * 1000).toISOString() });
    return true;
  }
  // Already voided (this refund again, or the owner's own void): nothing left to take back.
  if (row.status === "void") return true;
  const left = charge.refunded ? 0 : rewardAfterRefund(charge.amount, charge.amount_refunded);
  if (row.status === "paid") {
    await db().execute(sql`update referral_rewards set flag = 'refunded after payout' where id = ${row.id}`);
  } else if (left === 0) {
    await db().execute(sql`update referral_rewards set status = 'void', void_reason = 'refunded' where id = ${row.id} and status = 'earned'`);
  } else {
    await db().execute(sql`update referral_rewards set reward_cents = ${left}, flag = 'part refund' where id = ${row.id} and status = 'earned'`);
  }
  if (row.payout_id != null) await recomputePayout(Number(row.payout_id));
  await logOps("web", "info", "referral: refund applied to a reward", { referred: u.id, charge: charge.id, rewardLeftCents: left, was: row.status });
  return true;
}

/** customer.subscription.deleted: unpaid rewards from this account get a note, so the owner looks before paying. */
export async function flagPlanEnded(userId: string, at: Date): Promise<void> {
  await db().execute(sql`
    update referral_rewards set flag = ${`plan ended ${at.toISOString().slice(0, 10)}`}
     where referred_id = ${userId} and status = 'earned' and flag is null`);
}

/* ------------------------------------------------------------------ the member's view */

export interface ReferralSummary {
  code: string;
  /** Accounts created from the link, and how many of them have paid. */
  signups: number;
  paying: number;
  totals: ReferralTotals;
  /** The open payout request, if any. */
  request: { amountCents: number; method: PayoutMethod; handle: string; requestedAt: string } | null;
  /** The newest rewards (dates as ISO strings: this goes to the browser). */
  rewards: { cents: number; state: RewardState; paidAt: string; availableAt: string }[];
}

export async function referralSummary(userId: string, now = new Date()): Promise<ReferralSummary> {
  const code = await ensureRefCode(userId);
  const [counts, rows, open] = await Promise.all([
    db().execute(sql`select count(*)::int as signups from users where referred_by = ${userId}`),
    db().select({ rewardCents: schema.referralRewards.rewardCents, status: schema.referralRewards.status, availableAt: schema.referralRewards.availableAt, paidAt: schema.referralRewards.paidAt, payoutId: schema.referralRewards.payoutId, referredId: schema.referralRewards.referredId })
      .from(schema.referralRewards).where(eq(schema.referralRewards.referrerId, userId)),
    db().execute(sql`select amount_cents, method, handle, requested_at from referral_payouts where user_id = ${userId} and status = 'requested' limit 1`),
  ]);
  const o = open.rows[0] as { amount_cents: number; method: PayoutMethod; handle: string; requested_at: Date | string } | undefined;
  const live = rows.filter((r) => r.status !== "void");
  return {
    code,
    signups: Number((counts.rows[0] as { signups: number } | undefined)?.signups ?? 0),
    paying: new Set(live.map((r) => r.referredId)).size,
    totals: totalsOf(rows, now),
    request: o ? { amountCents: Number(o.amount_cents), method: o.method, handle: o.handle, requestedAt: new Date(o.requested_at).toISOString() } : null,
    rewards: [...rows].sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime()).slice(0, 20)
      .map((r) => ({ cents: r.rewardCents, state: rewardState(r, now), paidAt: r.paidAt.toISOString(), availableAt: r.availableAt.toISOString() })),
  };
}

/** Whether the account has ever had a plan: only then is the referral box shown (and a payout accepted). */
export async function canRefer(userId: string): Promise<boolean> {
  const r = await db().execute(sql`select 1 from subscriptions where user_id = ${userId} limit 1`);
  return r.rows.length > 0;
}

export type PayoutResult = { ok: true; amountCents: number } | { ok: false; error: "handle" | "minimum" | "open" };

/** Ask for everything that has cleared. One open request per member; below the minimum nothing is created. */
export async function requestPayout(userId: string, method: PayoutMethod, rawHandle: string): Promise<PayoutResult> {
  const handle = cleanHandle(method, rawHandle);
  if (!handle) return { ok: false, error: "handle" };
  let id: number;
  try {
    const ins = await db().execute(sql`
      insert into referral_payouts (user_id, amount_cents, method, handle)
      select ${userId}, sum(reward_cents)::int, ${method}, ${handle} from referral_rewards
       where referrer_id = ${userId} and status = 'earned' and payout_id is null and available_at <= now()
      having coalesce(sum(reward_cents), 0) >= ${REFERRAL.minPayoutCents}
      returning id`);
    if (!ins.rows.length) return { ok: false, error: "minimum" };
    id = Number((ins.rows[0] as { id: number | string }).id);
  } catch (e) {
    if ((e as { code?: string; cause?: { code?: string } }).code === "23505" || (e as { cause?: { code?: string } }).cause?.code === "23505") return { ok: false, error: "open" };
    throw e;
  }
  await db().execute(sql`update referral_rewards set payout_id = ${id} where referrer_id = ${userId} and status = 'earned' and payout_id is null and available_at <= now()`);
  await recomputePayout(id);
  const r = await db().execute(sql`select amount_cents from referral_payouts where id = ${id}`);
  const amountCents = Number((r.rows[0] as { amount_cents: number } | undefined)?.amount_cents ?? 0);
  await logOps("web", "info", "referral: payout requested", { user: userId, payout: id, amountCents, method });
  return { ok: true, amountCents };
}

/* ------------------------------------------------------------------ the owner's view (/admin/referrals) */

export interface AdminPayout { id: number; userId: string; email: string | null; amountCents: number; method: string; handle: string; status: string; requestedAt: Date; settledAt: Date | null; note: string | null; rewards: number; flags: string | null }
async function payoutRows(tail: SQL, limit: number): Promise<AdminPayout[]> {
  const r = await db().execute(sql`
    select p.id, p.user_id, u.email, p.amount_cents, p.method, p.handle, p.status, p.requested_at, p.settled_at, p.note,
           (select count(*)::int from referral_rewards r where r.payout_id = p.id and r.status <> 'void') as rewards,
           (select string_agg(distinct r.flag, '; ') from referral_rewards r where r.payout_id = p.id and r.flag is not null) as flags
      from referral_payouts p left join users u on u.id = p.user_id
     ${tail} limit ${limit}`);
  return (r.rows as Record<string, unknown>[]).map((x) => ({
    id: Number(x.id), userId: String(x.user_id), email: (x.email as string | null) ?? null, amountCents: Number(x.amount_cents), method: String(x.method), handle: String(x.handle), status: String(x.status),
    requestedAt: new Date(x.requested_at as string), settledAt: x.settled_at ? new Date(x.settled_at as string) : null, note: (x.note as string | null) ?? null, rewards: Number(x.rewards), flags: (x.flags as string | null) ?? null,
  }));
}

/** Every request, the open ones first: /admin/referrals. */
export const adminPayouts = (limit = 100): Promise<AdminPayout[]> => payoutRows(sql`order by (p.status = 'requested') desc, p.requested_at desc`, limit);
/** The requests still waiting for the owner, the oldest (the next one due) first: the box at the top of /admin. */
export const openPayouts = (limit = 50): Promise<AdminPayout[]> => payoutRows(sql`where p.status = 'requested' order by p.requested_at asc`, limit);
/** How many requests wait for the owner: the number on the admin's "Referrals" tab. */
export async function openPayoutCount(): Promise<number> {
  const r = await db().execute(sql`select count(*)::int as n from referral_payouts where status = 'requested'`);
  return Number((r.rows[0] as { n: number | string } | undefined)?.n ?? 0);
}

export interface AdminReward { state: RewardState; id: number; referrerEmail: string | null; referredEmail: string | null; referredJoined: Date | null; referredPlan: string | null; referredStatus: string | null; amountPaidCents: number; rewardCents: number; reason: string; paidAt: Date; availableAt: Date; status: string; voidReason: string | null; flag: string | null; payoutId: number | null }
export async function adminRewards(limit = 200, now = new Date()): Promise<AdminReward[]> {
  const r = await db().execute(sql`
    select r.id, a.email as referrer_email, b.email as referred_email, b.created_at as referred_joined,
           (select s.plan from subscriptions s where s.user_id = r.referred_id order by s.updated_at desc limit 1) as referred_plan,
           (select case when s.cancel_at_period_end then s.status || ', ends at period end' else s.status end from subscriptions s where s.user_id = r.referred_id order by s.updated_at desc limit 1) as referred_status,
           r.amount_paid_cents, r.reward_cents, r.reason, r.paid_at, r.available_at, r.status, r.void_reason, r.flag, r.payout_id
      from referral_rewards r left join users a on a.id = r.referrer_id left join users b on b.id = r.referred_id
     order by r.paid_at desc limit ${limit}`);
  return (r.rows as Record<string, unknown>[]).map((x) => ({
    id: Number(x.id), referrerEmail: (x.referrer_email as string | null) ?? null, referredEmail: (x.referred_email as string | null) ?? null, referredJoined: x.referred_joined ? new Date(x.referred_joined as string) : null,
    referredPlan: (x.referred_plan as string | null) ?? null, referredStatus: (x.referred_status as string | null) ?? null, amountPaidCents: Number(x.amount_paid_cents), rewardCents: Number(x.reward_cents), reason: String(x.reason),
    paidAt: new Date(x.paid_at as string), availableAt: new Date(x.available_at as string), status: String(x.status), voidReason: (x.void_reason as string | null) ?? null, flag: (x.flag as string | null) ?? null,
    payoutId: x.payout_id == null ? null : Number(x.payout_id),
  })).map((r) => ({ ...r, state: rewardState(r, now) }));
}

export async function adminReferralTotals(): Promise<{ referred: number; earnedCents: number; owedCents: number; requestedCents: number; paidCents: number }> {
  const r = await db().execute(sql`
    select (select count(*)::int from users where referred_by is not null) as referred,
           coalesce(sum(reward_cents) filter (where status <> 'void'), 0)::int as earned,
           coalesce(sum(reward_cents) filter (where status = 'earned'), 0)::int as owed,
           coalesce(sum(reward_cents) filter (where status = 'earned' and payout_id is not null), 0)::int as requested,
           coalesce(sum(reward_cents) filter (where status = 'paid'), 0)::int as paid
      from referral_rewards`);
  const x = (r.rows[0] ?? {}) as Record<string, unknown>;
  return { referred: Number(x.referred ?? 0), earnedCents: Number(x.earned ?? 0), owedCents: Number(x.owed ?? 0), requestedCents: Number(x.requested ?? 0), paidCents: Number(x.paid ?? 0) };
}

/** The owner sent the money (paid) or will not (rejected: the rewards go back to "ready", unless voided one by one). */
export async function settlePayout(id: number, outcome: "paid" | "rejected", note: string | null): Promise<boolean> {
  const r = await db().execute(sql`update referral_payouts set status = ${outcome}, settled_at = now(), note = ${note} where id = ${id} and status = 'requested' returning id`);
  if (!r.rows.length) return false;
  if (outcome === "paid") await db().execute(sql`update referral_rewards set status = 'paid' where payout_id = ${id} and status = 'earned'`);
  else await db().execute(sql`update referral_rewards set payout_id = null where payout_id = ${id} and status = 'earned'`);
  await logOps("web", "info", `referral: payout ${id} ${outcome} by the owner`, { payout: id, note });
  return true;
}

/** The owner cancels one reward (a self-referral, a refund Stripe did not report). A reward already paid stays. */
export async function voidReward(id: number, reason: string): Promise<boolean> {
  const r = await db().execute(sql`update referral_rewards set status = 'void', void_reason = ${reason.slice(0, 200)} where id = ${id} and status = 'earned' returning payout_id`);
  if (!r.rows.length) return false;
  const p = (r.rows[0] as { payout_id: number | string | null }).payout_id;
  if (p != null) await recomputePayout(Number(p));
  await logOps("web", "info", `referral: reward ${id} voided by the owner`, { reward: id, reason });
  return true;
}
