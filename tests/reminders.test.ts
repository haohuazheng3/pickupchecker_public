/**
 * "Still in stock" reminders (owner 2026-11-22: every half hour while a listing has not sold out; 2026-11-25: for the
 * rest of that day at the store, not 2 hours): when they go, when they stop, how they merge, and what they say in
 * every language.
 */
import { describe, expect, it } from "vitest";
import { inReminderHours, newestPerPair, nextReminderAt, openZones, planReminders, reminderDayStart, type Alerted } from "@/lib/stock/reminders";
import { restockPayload } from "@/lib/push/payload";
import { notifyText } from "@/lib/i18n/notify";
import { REMIND, REMIND_NOTE } from "@/lib/plans";
import { PART_INDEX, STORE_INDEX, storeTimeZone } from "@/lib/apple/catalog";
import type { Lang } from "@/lib/i18n/locales";
import { readFileSync } from "node:fs";

const DETROIT = "America/Detroit";
// 11:57:21 in Detroit: the Somerset alert that started this.
const T0 = new Date("2026-11-22T16:57:21Z");
const after = (min: number, from = T0) => new Date(from.getTime() + min * 60_000);
const alert = (over: Partial<Alerted> = {}): Alerted => ({ id: 1, watchId: "w1", userId: "u1", storeNumber: "R055", partNumber: "MK1H4LL/A", sentAt: T0, since: new Date(T0.getTime() - 4000), count: 0, lastAt: null, ...over });
const plan = (alerts: Alerted[], now: Date, zone: string | null = DETROIT) => planReminders(alerts, now, () => zone);

/** Every 15 s tick for `minutes`, as the poller runs it: the minutes at which a banner went out. */
function replay(start: Alerted, minutes: number, zone = DETROIT): number[] {
  const a = { ...start }, out: number[] = [];
  for (let s = 0; s <= minutes * 60; s += 15) {
    const now = after(s / 60, start.sentAt);
    if (plan([a], now, zone).length) { out.push(s / 60); a.count++; a.lastAt = now; }
  }
  return out;
}

describe("when a reminder goes", () => {
  it("twice, half an hour apart, and then no more however long it stays listed", () => {
    // Alerted 11:57:21: reminders at 12:27 and 12:57, three banners in all. Followed for two days.
    expect(replay(alert(), 48 * 60)).toEqual([30, 60]);
  });
  it("an alert that has had its two is left alone; one with a single reminder gets its second", () => {
    // 2026-11-25, Apple Twelve Oaks: alerted 9:47:22 AM, still listed at 1:42 PM.
    const oaks = alert({ storeNumber: "R041", sentAt: new Date("2026-11-25T14:47:22Z"), since: new Date("2026-11-25T14:47:21Z"), count: 2, lastAt: new Date("2026-11-25T15:47:36Z") });
    expect(plan([oaks], new Date("2026-11-25T18:42:00Z"))).toEqual([]);
    expect(plan([{ ...oaks, count: 1, lastAt: new Date("2026-11-25T15:17:23Z") }], new Date("2026-11-25T18:42:00Z"))).toHaveLength(1);
    expect(plan([{ ...oaks, count: 26 }], new Date("2026-11-25T18:42:00Z"))).toEqual([]); // alerts that were being reminded all day when the rule changed
  });
  it("never before half an hour", () => {
    expect(plan([alert()], after(29.9))).toEqual([]);
    expect(plan([alert()], after(30))).toHaveLength(1);
  });
  it("nothing from 9 PM to 8 AM at the store", () => {
    const late = alert({ sentAt: new Date("2026-11-23T01:10:00Z"), since: null }); // 8:10 PM
    expect(replay(late, 48 * 60)).toEqual([30]); // 8:40 PM, none at 9:10, none the next morning
    const early = alert({ sentAt: new Date("2026-11-22T11:50:00Z"), since: null }); // 6:50 AM: the first at 8:00
    expect(replay(early, 300)).toEqual([70, 100]);
  });
  it("an alert sent at night gets its two the next morning", () => {
    const night = alert({ sentAt: new Date("2026-11-23T08:00:00Z"), since: null }); // 3:00 AM: at 8:00 and 8:30 AM
    expect(replay(night, 48 * 60)).toEqual([300, 330]);
    const evening = alert({ sentAt: new Date("2026-11-23T02:30:00Z"), since: null }); // 9:30 PM: the same, a day later
    expect(replay(evening, 48 * 60)).toEqual([630, 660]);
  });
  it("the day ends when the store's clock reads 9 PM", () => {
    const at = new Date("2026-11-25T18:42:20.500Z"); // 1:42:20 PM in Detroit, 10:42 in Los Angeles, 03:42 the next day in Tokyo
    expect(reminderDayStart(at, DETROIT)?.toISOString()).toBe("2026-11-25T02:00:00.000Z");
    expect(reminderDayStart(at, "America/Los_Angeles")?.toISOString()).toBe("2026-11-25T05:00:00.000Z");
    expect(reminderDayStart(at, "Asia/Tokyo")?.toISOString()).toBe("2026-11-25T12:00:00.000Z");
    expect(reminderDayStart(new Date("2026-11-26T02:00:00Z"), DETROIT)?.toISOString()).toBe("2026-11-26T02:00:00.000Z");
    expect(reminderDayStart(at, "Not/AZone")).toBeNull();
    // Sent at 8:59:59 PM yesterday: over. Sent at 9:00:01 PM: today's.
    const morning = new Date("2026-11-25T15:00:00Z");
    expect(plan([alert({ sentAt: new Date("2026-11-25T01:59:59Z"), since: null })], morning)).toEqual([]);
    expect(plan([alert({ sentAt: new Date("2026-11-25T02:00:01Z"), since: null })], morning)).toHaveLength(1);
  });
  it("reads the hour in the store's own zone", () => {
    const at = new Date("2026-11-22T15:30:00Z"); // 10:30 in Detroit, 7:30 in Los Angeles, 00:30 in Tokyo
    expect(inReminderHours(at, DETROIT)).toBe(true);
    expect(inReminderHours(at, "America/Los_Angeles")).toBe(false);
    expect(inReminderHours(at, "Asia/Tokyo")).toBe(false);
    expect(inReminderHours(at, "Not/AZone")).toBe(false);
    expect(storeTimeZone(STORE_INDEX.get("R055")!)).toBe(DETROIT);
  });
  it("every store has a zone the clock understands", () => {
    const now = new Date("2026-11-25T18:42:00Z");
    const bad = [...STORE_INDEX.values()].filter((s) => reminderDayStart(now, storeTimeZone(s)) === null);
    expect(bad).toEqual([]);
  });
  it("the next one is half an hour after the last, whatever its number", () => {
    expect(nextReminderAt(alert()).getTime()).toBe(after(30).getTime());
    expect(nextReminderAt(alert({ count: 17, lastAt: after(510) })).getTime()).toBe(after(540).getTime());
  });
  it("a deploy in the middle sends one reminder, not the ones it missed", () => {
    const a = alert();
    expect(plan([a], after(95))).toHaveLength(1);
    expect(plan([{ ...a, count: 1, lastAt: after(95) }], after(96))).toEqual([]);
  });
});

describe("which stores a tick asks about", () => {
  const zoneOf = (num: string) => { const store = STORE_INDEX.get(num); return store ? storeTimeZone(store) : null; };
  const all = [...STORE_INDEX.keys()];
  it("the ones where it is daytime, each zone with the 9 PM that began its day", () => {
    const now = new Date("2026-11-25T18:42:00Z"); // 1:42 PM in Detroit
    const zones = openZones(all, now, zoneOf);
    const detroit = zones.find((z) => z.storeNumbers.includes("R041"))!;
    expect(detroit.dayStart.toISOString()).toBe("2026-11-25T02:00:00.000Z");
    expect(detroit.storeNumbers).toEqual(expect.arrayContaining(["R055", "R132", "R616", "R763"]));
    expect(detroit.storeNumbers).not.toContain("R192"); // Ohio keeps New York's clock: another zone, the same hour
    // No store twice, none at night (3:42 AM in Tokyo), and no day older than 24 hours.
    const listed = zones.flatMap((z) => z.storeNumbers);
    expect(new Set(listed).size).toBe(listed.length);
    for (const num of listed) expect(inReminderHours(now, zoneOf(num)!), num).toBe(true);
    expect(listed.some((num) => zoneOf(num) === "Asia/Tokyo")).toBe(false);
    for (const z of zones) {
      expect(now.getTime() - z.dayStart.getTime()).toBeGreaterThan(11 * 3600_000 - 1);
      expect(now.getTime() - z.dayStart.getTime()).toBeLessThanOrEqual(24 * 3600_000);
    }
  });
  it("every store is asked about at some hour of the day, and never all day", () => {
    const hours = new Map<string, number>();
    for (let h = 0; h < 24; h++) for (const num of openZones(all, new Date(Date.UTC(2026, 10, 25, h, 30)), zoneOf).flatMap((z) => z.storeNumbers)) hours.set(num, (hours.get(num) ?? 0) + 1);
    expect(all.filter((num) => hours.get(num) !== REMIND.toHour - REMIND.fromHour)).toEqual([]);
  });
  it("an unknown store or zone is left out", () => {
    expect(openZones(["R041", "R999999"], new Date("2026-11-25T18:42:00Z"), (num) => (num === "R041" ? DETROIT : null))).toHaveLength(1);
    expect(openZones(["R041"], new Date("2026-11-25T18:42:00Z"), () => "Not/AZone")).toEqual([]);
  });
});

describe("what it follows", () => {
  it("a listing that returned seconds ago is left to the restock alert", () => {
    const back = alert({ since: after(40) });
    expect(plan([back], after(40.5))).toEqual([]);
    expect(plan([back], after(41))).toHaveLength(1);
  });
  it("a new batch's alert starts its own reminders", () => {
    const second = alert({ id: 2, sentAt: after(50) });
    expect(newestPerPair([alert(), second])).toEqual([second]);
    expect(newestPerPair([second, alert()])).toEqual([second]);
    expect(newestPerPair([alert(), alert({ id: 3, watchId: "w2" })])).toHaveLength(2);
  });
});

describe("one banner per member and store", () => {
  it("configurations that restocked seconds apart share it", () => {
    const b = plan([alert(), alert({ id: 2, watchId: "w2", partNumber: "MK1F4LL/A", sentAt: after(0.25) })], after(30));
    expect(b).toHaveLength(1);
    expect(b[0].map((x) => x.id)).toEqual([1, 2]);
  });
  it("one that is far from due waits for its own turn", () => {
    expect(plan([alert(), alert({ id: 2, watchId: "w2", sentAt: after(10) })], after(30))[0].map((x) => x.id)).toEqual([1]);
  });
  it("another member, or another store, is another banner", () => {
    expect(plan([alert(), alert({ id: 2, userId: "u2" }), alert({ id: 3, storeNumber: "R041" })], after(30))).toHaveLength(3);
  });
});

describe("what it says", () => {
  const line = { item: PART_INDEX.get("MK1H4LL/A")!, store: STORE_INDEX.get("R055")!, quote: "Available Today" };
  it("the same title as the alert, and 'Still in stock' first in the body", () => {
    const first = restockPayload(line, "w1", T0), still = restockPayload(line, "w1", T0, "en", { still: true });
    expect(still.title).toBe(first.title);
    expect(still.body).toBe(`Still in stock · ${first.body}`);
    expect(still.tag).not.toBe(first.tag); // its own entry in the notification list, never a replacement
    expect(still.kind).toBe("restock");
    expect(still.url).toBe(first.url);
  });
  it("in every language, its own words", () => {
    const langs = ["ja", "ko", "zh-TW", "zh-HK", "de", "de-CH", "fr", "fr-CA", "it", "es", "es-MX", "nl", "sv", "ar", "tr"] as Lang[];
    for (const lang of langs) {
      const word = notifyText(lang).stillInStock;
      expect(word, lang).not.toBe(notifyText("en").stillInStock);
      expect(word.length, lang).toBeGreaterThan(2);
      expect(restockPayload(line, "w1", T0, lang, { still: true }).body.startsWith(`${word} · `), lang).toBe(true);
    }
  });
  it("the pages state the rule the poller runs, and no longer promise a single push", () => {
    expect(REMIND).toEqual({ everyMin: 30, max: 2, fromHour: 8, toHour: 21 });
    expect(REMIND_NOTE).toContain("up to 2");
    expect(REMIND_NOTE).toContain("30 minutes apart");
    expect(REMIND_NOTE).not.toMatch(/every 30 minutes|that day/);
    expect(REMIND_NOTE).not.toMatch(/2 hours/);
    expect(REMIND_NOTE).toContain("8 AM–9 PM");
    for (const page of ["how-it-works", "iphone-duo-restock-alert-app", "iphone-duo-stock-alerts", "iphone-duo-stock-checker", "iphone-duo-back-in-stock"]) {
      const src = readFileSync(new URL(`../src/app/${page}/page.tsx`, import.meta.url), "utf8");
      expect(src, page).toContain("REMIND_NOTE}");
      expect(src, page).not.toMatch(/one push per restock|no repeats while|nothing while it stays listed/i);
    }
  });
});

describe("the reminder by email, for a member with no device", () => {
  it("says 'Still in stock' in the subject, the text and the heading, in the reader's language", async () => {
    const { alertSubject, alertText, alertHtml } = await import("@/lib/mail/resend");
    const line = { item: PART_INDEX.get("MK1H4LL/A")!, store: STORE_INDEX.get("R055")!, quote: null };
    const again = { ...line, store: STORE_INDEX.get("R041")! };
    expect(alertSubject([line], "en", { still: true })).toMatch(/^Still in stock: iPhone Duo .+ · Apple /);
    expect(alertSubject([line, again], "en", { still: true })).toMatch(/ \+1$/);
    expect(alertSubject([line], "en")).toMatch(/^In stock: /); // the alert itself is unchanged
    expect(alertText([line], "https://pickupchecker.com/account?watch=w1", "en", { still: true }).startsWith("Still in stock:\n\n")).toBe(true);
    expect(alertHtml([line], "https://pickupchecker.com/account?watch=w1", "en", { still: true })).toContain(">Still in stock</td>");
    expect(alertHtml([line], "https://pickupchecker.com/account?watch=w1", "en")).not.toContain(">Still in stock</td>");
    expect(alertSubject([line], "ja", { still: true }).startsWith("まだ在庫あり: ")).toBe(true);
    expect(alertSubject([line], "de", { still: true }).startsWith("Noch verfügbar: ")).toBe(true);
  });
});
