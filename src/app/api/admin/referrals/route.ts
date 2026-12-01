import { NextResponse } from "next/server";
import { sessionUser, isAdminEmail, hasAdminSession } from "@/lib/auth";
import { settlePayout, voidReward } from "@/lib/referral";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * /admin/referrals' buttons (plain forms): mark a payout request paid (after sending the money by hand) or reject
 * it, or void one reward. Owner only.
 */
export async function POST(req: Request) {
  if (!(await hasAdminSession())) {
    const u = await sessionUser();
    if (!u || !isAdminEmail(u.email)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const f = await req.formData();
  const id = Number(f.get("id"));
  const action = String(f.get("action") ?? "");
  const note = String(f.get("note") ?? "").trim().slice(0, 300) || null;
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "bad id" }, { status: 400 });
  if (action === "paid" || action === "rejected") await settlePayout(id, action, note);
  else if (action === "void") await voidReward(id, note ?? "voided by the owner");
  else return NextResponse.json({ error: "bad action" }, { status: 400 });
  return NextResponse.redirect(new URL("/admin/referrals", req.url), { status: 303 });
}
