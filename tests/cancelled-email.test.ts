import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/db", () => ({ db: () => { throw new Error("not in this test"); }, schema: {} }));
import { cancelledEmail, longDate } from "@/lib/mail/cancelled";
import type { Lang } from "@/lib/i18n/locales";

const LANGS: Lang[] = ["en", "ja", "ko", "zh-TW", "zh-HK", "de", "de-CH", "fr", "fr-CA", "it", "es", "es-MX", "nl", "sv", "ar", "tr"];
const END = "2026-12-09T13:56:33.000Z";
const URL = "https://pickupchecker.com/account";

describe("cancellation confirmation email", () => {
  it("says it is cancelled, until when, how to resume, and that it is the confirmation (English)", () => {
    const m = cancelledEmail("en", "Plus", END, URL);
    expect(m.subject).toBe("Your PickupChecker Plus plan is cancelled");
    expect(m.text).toContain("won't be charged again");
    expect(m.text).toContain("until December 9, 2026");
    expect(m.text).toContain(`"Resume subscription": ${URL}`);
    expect(m.text).toContain("confirmation of the cancellation");
  });
  it.each(LANGS)("%s: plan, end date and account link in, nothing undefined", (lang) => {
    const m = cancelledEmail(lang, "Max", END, URL);
    expect(m.subject).toContain("Max");
    expect(m.text).toContain("Max");
    expect(m.text).toContain(longDate(lang, END));
    expect(m.text).toContain(URL);
    expect(m.text + m.subject).not.toMatch(/undefined|NaN|\{/);
  });
  it("writes the date the reader's way", () => {
    expect(longDate("de", END)).toBe("9. Dezember 2026");
    expect(longDate("ja", END)).toBe("2026年12月9日");
    expect(longDate("ar", END)).toMatch(/9.*2026/);
  });
  it("leaves out the date lines when Stripe gave no end", () => {
    const m = cancelledEmail("en", "Pro", null, URL);
    expect(m.text).not.toContain("until");
    expect(m.text).not.toContain(URL);
    expect(m.text).toContain("is cancelled");
  });
});
