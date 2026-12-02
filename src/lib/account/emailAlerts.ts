/**
 * "Email alerts" on the dashboard (owner 2026-12-02: members switch the email copy of their alerts on themselves;
 * until then `users.email_with_push` was set by hand, on request). The sending rule is unchanged and lives in
 * stock/notify.ts (`emailToo`): a member with no phone or tablet gets every alert by email anyway, and one with the
 * flag gets the email as well as the push. This file only says which of those the dashboard shows, and saves the flag.
 */
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { logOps } from "@/lib/ops";
import { hasMobileDevice } from "@/lib/push/platform";

/**
 * What the email row of the dashboard says:
 *  - "only": no device has notifications on, so email is how the alerts arrive (not the member's to switch off);
 *  - "computer": only computers have them on, so every alert also goes by email (same rule, same lock);
 *  - "on" / "off": a phone or tablet gets the alerts, and the email copy is the member's choice.
 * `active` are the account's devices that still receive pushes (push_subscriptions without disabled_at).
 */
export type EmailAlertState = "only" | "computer" | "on" | "off";

export function emailAlertState(active: { platform: string }[], emailWithPush: boolean): EmailAlertState {
  if (active.length === 0) return "only";
  if (!hasMobileDevice(active)) return "computer";
  return emailWithPush ? "on" : "off";
}

/**
 * Saves the member's choice. False when the account row does not exist. A change leaves one line in ops_log (how many
 * members use it, and when someone asks why their inbox filled up); saving the same value again leaves none.
 */
export async function setEmailAlerts(userId: string, on: boolean): Promise<boolean> {
  const r = await db().execute(sql`
    update users u set email_with_push = ${on}
      from (select id, email_with_push as was from users where id = ${userId} for update) o
     where u.id = o.id
 returning o.was as was`);
  const row = r.rows[0] as { was: boolean } | undefined;
  if (!row) return false;
  if (row.was !== on) await logOps("web", "info", `email alerts turned ${on ? "on" : "off"} by the member`, { userId }).catch(() => undefined);
  return true;
}
