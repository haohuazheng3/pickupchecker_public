/**
 * The confirmation email after a member cancels on the dashboard (owner 2026-11-22). Members who had cancelled, or
 * could have, still wrote in asking for it "in writing" (FlowGlance replay of 14 cancel emails, 11-01 → 11-19), and
 * nothing went out before: the dashboard said so on screen only. In the member's language, from alerts@, replies to
 * contact@.
 */
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { langOfUser, notifyText } from "@/lib/i18n/notify";
import { LANG_TAG } from "@/lib/i18n/format";
import type { Lang } from "@/lib/i18n/locales";
import { sendPlainEmail } from "./resend";

export const SUPPORT_REPLY_TO = "contact@pickupchecker.com";

/** "December 9, 2026" (UTC, as Stripe's period end) in the reader's language. */
export function longDate(lang: Lang, iso: string): string {
  return new Intl.DateTimeFormat(LANG_TAG[lang], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

/** Subject and plain text; without an end date the "until" and "resume before then" lines are left out. */
export function cancelledEmail(lang: Lang, planName: string, endsAt: string | null, accountUrl: string): { subject: string; text: string } {
  const T = notifyText(lang).cancelled;
  const until = endsAt ? [T.until(longDate(lang, endsAt)), "", T.resume(accountUrl), ""] : [];
  return { subject: T.subject(planName), text: [T.intro(planName), "", ...until, T.confirm, "", "— PickupChecker"].join("\n") };
}

/** Sends it; returns the provider id. Throws on failure (the caller records it and the cancellation stands). */
export async function sendCancelConfirmation(userId: string, email: string, planName: string, endsAt: string | null): Promise<string> {
  const [row] = await db().select({ locale: schema.users.locale }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  const { subject, text } = cancelledEmail(langOfUser(row?.locale), planName, endsAt, `${env.siteUrl()}/account`);
  return sendPlainEmail(email, subject, text, SUPPORT_REPLY_TO);
}
