import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { sessionUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { userPlan } from "@/lib/billing";
import { deleteAccount } from "@/lib/account/delete";
import { PLANS, isPaidPlan } from "@/lib/plans";
import { rateLimit } from "@/lib/rate-limit";
import { recordError, errorMessage } from "@/lib/errors";
import { logOps } from "@/lib/ops";
import { langOfUser } from "@/lib/i18n/notify";
import { sendDeletedConfirmation } from "@/lib/mail/deleted";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ confirm: z.literal(true) });

/**
 * The dashboard's "Delete account" (owner 2026-12-01). Only with `confirm: true`, which the second step of the
 * button sends. A running plan is ended at Stripe first; if that fails nothing is deleted (lib/account/delete.ts).
 * The member gets one last email saying it is done; a failed email never undoes the deletion. What is logged
 * afterwards names no account: the log lines that did are deleted with it.
 */
export async function POST(req: Request) {
  const u = await sessionUser();
  if (!u) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (!(await rateLimit(`account-delete:${u.id}`, 5, 60 * 60 * 1000))) return NextResponse.json({ error: "too many requests" }, { status: 429 });
  try {
    const [[row], current] = await Promise.all([
      db().select({ locale: schema.users.locale }).from(schema.users).where(eq(schema.users.id, u.id)).limit(1),
      userPlan(u.id),
    ]);
    const r = await deleteAccount(u.id);
    const plan = r.ended.length > 0 && isPaidPlan(current.plan.key) ? PLANS[current.plan.key].name : null;
    await logOps("web", "info", "account deleted by its member", { planEnded: plan, alerts: r.rows.alerts, devices: r.rows.devices, notifications: r.rows.notifications });
    // The data is gone but the sign-in account is not: the owner finishes it by hand (the id is needed for that).
    if (r.signInError) await recordError("web", `account deleted, but its sign-in account at Clerk was not: ${r.signInError}`, { userId: u.id });
    if (u.email) {
      try { await sendDeletedConfirmation(u.email, langOfUser(row?.locale), plan); }
      catch (e) { await recordError("web", `account deletion confirmation email failed: ${errorMessage(e)}`); }
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    await recordError("web", `account deletion failed: ${errorMessage(e)}`, { userId: u.id });
    return NextResponse.json({ error: "Your account wasn't deleted. Try again in a minute." }, { status: 502 });
  }
}
