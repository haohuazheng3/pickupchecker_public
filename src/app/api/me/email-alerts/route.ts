import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { setEmailAlerts } from "@/lib/account/emailAlerts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PRIVATE = { "cache-control": "private, no-store" };

/**
 * The dashboard's "Email alerts" switch: `{ on: boolean }` → the member's alerts also go by email, or stop doing so
 * (users.email_with_push; what is sent when is decided in stock/notify.ts and read fresh on every restock, so the
 * next alert already follows it).
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { on?: unknown } | null;
  if (typeof body?.on !== "boolean") return NextResponse.json({ error: "on must be true or false" }, { status: 400, headers: PRIVATE });
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "sign in first" }, { status: 401, headers: PRIVATE });
  if (!(await setEmailAlerts(userId, body.on))) return NextResponse.json({ error: "no such account" }, { status: 404, headers: PRIVATE });
  return NextResponse.json({ ok: true, on: body.on }, { headers: PRIVATE });
}
