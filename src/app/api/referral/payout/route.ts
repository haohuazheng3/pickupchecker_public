import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureUser } from "@/lib/auth";
import { PAYOUT_METHODS, canRefer, requestPayout, usd } from "@/lib/referral";
import { notifyOwner } from "@/lib/mail/owner";
import { env } from "@/lib/env";
import { recordError, errorMessage } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ method: z.enum(PAYOUT_METHODS), handle: z.string().min(1).max(120) });

/**
 * The referral box's "Request $X": a payout request for every reward that has cleared (lib/referral.ts). Nothing is
 * paid here: the owner gets an email, sends the money by hand and marks the request paid in /admin/referrals.
 * Errors come back as a word the box has a sentence for: handle | minimum | open.
 */
export async function POST(req: Request) {
  const u = await ensureUser();
  if (!u) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "handle" }, { status: 400 });
  try {
    if (!(await canRefer(u.id))) return NextResponse.json({ error: "minimum" }, { status: 400 });
    const r = await requestPayout(u.id, parsed.data.method, parsed.data.handle);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
    // The owner pays by hand: tell them at once (a lost email is not a lost request, it is in /admin/referrals).
    await notifyOwner(
      `Referral payout requested: ${usd(r.amountCents)} to ${parsed.data.method}`,
      [`${u.email} asks for ${usd(r.amountCents)} of cleared referral rewards.`, `Send to: ${parsed.data.method} ${parsed.data.handle.trim()}`, "", `Look at the rewards behind it (flags, refunds, whose accounts) and mark it paid or reject it:`, `${env.siteUrl()}/admin/referrals`].join("\n"),
      u.email,
    ).catch(() => undefined);
    return NextResponse.json({ ok: true, amountCents: r.amountCents });
  } catch (e) {
    await recordError("web", `referral payout request: ${errorMessage(e)}`, { userId: u.id });
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
