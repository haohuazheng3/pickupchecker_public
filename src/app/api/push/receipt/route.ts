import { after, NextResponse } from "next/server";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { env } from "@/lib/env";
import { logOps } from "@/lib/ops";
import { companionSeen, readReceipt, receivedAt } from "@/lib/push/receipt";
import { nextPushMode } from "@/lib/push/payload";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Runs after the answer has gone (the function stays alive for it); outside a request, in a test, it just runs. */
function later(task: () => Promise<void>): void {
  try {
    after(task);
  } catch {
    void task().catch(() => undefined);
  }
}

/**
 * A phone saying it received a push (public/sw.js). Body: { r: token, at?: ms, sv?: worker version }; the token was
 * signed when the push was sent (lib/push/receipt.ts). Marks the device's last_delivered_at and the notifications
 * of the events it reports as delivered. Always answers 204.
 *
 * The answer goes out at once (2026-12-03). The poller records a notification after every device's push service has
 * answered, so a quick phone can report before the row exists; this route used to hold the phone for up to 12 s
 * waiting for it, and WebKit stops a push handler after about 10: the wait now happens after the answer.
 * A receipt the phone could not post at the time arrives later with `at`, the moment the push came in: that moment
 * is what gets recorded, and the delay goes to ops_log ("push receipt reported late").
 *
 * A body with `seen` is not a receipt: it is what a declarative push's quiet companion found on the screen
 * (sw.js settleCompanion; its receipt came in a post of its own). It goes to ops_log ("push companion report")
 * and changes nothing else.
 *
 * A receipt also says which worker the phone runs (`sv`): a phone whose worker tidies its companion moves to
 * declarative pushes, one whose worker turns out to be older moves back to classic (lib/push/payload.ts nextPushMode).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { r?: unknown; at?: unknown; sv?: unknown; seen?: unknown } | null;
  const rec = readReceipt(body?.r, env.vapidPrivateKey());
  if (!rec) return new NextResponse(null, { status: 204 });
  const seen = companionSeen(body?.seen);
  if (seen) {
    await logOps("web", "debug", "push companion report", {
      subscriptionId: rec.subscriptionId, ...seen, events: rec.eventIds.length, sv: typeof body?.sv === "string" ? body.sv.slice(0, 24) : null,
    }).catch(() => undefined);
    return new NextResponse(null, { status: 204 });
  }
  const d = db();
  const now = Date.now();
  const got = receivedAt(body?.at, rec.sentAt, now);
  const when = new Date(got.at);
  const dev = await d.update(schema.pushSubscriptions)
    .set({ lastDeliveredAt: sql`greatest(coalesce(${schema.pushSubscriptions.lastDeliveredAt}, ${when}), ${when})` })
    .where(eq(schema.pushSubscriptions.id, rec.subscriptionId))
    .returning({
      userId: schema.pushSubscriptions.userId, platform: schema.pushSubscriptions.platform, standalone: schema.pushSubscriptions.standalone,
      userAgent: schema.pushSubscriptions.userAgent, pushMode: schema.pushSubscriptions.pushMode,
    })
    .then((r) => r[0] ?? null, () => null);
  const moveTo = dev ? nextPushMode(dev, { kind: "receipt", sv: body?.sv }) : null;
  if (dev && moveTo !== null) {
    // Only from the mode it was read in: two receipts at once cannot undo each other.
    const moved = await d.update(schema.pushSubscriptions).set({ pushMode: moveTo })
      .where(and(eq(schema.pushSubscriptions.id, rec.subscriptionId), eq(schema.pushSubscriptions.pushMode, dev.pushMode)))
      .returning({ id: schema.pushSubscriptions.id }).then((r) => r.length, () => 0);
    if (moved) {
      await logOps("web", "info", `push mode ${dev.pushMode} -> ${moveTo}`, {
        subscriptionId: rec.subscriptionId, why: "receipt", sv: typeof body?.sv === "string" ? body.sv.slice(0, 24) : null,
      }).catch(() => undefined);
    }
  }
  if (got.late) {
    await logOps("web", "debug", "push receipt reported late", {
      subscriptionId: rec.subscriptionId, lateSec: Math.round((now - got.at) / 1000), events: rec.eventIds.length,
      sv: typeof body?.sv === "string" ? body.sv.slice(0, 24) : null,
    }).catch(() => undefined);
  }
  if (!dev || rec.eventIds.length === 0) return new NextResponse(null, { status: 204 });
  const mark = () => d.update(schema.notifications).set({ deliveredAt: when })
    .where(and(eq(schema.notifications.userId, dev.userId), inArray(schema.notifications.eventId, rec.eventIds), eq(schema.notifications.channel, "push"), isNull(schema.notifications.deliveredAt)))
    .returning({ id: schema.notifications.id }).then((r) => r.length, () => 0);
  const recorded = () => d.select({ n: sql<number>`count(*)::int` }).from(schema.notifications)
    .where(and(eq(schema.notifications.userId, dev.userId), inArray(schema.notifications.eventId, rec.eventIds), eq(schema.notifications.channel, "push")))
    .then((r) => r[0]?.n ?? 0, () => 0);
  const settled = async () => (await mark()) > 0 || (await recorded()) > 0;
  if (!(await settled())) {
    later(async () => {
      for (const waitMs of [4000, 8000]) {
        await new Promise((r) => setTimeout(r, waitMs));
        if (await settled()) break;
      }
    });
  }
  return new NextResponse(null, { status: 204 });
}
