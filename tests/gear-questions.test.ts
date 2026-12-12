/**
 * The question pages of Apple HomeView and Apple TV 4K (content/gear-questions.ts, GearQuestionPage.tsx): the same
 * questions the iPhone Duo has a page for. What must hold: every page is a real route that crawlers can find
 * (TOP_LEVEL, the sitemap, the footer), the country versions exist only where Apple sells the product, and the live
 * snapshot never counts a store or a part that is not the product's. (The restock-times pages of places, versions and
 * native languages are tests/gear-times.test.ts.)
 */
import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@vercel/functions", () => ({ attachDatabasePool: () => undefined }));
vi.mock("@/lib/errors", () => ({ recordError: async () => undefined, errorMessage: (e: unknown) => String(e) }));

const { GEAR_COUNTRY_QUESTION_SLUGS, GEAR_QUESTIONS, GEAR_QUESTION_SLUGS, gearQuestion, gearQuestionOf, gearQuestionsOf, gearSince } = await import("@/content/gear-questions");
const { TOP_LEVEL, publicRouteCheck } = await import("@/lib/seo/routes");
const { catalogFor, storesOf } = await import("@/lib/apple/catalog");
const { INTL_CODES } = await import("@/lib/apple/countries");
const { COUNTRIES } = await import("@/lib/apple/countries");
const { gearCountries, gearSnapshotFrom } = await import("@/lib/content/gearNow");
const { gearQuestionExists, gearQuestionMetadata, gearQuestionPath } = await import("@/components/pages/GearQuestionPage");
const { countryEntries } = await import("@/app/sitemap");

const root = join(__dirname, "..");

describe("the registry", () => {
  it("has the Duo's questions for each product: ten for the HomeView and the Mac Studio, nine for the Apple TV 4K", () => {
    const guides = ["how-to-grab", "alert-app"];
    expect(gearQuestionsOf("homeview").map((q) => q.kind)).toEqual(["restock-times", "back-in-stock", "stock-checker", "stock-alerts", "near-me", "where-to-buy", "sell-out-times", "restocks-most", ...guides]);
    expect(gearQuestionsOf("apple-tv-4k").map((q) => q.kind)).toEqual(["restock-times", "back-in-stock", "stock-checker", "stock-alerts", "near-me", "where-to-buy", "sell-out-times", ...guides]);
    // The Mac Studio has two versions to set side by side (M5 Max, M5 Ultra), so it has the "restocks most" page too.
    expect(gearQuestionsOf("mac-studio").map((q) => q.slug)).toEqual([
      "mac-studio-restock-times", "mac-studio-back-in-stock", "mac-studio-stock-checker", "mac-studio-stock-alerts", "mac-studio-near-me",
      "where-to-buy-mac-studio", "mac-studio-sell-out-times", "which-mac-studio-restocks-most",
      "how-to-grab-a-mac-studio-restock", "mac-studio-restock-alert-app",
    ]);
    // The Duo's two guides (/how-to-grab-an-iphone-duo-restock, /iphone-duo-restock-alert-app), one per product.
    expect(gearQuestionOf("homeview", "how-to-grab")?.slug).toBe("how-to-grab-an-apple-homeview-restock");
    expect(gearQuestionOf("apple-tv-4k", "alert-app")?.slug).toBe("apple-tv-4k-restock-alert-app");
    expect(new Set(GEAR_QUESTION_SLUGS).size).toBe(29);
    expect(gearQuestionOf("apple-tv-4k", "restocks-most")).toBeUndefined();
    expect(gearQuestionOf("mac-studio", "restocks-most")).toMatchObject({ title: "Which Mac Studio Restocks Most? M5 Max vs M5 Ultra", h1: "Which Mac Studio restocks most and stays in stock longest: M5 Max or M5 Ultra?" });
    expect(gearQuestionOf("homeview", "restocks-most")?.title).toBe("Which Apple HomeView Restocks Most? All 6 Versions");
  });

  it("keeps every title within 60 characters and every H1 a question", () => {
    for (const q of GEAR_QUESTIONS) {
      expect(q.title.length, q.title).toBeLessThanOrEqual(60);
      expect(q.h1.endsWith("?"), q.h1).toBe(true);
    }
  });

  it("has a route file for every slug, and the five country routes", () => {
    for (const slug of GEAR_QUESTION_SLUGS) {
      expect(existsSync(join(root, "src/app", slug, "page.tsx")), slug).toBe(true);
      expect(TOP_LEVEL.has(slug), slug).toBe(true);
    }
    expect(GEAR_COUNTRY_QUESTION_SLUGS).toEqual(["apple-homeview-restock-times", "which-apple-homeview-restocks-most", "apple-tv-4k-restock-times", "mac-studio-restock-times", "which-mac-studio-restocks-most"]);
    for (const slug of GEAR_COUNTRY_QUESTION_SLUGS) expect(existsSync(join(root, "src/app/[cc]", slug, "page.tsx")), slug).toBe(true);
  });

  it("starts each product's history on the day its stores were first checked", () => {
    expect(gearSince("us")).toBe("2026-12-06");
    expect(gearSince("jp")).toBe("2026-12-07");
    expect(gearSince("us", "apple-tv-4k")).toBe("2026-12-06");
    expect(gearSince("jp", "homeview")).toBe("2026-12-07");
    // The Mac Studio was added in every country on the same day.
    expect(gearSince("us", "mac-studio")).toBe("2026-12-12");
    expect(gearSince("jp", "mac-studio")).toBe("2026-12-12");
  });
});

describe("where a page exists", () => {
  it("answers the country version only in the English tree of a country that sells the product", () => {
    expect(publicRouteCheck("/apple-homeview-restock-times")).toBeNull();
    expect(publicRouteCheck("/uk/apple-homeview-restock-times")).toBeNull();
    expect(publicRouteCheck("/jp/apple-homeview-restock-times")).toEqual({ notFound: true });
    expect(publicRouteCheck("/jp/apple-tv-4k-restock-times")).toBeNull();
    // Restock times also in the country's own language and for its places (lib/content/gearTimesPlaces.ts).
    expect(publicRouteCheck("/ja-jp/apple-tv-4k-restock-times")).toBeNull();
    expect(publicRouteCheck("/ja-jp/apple-homeview-restock-times")).toEqual({ notFound: true });
    expect(publicRouteCheck("/uk/apple-tv-4k-restock-times/no-such-region")).toEqual({ notFound: true });
    // "Which version restocks most": the English tree of the four other countries that sell the HomeView.
    expect(publicRouteCheck("/uk/which-apple-homeview-restocks-most")).toBeNull();
    expect(publicRouteCheck("/jp/which-apple-homeview-restocks-most")).toEqual({ notFound: true });
    expect(publicRouteCheck("/fr-ca/which-apple-homeview-restocks-most")).toEqual({ notFound: true });
    expect(publicRouteCheck("/uk/which-apple-homeview-restocks-most/england")).toEqual({ notFound: true });
    // The Mac Studio: restock times in every country (and its languages), "which restocks most" in every country's English tree.
    expect(publicRouteCheck("/mac-studio-restock-times")).toBeNull();
    expect(publicRouteCheck("/jp/mac-studio-restock-times")).toBeNull();
    expect(publicRouteCheck("/ja-jp/mac-studio-restock-times")).toBeNull();
    expect(publicRouteCheck("/de/which-mac-studio-restocks-most")).toBeNull();
    expect(publicRouteCheck("/de-de/which-mac-studio-restocks-most")).toEqual({ notFound: true });
    expect(publicRouteCheck("/uk/mac-studio-back-in-stock")).toEqual({ notFound: true });
    // The other questions are US pages, as the Duo's are.
    expect(publicRouteCheck("/uk/apple-tv-4k-back-in-stock")).toEqual({ notFound: true });
    expect(publicRouteCheck("/uk/where-to-buy-apple-homeview")).toEqual({ notFound: true });
  });

  it("agrees with the catalog country by country", () => {
    expect(gearCountries("homeview").sort()).toEqual(["au", "ca", "sg", "uk", "us"]);
    expect(gearCountries("apple-tv-4k").length).toBe(INTL_CODES.length + 1);
    expect(gearCountries("mac-studio").length).toBe(INTL_CODES.length + 1);
    for (const slug of GEAR_COUNTRY_QUESTION_SLUGS) {
      const q = gearQuestion(slug)!;
      for (const cc of INTL_CODES) {
        const sold = catalogFor(q.key, cc).length > 0;
        expect(gearQuestionExists(q, cc), `${cc} ${slug}`).toBe(sold);
        expect(publicRouteCheck(`/${cc}/${slug}`) === null, `${cc} ${slug}`).toBe(sold);
      }
    }
    expect(gearQuestionExists(gearQuestionOf("homeview", "near-me")!, "uk")).toBe(false);
    expect(gearQuestionExists(gearQuestionOf("homeview", "near-me")!, "us")).toBe(true);
  });

  it("lists the country pages in the sitemap: restock times in every version, the English-only page in the English tree", () => {
    const now = new Date("2026-12-07T00:00:00Z");
    const urls = (cc: "uk" | "jp", english = true) => countryEntries(cc, "https://x", now, () => now, english).map((e) => e.url);
    expect(urls("uk")).toContain("https://x/uk/apple-homeview-restock-times");
    expect(urls("uk")).toContain("https://x/uk/apple-tv-4k-restock-times");
    expect(urls("jp")).toContain("https://x/jp/apple-tv-4k-restock-times");
    expect(urls("jp")).not.toContain("https://x/jp/apple-homeview-restock-times");
    expect(urls("uk")).toContain("https://x/uk/which-apple-homeview-restocks-most");
    expect(urls("jp").some((u) => u.includes("restocks-most") && u.includes("homeview"))).toBe(false);
    expect(urls("jp")).toContain("https://x/jp/mac-studio-restock-times");
    expect(urls("jp")).toContain("https://x/jp/which-mac-studio-restocks-most");
    // A native version carries the same set, minus the pages that are written in English only.
    expect(urls("jp", false)).toEqual(urls("jp").filter((u) => !u.endsWith("/which-mac-studio-restocks-most")));
    const ca = (english: boolean) => countryEntries("ca", "https://x", now, () => now, english).map((e) => e.url);
    expect(ca(false)).toEqual(ca(true).filter((u) => !u.endsWith("/which-apple-homeview-restocks-most") && !u.endsWith("/which-mac-studio-restocks-most")));
  });
});

describe("the head of a page", () => {
  it("is self-canonical, with hreflang among the countries that have the page", () => {
    const us = gearQuestionMetadata("homeview", "restock-times");
    expect(us.alternates?.canonical).toBe("/apple-homeview-restock-times");
    const langs = us.alternates?.languages as Record<string, string>;
    expect(Object.values(langs).sort()).toEqual(["/apple-homeview-restock-times", "/apple-homeview-restock-times", "/au/apple-homeview-restock-times", "/ca/apple-homeview-restock-times", "/sg/apple-homeview-restock-times", "/uk/apple-homeview-restock-times"]);
    expect(langs["x-default"]).toBe("/apple-homeview-restock-times");
    const uk = gearQuestionMetadata("apple-tv-4k", "restock-times", COUNTRIES.uk);
    expect(uk.alternates?.canonical).toBe("/uk/apple-tv-4k-restock-times");
    expect(String((uk.title as { absolute: string }).absolute)).toContain("in the UK");
    // A US-only question has no hreflang, and no page abroad has a head.
    expect(gearQuestionMetadata("apple-tv-4k", "near-me").alternates?.languages).toBeUndefined();
    expect(gearQuestionMetadata("homeview", "restock-times", COUNTRIES.jp)).toEqual({});
    expect(gearQuestionMetadata("homeview", "near-me", COUNTRIES.uk)).toEqual({});
    // The Mac Studio: every country has the page, and a country's title names the country where the US one names the chips.
    const studio = gearQuestionMetadata("mac-studio", "restocks-most");
    expect(String((studio.title as { absolute: string }).absolute)).toContain("Which Mac Studio Restocks Most? M5 Max vs M5 Ultra");
    expect(Object.keys(studio.alternates?.languages as Record<string, string>).length).toBe(INTL_CODES.length + 2);
    const jp = gearQuestionMetadata("mac-studio", "restocks-most", COUNTRIES.jp);
    expect(jp.alternates?.canonical).toBe("/jp/which-mac-studio-restocks-most");
    expect(String((jp.title as { absolute: string }).absolute)).toContain("Which Mac Studio Restocks Most in Japan?");
    expect(String(jp.description)).toContain("Mac Studio M5 Max and M5 Ultra side by side");
    expect(String(gearQuestionMetadata("mac-studio", "sell-out-times").description)).toMatch(/^How long a Mac Studio restock stays listed/);
    expect(String(gearQuestionMetadata("apple-tv-4k", "sell-out-times").description)).toMatch(/^How long an Apple TV 4K restock stays listed/);
  });

  it("keeps every description within 160 characters, with the 15-second rhythm where it names one", () => {
    for (const q of GEAR_QUESTIONS) {
      const m = gearQuestionMetadata(q.key, q.kind);
      expect(String(m.description).length, `${q.slug}: ${m.description}`).toBeLessThanOrEqual(160);
      expect(String(m.description)).not.toMatch(/fastest/i);
      expect(gearQuestionPath(q)).toBe(`/${q.slug}`);
    }
    for (const cc of ["uk", "ae", "ch"] as const) {
      const m = gearQuestionMetadata("apple-tv-4k", "restock-times", COUNTRIES[cc]);
      expect(String(m.description).length, String(m.description)).toBeLessThanOrEqual(165);
      expect(String((m.title as { absolute: string }).absolute).length).toBeLessThanOrEqual(75);
      for (const kind of ["restock-times", "restocks-most"] as const) {
        const s = gearQuestionMetadata("mac-studio", kind, COUNTRIES[cc]);
        expect(String(s.description).length, String(s.description)).toBeLessThanOrEqual(165);
        expect(String((s.title as { absolute: string }).absolute).length).toBeLessThanOrEqual(75);
      }
    }
  });
});

describe("the live snapshot", () => {
  const stores = storesOf("us");
  const parts = catalogFor("homeview", "us");
  const row = (storeNumber: string, partNumber: string, status: "available" | "unavailable", lastAvailableAt: string | null = null) =>
    ({ storeNumber, partNumber, status, quote: null, since: null, lastCheckedAt: "2026-12-07T00:00:10.000Z", lastAvailableAt });

  it("counts a store once however many versions it lists, and a version per store", () => {
    const snap = gearSnapshotFrom("homeview", "us", [
      row(stores[0].storeNumber, parts[0].partNumber, "available", "2026-12-07T00:00:00.000Z"),
      row(stores[0].storeNumber, parts[1].partNumber, "available", "2026-12-07T00:00:00.000Z"),
      row(stores[1].storeNumber, parts[0].partNumber, "available", "2026-12-07T00:00:05.000Z"),
      row(stores[2].storeNumber, parts[0].partNumber, "unavailable", "2026-12-06T20:00:00.000Z"),
    ] as never);
    expect(snap.unknown).toBe(false);
    expect(snap.total).toBe(stores.length);
    expect(snap.now.length).toBe(2);
    expect(snap.byConfig.find((v) => v.item.partNumber === parts[0].partNumber)!.stores).toBe(2);
    expect(snap.byConfig.find((v) => v.item.partNumber === parts[1].partNumber)!.stores).toBe(1);
    expect(snap.byConfig.length).toBe(6);
    expect(snap.byRegion.reduce((a, r) => a + r.now, 0)).toBe(2);
    expect(snap.byRegion.reduce((a, r) => a + r.total, 0)).toBe(stores.length);
    expect(snap.checkedAt).toBe("2026-12-07T00:00:10.000Z");
  });

  it("ignores rows of another product or another country, and calls an empty read unknown", () => {
    const tv = catalogFor("apple-tv-4k", "us")[0];
    const uk = storesOf("uk")[0];
    const snap = gearSnapshotFrom("homeview", "us", [
      row(stores[0].storeNumber, tv.partNumber, "available"),
      row(uk.storeNumber, parts[0].partNumber, "available"),
    ] as never);
    expect(snap.now.length).toBe(0);
    expect(gearSnapshotFrom("homeview", "us", []).unknown).toBe(true);
  });
});

describe("the restock history of a product", () => {
  it("counts restocks per version of that product, not of the iPhone Duo", async () => {
    const { restockTimesFrom } = await import("@/lib/content/restockTimes");
    const store = storesOf("us")[0].storeNumber;
    const parts = catalogFor("homeview", "us").map((i) => i.partNumber);
    const now = new Date("2026-12-07T01:00:00Z");
    const slot = (partNumber: string, n: number) => ({ storeNumber: store, partNumber, slot: "2026-12-06T20:00:00.000Z", n, last: "2026-12-06T20:10:00.000Z" });
    const t = restockTimesFrom("us", [slot(parts[0], 3), slot(parts[4], 1)], [], [], now, undefined, "2026-12-06", "homeview");
    expect(t.n).toBe(4);
    expect(t.byPart.map((p) => p.partNumber).sort()).toEqual([...parts].sort());
    expect(t.byPart[0]).toMatchObject({ partNumber: parts[0], restocks: 3 });
    expect(t.byPart.find((p) => p.partNumber === parts[4])!.restocks).toBe(1);
    expect(t.since).toBe("2026-12-06");
  });
});

describe("entry links", () => {
  it("lists every question page in the English footer, next to the Duo's row", () => {
    const footer = readFileSync(join(root, "src/components/site/Footer.tsx"), "utf8");
    expect(footer).toContain("gearQuestionsOf(g.key).map");
    expect(footer).toContain("iPhone Duo questions");
  });

  it("never states a cadence other than 15 and 5 seconds", () => {
    const page = readFileSync(join(root, "src/components/pages/GearQuestionPage.tsx"), "utf8");
    expect(page).not.toMatch(/about once a minute/i);
    expect(page).toContain("SPEED.checkSec");
    expect(page).toContain("SPEED.fastSec");
  });
});
