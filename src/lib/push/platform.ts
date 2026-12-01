/**
 * Pure platform detection shared by the client (install guide, push setup) and the server
 * (subscription rows, tests). No DOM access here: callers pass what they know.
 */
export type Platform = "ios" | "android" | "desktop" | "unknown";
export type Browser = "safari" | "chrome" | "edge" | "firefox" | "samsung" | "other";

export function platformFromUA(ua: string, opts: { maxTouchPoints?: number } = {}): Platform {
  const u = ua ?? "";
  if (/iPhone|iPad|iPod/i.test(u)) return "ios";
  // iPadOS 13+ pretends to be a Mac; the touch points give it away.
  if (/Macintosh/i.test(u) && (opts.maxTouchPoints ?? 0) > 1) return "ios";
  if (/Android/i.test(u)) return "android";
  if (!u) return "unknown";
  return "desktop";
}

export function browserFromUA(ua: string): Browser {
  const u = ua ?? "";
  if (/Edg\//i.test(u)) return "edge";
  if (/SamsungBrowser/i.test(u)) return "samsung";
  if (/Firefox|FxiOS/i.test(u)) return "firefox";
  if (/CriOS|Chrome\//i.test(u)) return "chrome";
  if (/Safari\//i.test(u) && /Version\//i.test(u)) return "safari";
  if (/Safari\//i.test(u) && /iPhone|iPad|iPod/i.test(u)) return "safari";
  return "other";
}

/** Facebook, Instagram, TikTok, WeChat … web views cannot install or receive push. */
export function isInAppBrowser(ua: string): boolean {
  return /FBAN|FBAV|Instagram|TikTok|musical_ly|MicroMessenger|Line\/|Snapchat|Twitter|GSA\//i.test(ua ?? "");
}

/**
 * A phone or tablet (iOS, Android) shows a push even while locked; a computer only while it is awake, so a member
 * whose only devices are computers also gets every alert by email (owner, 2026-11-18, after a Mac member read the
 * quiet inbox as a broken account). `unknown` counts as a computer: an extra email beats a missed restock.
 */
export function hasMobileDevice(devices: { platform: string }[]): boolean {
  return devices.some((d) => d.platform === "ios" || d.platform === "android");
}

/* ------------------------------------------------------------------ phones that stopped confirming */

/** A phone that confirmed no push for this long, while pushes kept going out to it, no longer counts as reaching the member: their alerts are then also merged into an email (stock/quietPhoneMail.ts). */
export const PHONE_QUIET_AFTER_MS = 7 * 24 * 3600 * 1000;
/** The receipt is stamped by the web server, the send by a poller host: their clocks may differ by seconds. */
const RECEIPT_SLACK_MS = 2 * 60 * 1000;

/** What a device row says about deliveries (push_subscriptions: created_at, last_sent_at, last_delivered_at). */
export interface PhoneSigns { platform: string; createdAt: Date; lastSentAt: Date | null; lastDeliveredAt: Date | null }

/**
 * Does this phone or tablet still get the member's pushes, as far as its delivery receipts tell (sw.js reports every
 * push it receives, since 2026-11-10)? Yes when it confirmed one within PHONE_QUIET_AFTER_MS; when it confirmed the
 * last one we sent, however long ago (nothing was sent since, so nothing is missing); and when it is too new, or was
 * never sent anything, to tell. No when pushes went out for a week and none came back confirmed.
 *
 * Why (2026-11-25): the push service answers 201 for a Home Screen app that was deleted or whose notifications were
 * switched off in the system settings, so the row stays enabled, counts as "has a phone", and the member's email
 * stays paused. 254 of 820 paying members with a phone were in that state, 9,632 alerts in a week with no email.
 * A phone that does receive pushes confirms: 174 of 182 iPhones opened in the last two days had, and 170 members who
 * had not opened the app for a week still did.
 */
export function phoneConfirms(d: PhoneSigns, now: Date): boolean {
  if (d.platform !== "ios" && d.platform !== "android") return false;
  const since = now.getTime() - PHONE_QUIET_AFTER_MS;
  if (d.lastDeliveredAt) {
    if (d.lastDeliveredAt.getTime() > since) return true;
    return !d.lastSentAt || d.lastDeliveredAt.getTime() >= d.lastSentAt.getTime() - RECEIPT_SLACK_MS;
  }
  return !d.lastSentAt || d.createdAt.getTime() > since;
}

/** The member has a phone or tablet registered, and none of them confirms pushes any more. */
export function phonesQuiet(devices: PhoneSigns[], now: Date): boolean {
  const mobile = devices.filter((d) => d.platform === "ios" || d.platform === "android");
  return mobile.length > 0 && !mobile.some((d) => phoneConfirms(d, now));
}

export function platformLabel(p: Platform): string {
  return p === "ios" ? "iPhone / iPad" : p === "android" ? "Android" : p === "desktop" ? "Computer" : "Device";
}
