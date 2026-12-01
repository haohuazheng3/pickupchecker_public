/**
 * "Delete account" on the dashboard (owner 2026-12-01: every member can delete their own account; until then it
 * took an email to us and a deletion made by hand). The order matters, so that nothing half-done keeps charging a card:
 *  1. every subscription still running is ended at Stripe at once (no refund, no credit). If that fails, nothing
 *     is deleted and the member is told to try again;
 *  2. the account's rows go in one statement (all or nothing): alerts, devices, alert history and its reminders,
 *     the quiet-phone queue, subscriptions, a payout request not yet paid, and the account itself. Rewards it had
 *     earned and not been paid are void, and the accounts it referred lose the link to it. Payouts already paid
 *     and other members' rewards stay: they are payment records;
 *  3. the sign-in account at Clerk is deleted, and the rows are swept once more (another device of the member may
 *     have opened the site between 2 and 3, which writes the `users` row again).
 * Stripe keeps the customer and its invoices (tax law; the privacy page says so).
 */
import { sql } from "drizzle-orm";
import { clerkClient } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { stripe } from "@/lib/stripe";
import { BillingPermissionError, isPermissionError } from "@/lib/billing";
import { errorMessage } from "@/lib/errors";

/** Pure: a subscription in this status can still charge the card or run a plan, so it is ended before the account goes. */
export function stillRunning(status: string | null | undefined): boolean {
  return Boolean(status) && status !== "canceled" && status !== "incomplete_expired";
}

/** Ends every running subscription of the account now; returns the ids it ended. Throws when one could not be ended. */
async function endSubscriptions(userId: string): Promise<string[]> {
  const found = await db().execute(sql`
    select s.id, s.status, u.stripe_customer_id as customer
      from users u left join subscriptions s on s.user_id = u.id where u.id = ${userId}`);
  const rows = found.rows as { id: string | null; status: string | null; customer: string | null }[];
  const ids = new Set(rows.filter((r) => r.id && stillRunning(r.status)).map((r) => r.id as string));
  // Stripe's own list too: a subscription our table missed must not outlive the account. Only ones made for this
  // account (the Stripe account is shared with other products). A key that may not list changes nothing here.
  const customer = rows[0]?.customer;
  if (customer) {
    try {
      const list = await stripe().subscriptions.list({ customer, status: "all", limit: 100 });
      for (const s of list.data) if (s.metadata?.userId === userId && stillRunning(s.status)) ids.add(s.id);
    } catch { /* the table is the record */ }
  }
  const ended: string[] = [];
  for (const id of ids) {
    try {
      await stripe().subscriptions.cancel(id);
      ended.push(id);
    } catch (e) {
      // Ended in the meantime (the member's own cancellation ran out, or a second tap): nothing left to end.
      if ((e as { code?: string }).code === "resource_missing") continue;
      if (isPermissionError(e)) throw new BillingPermissionError("Subscriptions write");
      throw e;
    }
  }
  return ended;
}

export interface PurgedRows { accounts: number; alerts: number; devices: number; notifications: number }

/**
 * Removes everything the database holds for the account, in one statement. Reminders go through their alert
 * (indexed; the table has no index on user_id). Safe to run again: a second run finds nothing.
 */
export async function purgeAccountRows(userId: string): Promise<PurgedRows> {
  const r = await db().execute(sql`
    with rem as (delete from stock_reminders where notification_id in (select id from notifications where user_id = ${userId}) returning 1),
         note as (delete from notifications where user_id = ${userId} returning 1),
         quiet as (delete from quiet_phone_mail where user_id = ${userId} returning 1),
         dev as (delete from push_subscriptions where user_id = ${userId} returning 1),
         rule as (delete from watches where user_id = ${userId} returning 1),
         sub as (delete from subscriptions where user_id = ${userId} returning 1),
         pay as (delete from referral_payouts where user_id = ${userId} and status <> 'paid' returning 1),
         rew as (update referral_rewards set status = 'void', void_reason = 'account deleted', payout_id = null
                  where referrer_id = ${userId} and status = 'earned' returning 1),
         kids as (update users set referred_by = null, referred_at = null where referred_by = ${userId} and id <> ${userId} returning 1),
         me as (delete from users where id = ${userId} returning 1)
    select (select count(*)::int from me) as accounts, (select count(*)::int from rule) as alerts,
           (select count(*)::int from dev) as devices, (select count(*)::int from note) as notifications`);
  const row = (r.rows[0] ?? {}) as Partial<Record<keyof PurgedRows, number | string>>;
  return { accounts: Number(row.accounts ?? 0), alerts: Number(row.alerts ?? 0), devices: Number(row.devices ?? 0), notifications: Number(row.notifications ?? 0) };
}

async function deleteSignIn(userId: string): Promise<void> {
  const clerk = await clerkClient();
  try {
    await clerk.users.deleteUser(userId);
  } catch (e) {
    if ((e as { status?: number }).status === 404) return; // gone already
    throw e;
  }
}

export interface DeletedAccount {
  /** Stripe subscriptions ended by this deletion. */
  ended: string[];
  rows: PurgedRows;
  /** Set when the data is gone but Clerk still has the sign-in account (the caller records it for the owner). */
  signInError: string | null;
}

export async function deleteAccount(userId: string): Promise<DeletedAccount> {
  const ended = await endSubscriptions(userId);
  const rows = await purgeAccountRows(userId);
  // The log lines that name the account ("subscription set to cancel", a payout request). Not worth failing over.
  await db().execute(sql`delete from ops_log where data->>'userId' = ${userId} or data->>'user' = ${userId}`).catch(() => undefined);
  let signInError: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try { await deleteSignIn(userId); signInError = null; break; } catch (e) { signInError = errorMessage(e); }
  }
  if (!signInError) await purgeAccountRows(userId).catch(() => undefined);
  return { ended, rows, signInError };
}
