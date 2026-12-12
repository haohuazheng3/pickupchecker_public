import { describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";

/* 2026-12-12: the Mac Studio has the same family (its model in every place, its two chips in every country).
   2026-12-11: the restock-times pages of Apple HomeView and Apple TV 4K beyond the two national ones
   (lib/content/gearTimesPlaces.ts, components/pages/GearTimesPage.tsx): one per state / region and two-plus-store
   city for each model, one per Apple HomeView style and finish, and all of them in each country's own language.
   What must hold: every page is a real route and every other URL a real 404 or a 308 that lands on a page; a page
   speaks only of its own product in its own place; and every language has every sentence. */

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@vercel/functions", () => ({ attachDatabasePool: () => undefined }));
vi.mock("@/lib/errors", () => ({ recordError: async () => undefined, errorMessage: (e: unknown) => String(e) }));
/* The page's locale is request-scoped in production (React cache); here it is a variable the test sets, and links
   are localised the way PendingLink does it (an English href goes to the page's language). */
const LOC: { loc: import("@/lib/i18n/locales").Locale | null } = { loc: null };
vi.mock("@/lib/i18n/server", async () => {
  const { EN_US } = await import("@/lib/i18n/locales");
  const { dict } = await import("@/lib/i18n/dict");
  return { pageLocale: () => LOC.loc ?? EN_US, setPageLocale: (l: never) => { LOC.loc = l; }, t: () => dict((LOC.loc ?? EN_US).lang) };
});
vi.mock("@/components/ui/PendingLink", async () => {
  const { createElement } = await import("react");
  const { EN_US, localizePath } = await import("@/lib/i18n/locales");
  return { PendingLink: ({ children, href, className }: { children: unknown; href: string; className?: string }) => createElement("a", { href: localizePath(href, (LOC.loc ?? EN_US).lang), className }, children as never) };
});
const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { GEAR_TIMES_SUBJECTS, GEAR_TIMES_VERSION_SLUGS, gearTimesCountries, gearTimesHrefFor, gearTimesModel, gearTimesPath, gearTimesPlaces, gearTimesSubject, gearTimesTarget } = await import("@/lib/content/gearTimesPlaces");
const { GearTimesView, gearTimesMetadata } = await import("@/components/pages/GearTimesPage");
const { textOf } = await import("@/components/restocks/DuoNow");
const { gearNowFrom } = await import("@/lib/content/gearPlaceNow");
const { emptyRestockTimes } = await import("@/lib/content/restockTimes");
const { EMPTY_SERVICE_STATS } = await import("@/lib/content/serviceStats");
const { TOP_LEVEL, publicRouteCheck } = await import("@/lib/seo/routes");
const { appleName, citiesWithStores, hasStatePage, itemFor, partNumbersFor, statesWithStores } = await import("@/lib/apple/catalog");
const { ALL_CODES, COUNTRIES } = await import("@/lib/apple/countries");
const { treeOf } = await import("@/lib/seo/tree");
const { productPath, storePlace } = await import("@/lib/seo/products");
const { dict } = await import("@/lib/i18n/dict");
const { LANGS, NATIVE_LOCALES, localesOf, nativeLocale, pathInLocale } = await import("@/lib/i18n/locales");
type Sellouts = import("@/lib/stock/sellouts").Sellouts;
type StoreLine = import("@/lib/seo/productData").StoreLine;
type Store = import("@/lib/apple/catalog").Store;
type Place = import("@/lib/seo/products").Place;
type Product = import("@/lib/seo/products").Product;
type RestockTimes = import("@/lib/content/restockTimes").RestockTimes;
type GearTimesData = import("@/components/pages/GearTimesPage").GearTimesData;
type CountryCode = import("@/lib/apple/countries").CountryCode;

const root = join(__dirname, "..");
const HV = gearTimesModel("homeview");
const TV = gearTimesModel("apple-tv-4k");
const MS = gearTimesModel("mac-studio");
const us = treeOf("us");

describe("which pages exist", () => {
  it("has one subject per product of the stock tree: three models, the Apple HomeView's two styles and six finishes, the Mac Studio's two chips", () => {
    expect(GEAR_TIMES_SUBJECTS.map((s) => s.slug)).toEqual([
      "apple-homeview-restock-times", "apple-homeview-tabletop-restock-times", "apple-homeview-wall-mounted-restock-times",
      "apple-homeview-tabletop-rose-pink-restock-times", "apple-homeview-tabletop-silver-restock-times", "apple-homeview-tabletop-space-gray-restock-times", "apple-homeview-tabletop-starlight-restock-times",
      "apple-homeview-wall-mounted-silver-restock-times", "apple-homeview-wall-mounted-space-gray-restock-times",
      "apple-tv-4k-restock-times",
      "mac-studio-restock-times", "mac-studio-m5-max-restock-times", "mac-studio-m5-ultra-restock-times",
    ]);
    expect(GEAR_TIMES_VERSION_SLUGS).toHaveLength(10);
    expect(gearTimesCountries(MS)).toHaveLength(ALL_CODES.length);
    expect(gearTimesCountries(gearTimesSubject("mac-studio-m5-ultra-restock-times")!)).toHaveLength(ALL_CODES.length);
    expect(gearTimesCountries(HV).sort()).toEqual(["au", "ca", "sg", "uk", "us"]);
    expect(gearTimesCountries(TV)).toHaveLength(ALL_CODES.length);
    for (const s of GEAR_TIMES_SUBJECTS) expect(us.productBySlug(s.productSlug)?.parts.length, s.slug).toBeGreaterThan(0);
  });

  it("has a route file for every one of them, in the US and under a country prefix", () => {
    for (const s of GEAR_TIMES_SUBJECTS) {
      expect(TOP_LEVEL.has(s.slug), s.slug).toBe(true);
      expect(existsSync(join(root, "src/app", s.slug, "page.tsx")), s.slug).toBe(true);
      expect(existsSync(join(root, "src/app/[cc]", s.slug, "page.tsx")), s.slug).toBe(true);
      // Place pages: the model only.
      expect(existsSync(join(root, "src/app", s.slug, "[state]/page.tsx")), s.slug).toBe(!s.version);
      expect(existsSync(join(root, "src/app", s.slug, "[state]/[city]/page.tsx")), s.slug).toBe(!s.version);
      expect(existsSync(join(root, "src/app/[cc]", s.slug, "[region]/page.tsx")), s.slug).toBe(!s.version);
      expect(existsSync(join(root, "src/app/[cc]", s.slug, "[region]/[city]/page.tsx")), s.slug).toBe(!s.version);
    }
  });

  it("gives each model a page per US state with a page of its own and per two-plus-store city: the /stores rule", () => {
    for (const s of [HV, TV, MS]) {
      const places = gearTimesPlaces(s, "us");
      expect(places.regions.map((p) => p.regionSlug)).toEqual(statesWithStores().filter((x) => hasStatePage(x.name)).map((x) => x.slug));
      expect(places.cities.map((p) => `${p.regionSlug}/${p.citySlug}`)).toEqual(citiesWithStores().filter((c) => c.stores.length > 1).map((c) => `${c.stateSlug}/${c.slug}`));
      expect([places.regions.length, places.cities.length]).toEqual([32, 26]);
      for (const p of [...places.regions, ...places.cities]) {
        expect(p.path.startsWith(`/${s.slug}/`), p.path).toBe(true);
        expect(publicRouteCheck(p.path), p.path).toBeNull();
        expect(p.stores.length, p.path).toBeGreaterThan(1);
      }
    }
    // A version has its country page and nothing below it.
    const silver = gearTimesSubject("apple-homeview-tabletop-silver-restock-times")!;
    expect(gearTimesPlaces(silver, "us")).toEqual({ regions: [], cities: [] });
    expect(publicRouteCheck("/apple-homeview-tabletop-silver-restock-times")).toBeNull();
    expect(publicRouteCheck("/apple-homeview-tabletop-silver-restock-times/ohio")).toEqual({ notFound: true });
    const ultra = gearTimesSubject("mac-studio-m5-ultra-restock-times")!;
    expect(gearTimesPlaces(ultra, "us")).toEqual({ regions: [], cities: [] });
    expect(publicRouteCheck("/mac-studio-m5-ultra-restock-times")).toBeNull();
    expect(publicRouteCheck("/mac-studio-m5-ultra-restock-times/ohio")).toEqual({ notFound: true });
  });

  it("sends every other place URL to the page that answers it, in one step, and unknown ones to a real 404", () => {
    for (const s of [HV, TV, MS]) {
      for (const st of statesWithStores()) {
        const r = gearTimesTarget(s, "us", st.slug)!;
        const check = publicRouteCheck(`/${s.slug}/${st.slug}`, "?x=1");
        if ("page" in r) { expect(check).toBeNull(); continue; }
        // A one-store state: the product's own page at that store. A one-city state: the city's restock-times page.
        expect(check).toEqual({ redirect: `${r.redirect}?x=1` });
        expect(r.redirect.startsWith(`/stock/${s.productSlug}/${st.slug}/`) || r.redirect.startsWith(`/${s.slug}/${st.slug}/`), r.redirect).toBe(true);
        expect(publicRouteCheck(r.redirect), r.redirect).toBeNull();
      }
      for (const c of citiesWithStores()) {
        const r = gearTimesTarget(s, "us", c.stateSlug, c.slug)!;
        if (c.stores.length > 1) { expect("page" in r, c.slug).toBe(true); continue; }
        expect(r).toEqual({ redirect: productPath(us.productBySlug(s.productSlug)!, storePlace(c.stores[0])) });
        expect(publicRouteCheck((r as { redirect: string }).redirect)).toBeNull();
      }
      expect(publicRouteCheck(`/${s.slug}/atlantis`)).toEqual({ notFound: true });
      expect(publicRouteCheck(`/${s.slug}/ohio/atlantis`)).toEqual({ notFound: true });
      expect(publicRouteCheck(`/${s.slug}/ohio/columbus/easton-town-center`)).toEqual({ notFound: true });
    }
  });

  it("exists abroad only where Apple sells the product, in the English tree and in the country's own languages", () => {
    expect(publicRouteCheck("/uk/apple-homeview-tabletop-restock-times")).toBeNull();
    expect(publicRouteCheck("/fr-ca/apple-homeview-wall-mounted-space-gray-restock-times")).toBeNull();
    expect(publicRouteCheck("/jp/apple-homeview-tabletop-restock-times")).toEqual({ notFound: true });
    expect(publicRouteCheck("/ja-jp/apple-homeview-restock-times")).toEqual({ notFound: true });
    expect(publicRouteCheck("/ja-jp/apple-tv-4k-restock-times")).toBeNull();
    expect(publicRouteCheck("/uk/apple-homeview-tabletop-restock-times/england")).toEqual({ notFound: true });
    // The Mac Studio: every country, its languages, and its two chips; a chip has no place pages.
    expect(publicRouteCheck("/ja-jp/mac-studio-restock-times")).toBeNull();
    expect(publicRouteCheck("/de-de/mac-studio-m5-max-restock-times")).toBeNull();
    expect(publicRouteCheck("/tr/mac-studio-m5-ultra-restock-times")).toBeNull();
    expect(publicRouteCheck("/uk/mac-studio-m5-ultra-restock-times/england")).toEqual({ notFound: true });
    for (const cc of ALL_CODES.filter((k) => k !== "us")) {
      for (const s of [HV, TV, MS]) {
        const places = gearTimesPlaces(s, cc);
        if (!gearTimesCountries(s).includes(cc)) { expect(places).toEqual({ regions: [], cities: [] }); continue; }
        for (const p of [...places.regions, ...places.cities]) {
          expect(publicRouteCheck(p.path), p.path).toBeNull();
          for (const l of NATIVE_LOCALES.filter((x) => x.cc === cc)) expect(publicRouteCheck(pathInLocale(p.path, l)), `${l.id} ${p.path}`).toBeNull();
        }
        // Every region and city of the country resolves: its own page, or one 308 to a page (kept in the language).
        for (const st of statesWithStores(cc)) {
          const r = gearTimesTarget(s, cc, st.slug);
          if (r && "redirect" in r) {
            expect(publicRouteCheck(r.redirect), r.redirect).toBeNull();
            for (const l of NATIVE_LOCALES.filter((x) => x.cc === cc)) expect(publicRouteCheck(pathInLocale(gearTimesPath(s, cc, [st.slug]), l))).toEqual({ redirect: pathInLocale(r.redirect, l) });
          }
        }
      }
    }
  });

  it("finds, for any page of the stock tree, the restock-times page that covers it", () => {
    const model = us.productBySlug("apple-homeview")!;
    const silver = us.productBySlug("apple-homeview-tabletop-silver")!;
    const ohio = us.resolvePlace(["ohio"]) as Place;
    expect(gearTimesHrefFor(model, us.root)).toBe("/apple-homeview-restock-times");
    expect(gearTimesHrefFor(model, ohio)).toBe("/apple-homeview-restock-times/ohio");
    // A store: its city's page where the city has one, else its state's, else the country's.
    const big = citiesWithStores().find((c) => c.stores.length > 1 && hasStatePage(c.state))!;
    expect(gearTimesHrefFor(model, storePlace(big.stores[0]))).toBe(`/apple-homeview-restock-times/${big.stateSlug}/${big.slug}`);
    const lone = citiesWithStores().find((c) => c.stores.length === 1 && hasStatePage(c.state))!;
    expect(gearTimesHrefFor(model, storePlace(lone.stores[0]))).toBe(`/apple-homeview-restock-times/${lone.stateSlug}`);
    const onlyStore = statesWithStores().find((s) => citiesWithStores().filter((c) => c.stateSlug === s.slug).reduce((a, c) => a + c.stores.length, 0) === 1)!;
    const there = citiesWithStores().find((c) => c.stateSlug === onlyStore.slug)!.stores[0];
    expect(gearTimesHrefFor(model, storePlace(there))).toBe("/apple-homeview-restock-times");
    // A version: its country page, at every level.
    expect(gearTimesHrefFor(silver, ohio)).toBe("/apple-homeview-tabletop-silver-restock-times");
    expect(gearTimesHrefFor(treeOf("uk").productBySlug("apple-homeview-tabletop-silver")!, treeOf("uk").root)).toBe("/uk/apple-homeview-tabletop-silver-restock-times");
    expect(gearTimesHrefFor(treeOf("jp").productBySlug("apple-tv-4k")!, treeOf("jp").root)).toBe("/jp/apple-tv-4k-restock-times");
    // The Mac Studio: its place pages for the model, a chip's country page at every level.
    expect(gearTimesHrefFor(us.productBySlug("mac-studio")!, ohio)).toBe("/mac-studio-restock-times/ohio");
    expect(gearTimesHrefFor(us.productBySlug("mac-studio-m5-ultra")!, ohio)).toBe("/mac-studio-m5-ultra-restock-times");
    expect(gearTimesHrefFor(treeOf("jp").productBySlug("mac-studio-m5-max")!, treeOf("jp").root)).toBe("/jp/mac-studio-m5-max-restock-times");
    // A phone has no such page.
    expect(gearTimesHrefFor(us.productBySlug("iphone-duo")!, ohio)).toBeNull();
  });
});

/* ---------------------------------------------------------------- the page, from fixtures */

const ohio = us.resolvePlace(["ohio"]) as Place;
const oh = ohio.stores;
const hv = partNumbersFor("homeview");
const tv = partNumbersFor("apple-tv-4k");
const cfg = (p: string) => { const i = itemFor(p, "us")!; return `${i.storage} ${i.color}`; };
const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 10, h, m)).toISOString();
const NOW = new Date(Date.UTC(2026, 11, 10, 15, 22, 30)); // 10:22 AM Eastern, Dec 10
const SINCE = "2026-12-06";
const noSell: Sellouts = { summary: { n: 0, medianSec: null, within30: 0, within60: 0, within120: 0, fastestSec: null, days: 30 }, byModel: {}, recent: [] };
const hours = (m: Record<number, number>) => Array.from({ length: 24 }, (_, h) => m[h] ?? 0);
const linesFor = (stores: Store[], parts: string[], have: Record<string, string[]> = {}): StoreLine[] => stores.map((s) => ({
  store: s, available: (have[s.storeNumber] ?? []).filter((p) => parts.includes(p)).map((p) => itemFor(p, s.country ?? "us")!), tracked: parts.length,
  lastCheckedAt: new Date(NOW.getTime() - 4000).toISOString(), lastAvailableAt: null,
}));
const times = (stores: Store[], over: Partial<RestockTimes>, cc: CountryCode = "us"): RestockTimes => ({ ...emptyRestockTimes(cc, NOW, { stores }, cc === "us" ? SINCE : "2026-12-07"), ...over });
const day = (date: string, restocks: number, stores: number, peakHour: number | null) => ({ date, weekday: new Date(`${date}T12:00:00Z`).getUTCDay(), restocks, stores, peakHour, ours: true });
const STATS = { ...EMPTY_SERVICE_STATS, at: "2026-12-10T15:00:00.000Z" };
/** A city of Ohio with a restock-times page of its own, and one whose only store answers for it. */
const ohCities = citiesWithStores().filter((c) => c.state === "Ohio");
const bigCity = ohCities.find((c) => c.stores.length > 1)!;
const loneCity = ohCities.find((c) => c.stores.length === 1)!;

function data(product: Product, place: Place, t: RestockTimes, sell: Sellouts = noSell, have: Record<string, string[]> = {}): GearTimesData {
  const lines = linesFor(place.stores, product.parts, have);
  return { product, place, lines, sell, times: t, now: gearNowFrom({ stores: place.stores, lines, parts: product.parts, times: t, sell, now: NOW }) };
}
/** The Apple HomeView in Ohio: 14 restocks on 4 of 5 days, 64% between 9 and 11 AM, 12 timed listings. */
function ohioHomeView(): GearTimesData {
  const row = (c: typeof bigCity, restocks: number) => ({ name: c.name, slug: c.slug, state: "Ohio", path: "", restocks, stores: Math.min(c.stores.length, 2), storesTotal: c.stores.length, lastAt: at(14, 41), lastStore: c.stores[0].storeNumber });
  const t = times(oh, {
    n: 14, days: 4, stores: 3, byHour: hours({ 9: 6, 10: 3, 13: 2, 15: 2, 18: 1 }), peakHour: 9,
    daily: [day("2026-12-06", 4, 2, 9), day("2026-12-07", 0, 0, null), day("2026-12-08", 5, 3, 9), day("2026-12-09", 2, 1, 13), day("2026-12-10", 3, 2, 9)],
    today: day("2026-12-10", 3, 2, 9),
    latest: { storeNumber: oh[0].storeNumber, partNumber: hv[0], at: at(14, 41) },
    byPart: hv.map((p, i) => ({ partNumber: p, restocks: [6, 3, 0, 0, 5, 0][i], lastAt: [at(14, 41), at(9, 2), null, null, at(13, 2), null][i], lastStore: [6, 3, 0, 0, 5, 0][i] ? oh[i % 2].storeNumber : null })).sort((a, b) => b.restocks - a.restocks),
    topStores: [
      { storeNumber: oh[0].storeNumber, restocks: 8, days: 3, peakHour: 9, lastAt: at(14, 41) },
      { storeNumber: oh[1].storeNumber, restocks: 6, days: 2, peakHour: 9, lastAt: at(13, 2) },
      { storeNumber: oh[2].storeNumber, restocks: 0, days: 0, peakHour: null, lastAt: at(1, 0) },
    ],
    byCity: [row(bigCity, 9), row(loneCity, 5)],
    sellout: { n: 12, medianSec: 240, within2min: 0.3, within20min: 0.9, fastestSec: 20 },
  });
  return data(us.productBySlug("apple-homeview")!, ohio, t, noSell, { [oh[0].storeNumber]: [hv[0], hv[4]] });
}

const render = (d: GearTimesData, slug: string, segments: string[] = [], cc: CountryCode = "us", native?: string) => {
  LOC.loc = native ? nativeLocale(native)! : null;
  try { return renderToStaticMarkup(createElement(GearTimesView, { country: COUNTRIES[cc], subject: gearTimesSubject(slug)!, segments, d, stats: STATS })); } finally { LOC.loc = null; }
};
const strip = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<(li|p|h1|h2|h3|div|tr|section|caption)[^>]*>/g, "\n").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/[ \t]+/g, " ").replace(/ ([.,:;?)])/g, "$1").replace(/\n\s*\n+/g, "\n").trim();
const hrefs = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
const lds = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("GearTimesView — the Apple HomeView in one US state", () => {
  const html = render(ohioHomeView(), "apple-homeview-restock-times", ["ohio"]);
  const text = strip(html);
  const links = hrefs(html);

  it("asks the question in its H1 and answers it in the first sentence, with the sample and the window", () => {
    expect(html).toContain("<h1");
    expect(text).toContain("When is the Apple HomeView restocked in Ohio?");
    const answer = strip(html.match(/<p[^>]*data-answer[^>]*>([\s\S]*?)<\/p>/)![1]);
    expect(answer).toBe("64% of the 14 Apple HomeView restocks in Ohio since December 6, 2026 landed between 9 and 11 AM Eastern time; the busiest hour was 9–10 AM (6 restocks).");
    expect(text).toContain("Updated Dec 10, 10:22 AM EST · tracked since December 6, 2026");
    expect(text).toMatch(new RegExp(`In stock as of Dec 10, 10:22 AM EST: 1 of the ${oh.length} Apple Stores in Ohio lists the Apple HomeView for pickup`));
  });

  it("answers each narrower question with one sentence and one table of this place's own numbers", () => {
    for (const h2 of [
      "Is the Apple HomeView in stock in Ohio right now?", "At what time of day is the Apple HomeView restocked in Ohio?", "On which days was the Apple HomeView restocked in Ohio?",
      "Which Apple Stores in Ohio restock the Apple HomeView most often?", "Where in Ohio is the Apple HomeView restocked most often?", "Which Apple HomeView version is restocked most often in Ohio?",
      "How long does an Apple HomeView restock stay listed in Ohio?",
    ]) expect(text, h2).toContain(h2);
    // By hour: every hour with a restock, with its share of the 14.
    expect(text).toMatch(/9–10 AM 6 43%/);
    expect(text).toMatch(/6–7 PM 1 7%/);
    expect(text).toContain("Hours and dates are each store's own local time.");
    // By day: newest first, today marked as running, a day without restocks listed as such.
    expect(text).toContain("4 of the 5 days since December 6, 2026 had at least one confirmed Apple HomeView restock in Ohio.");
    expect(text).toMatch(/Thu, Dec 10 · so far 3 2 9–10 AM/);
    expect(text).toMatch(/Mon, Dec 7 0 0 –/);
    // By store: the stores with a restock, most first, each linked to the product's own page at that store.
    expect(text).toContain(`${appleName(oh[0])} has the most confirmed Apple HomeView restocks in Ohio: 8 of 14.`);
    expect(links).toContain(productPath(us.productBySlug("apple-homeview")!, storePlace(oh[0])));
    expect(text).not.toContain(`${appleName(oh[2])} `); // no restock there: not in the table
    // By city: a city with a page of its own links to it, a one-store city to the product's page at its store.
    expect(text).toContain(`${bigCity.name} has the most confirmed Apple HomeView restocks in Ohio: 9 of 14.`);
    expect(links).toContain(`/apple-homeview-restock-times/ohio/${bigCity.slug}`);
    expect(links).toContain(productPath(us.productBySlug("apple-homeview")!, storePlace(loneCity.stores[0])));
    // By version: all six, each with its own restock-times page, its share and the stores listing it now.
    expect(text).toContain(`The ${cfg(hv[0])} is the most restocked Apple HomeView version in Ohio: 6 of 14 restocks (43%) since December 6, 2026.`);
    for (const p of hv) expect(links, p).toContain(`/${us.productFor("homeview", itemFor(p, "us")!.storage, itemFor(p, "us")!.color).slug}-restock-times`);
    expect(text).toMatch(new RegExp(`${cfg(hv[0])} 6 43% Dec 10, 9:41 AM EST 1 / ${oh.length}`));
    expect(text).toMatch(new RegExp(`${cfg(hv[2])} 0 0% – 0 / ${oh.length}`));
    // How long: the median with its sample.
    expect(text).toContain("The median Apple HomeView listing in Ohio lasted about 4 minutes on Apple's pickup page (12 timed listings since December 6, 2026).");
  });

  it("links to the same question elsewhere, for each version and for the other product — and to no iPhone or /stores page", () => {
    expect(links).toContain("/apple-homeview-restock-times");
    expect(links).toContain("/apple-tv-4k-restock-times/ohio");
    expect(links).toContain("/stock/apple-homeview/ohio");
    expect(links).toContain("/apple-homeview-tabletop-restock-times");
    expect(links).toContain("/apple-homeview-wall-mounted-restock-times");
    expect(links).toContain("/which-apple-homeview-restocks-most");
    for (const n of us.neighborRegions("Ohio")) if (hasStatePage(n.state!)) expect(links, n.state).toContain(`/apple-homeview-restock-times/${n.stateSlug}`);
    const inner = links.filter((h) => h.startsWith("/"));
    expect(inner.filter((h) => h.startsWith("/stores") || h.includes("iphone"))).toEqual([]);
    for (const h of inner) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
    // The other product is named once, in the link to its own page for this place; a phone never.
    expect(text).not.toContain("iPhone");
    expect(text.match(/Apple TV 4K/g)).toHaveLength(1);
    expect(text).toContain("Apple TV 4K restock times in Ohio");
  });

  it("carries one WebPage, one Dataset, the breadcrumb and five questions as structured data", () => {
    const all = lds(html);
    const graph = all.find((x) => x["@graph"])!["@graph"] as Record<string, unknown>[];
    const page = graph.find((x) => x["@type"] === "WebPage")!;
    const set = graph.find((x) => x["@type"] === "Dataset")!;
    expect(page.url).toBe("https://pickupchecker.com/apple-homeview-restock-times/ohio");
    expect(page.name).toBe("When Is the Apple HomeView Restocked in Ohio? Hour by Hour");
    expect(page.dateModified).toBe(new Date(NOW.getTime() - 4000).toISOString());
    expect(set.name).toBe("Apple HomeView restock times at Apple Stores in Ohio");
    expect(String(set.description)).toContain("PickupChecker has confirmed 14 Apple HomeView restocks at the");
    expect(set.temporalCoverage).toBe("2026-12-06/..");
    expect((html.match(/"@type":"WebPage"/g) ?? []).length).toBe(1);
    expect((html.match(/"@type":"Dataset"/g) ?? []).length).toBe(1);
    const crumbs = all.find((x) => x["@type"] === "BreadcrumbList")!.itemListElement as { name: string; item?: string }[];
    expect(crumbs.map((c) => c.name)).toEqual(["Apple HomeView", "Restock times", "Ohio"]);
    expect(crumbs[1].item).toBe("https://pickupchecker.com/apple-homeview-restock-times");
    const faq = all.find((x) => x["@type"] === "FAQPage")!.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(faq.map((q) => q.name)).toEqual([
      "Is there a fixed Apple HomeView restock schedule in Ohio?", "What time should I check for the Apple HomeView in Ohio?", "Since when has the Apple HomeView been tracked in Ohio?",
      "How is an Apple HomeView restock counted?", "Can I get an alert when the Apple HomeView is restocked in Ohio?",
    ]);
    expect(faq[0].acceptedAnswer.text).toContain("No: Apple publishes no restock schedule for its stores. PickupChecker has confirmed 14 Apple HomeView restocks");
    expect(faq[1].acceptedAnswer.text).toContain("between 9 and 11 AM Eastern time: that window has carried 64% of the restocks so far");
    for (const q of faq) expect(q.acceptedAnswer.text).not.toMatch(/refund|undefined|\[object/);
  });
});

describe("GearTimesView — before there is enough to say", () => {
  const tvProduct = us.productBySlug("apple-tv-4k")!;
  it("says there is no restock yet, once per question that still has an answer, and shows no empty table", () => {
    const html = render(data(tvProduct, ohio, times(oh, {})), "apple-tv-4k-restock-times", ["ohio"]);
    const text = strip(html);
    expect(strip(html.match(/<p[^>]*data-answer[^>]*>([\s\S]*?)<\/p>/)![1])).toBe("No confirmed Apple TV 4K restock in Ohio since tracking began on December 6, 2026.");
    expect(text).toContain("At what time of day is the Apple TV 4K restocked in Ohio?");
    for (const gone of ["On which days was", "Which Apple Stores in Ohio restock", "Where in Ohio is", "version is restocked most often"]) expect(text, gone).not.toContain(gone);
    expect(html).not.toContain("<table");
    expect(text).toContain("No Apple TV 4K listing in Ohio has been timed from restock to sell-out yet; PickupChecker states a median from 10 timed listings.");
    expect(text).toContain("There is no usual hour in Ohio yet: PickupChecker names one only from 5 restocks on 3 different days.");
    expect(text).toMatch(new RegExp(`Not in stock as of Dec 10, 10:22 AM EST: none of the ${oh.length} Apple Stores in Ohio lists the Apple TV 4K for pickup\\.`));
  });
  it("with a few restocks, says why no usual hour is named, and still shows the hours it has", () => {
    const t = times(oh, { n: 2, days: 1, stores: 1, byHour: hours({ 9: 2 }), daily: [day("2026-12-09", 0, 0, null), day("2026-12-10", 2, 1, 9)], today: day("2026-12-10", 2, 1, 9), byPart: [{ partNumber: tv[0], restocks: 2, lastAt: at(14, 2), lastStore: oh[0].storeNumber }], topStores: [{ storeNumber: oh[0].storeNumber, restocks: 2, days: 1, peakHour: 9, lastAt: at(14, 2) }], latest: { storeNumber: oh[0].storeNumber, partNumber: tv[0], at: at(14, 2) } });
    const html = render(data(tvProduct, ohio, t), "apple-tv-4k-restock-times", ["ohio"]);
    const text = strip(html);
    expect(strip(html.match(/<p[^>]*data-answer[^>]*>([\s\S]*?)<\/p>/)![1])).toBe("2 confirmed Apple TV 4K restocks in Ohio on one day are too few to name a usual hour yet: PickupChecker waits for 5 restocks on 3 different days.");
    expect(text).toMatch(/9–10 AM 2 100%/);
    expect(text).not.toContain("median Apple TV 4K listing");
    expect(text).not.toContain("version is restocked most often"); // one version: no version table
  });
});

describe("GearTimesView — one version, country-wide", () => {
  it("names the version everywhere, has no version table of its own, and links to its siblings and its model", () => {
    const silver = us.productBySlug("apple-homeview-tabletop-silver")!;
    const part = silver.parts[0];
    const t = times(us.root.stores, { n: 3, days: 2, stores: 2, byHour: hours({ 9: 2, 14: 1 }), daily: [day("2026-12-09", 1, 1, 14), day("2026-12-10", 2, 1, 9)], today: day("2026-12-10", 2, 1, 9), byPart: [{ partNumber: part, restocks: 3, lastAt: at(14, 2), lastStore: oh[0].storeNumber }], topStores: [{ storeNumber: oh[0].storeNumber, restocks: 3, days: 2, peakHour: 9, lastAt: at(14, 2) }], byRegion: [] });
    const html = render(data(silver, us.root, t), "apple-homeview-tabletop-silver-restock-times");
    const text = strip(html);
    const links = hrefs(html);
    expect(text).toContain("When is the Apple HomeView Tabletop Silver restocked in the US?");
    expect(text).not.toContain("version is restocked most often");
    expect(links).toContain("/apple-homeview-restock-times");
    expect(links).toContain("/apple-homeview-tabletop-starlight-restock-times");
    expect(links).not.toContain("/apple-homeview-tabletop-silver-restock-times");
    expect(links).toContain("/stock/apple-homeview-tabletop-silver");
    const crumbs = lds(html).find((x) => x["@type"] === "BreadcrumbList")!.itemListElement as { name: string }[];
    expect(crumbs.map((c) => c.name)).toEqual(["Apple HomeView", "Restock times", "Tabletop Silver"]);
    for (const h of links.filter((x) => x.startsWith("/"))) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
  });
});

describe("GearTimesView — another country, in English and in its own language", () => {
  const ca = treeOf("ca");
  const ontario = ca.resolvePlace(["ontario"]) as Place;
  const on = ontario.stores;
  const model = ca.productBySlug("apple-homeview")!;
  const p0 = model.parts[0];
  const fixture = () => {
    const t = times(on, {
      n: 6, days: 3, stores: 2, byHour: hours({ 9: 4, 10: 1, 16: 1 }), peakHour: 9,
      daily: [day("2026-12-07", 2, 1, 9), day("2026-12-08", 0, 0, null), day("2026-12-09", 2, 2, 9), day("2026-12-10", 2, 1, 9)], today: day("2026-12-10", 2, 1, 9),
      latest: { storeNumber: on[0].storeNumber, partNumber: p0, at: at(14, 41) },
      byPart: model.parts.map((p, i) => ({ partNumber: p, restocks: i === 0 ? 6 : 0, lastAt: i === 0 ? at(14, 41) : null, lastStore: i === 0 ? on[0].storeNumber : null })),
      topStores: [{ storeNumber: on[0].storeNumber, restocks: 6, days: 3, peakHour: 9, lastAt: at(14, 41) }],
      byCity: [],
    }, "ca");
    const lines = linesFor(on, model.parts);
    return { product: model, place: ontario, lines, sell: noSell, times: t, now: gearNowFrom({ stores: on, lines, parts: model.parts, times: t, sell: noSell, now: NOW }) } as GearTimesData;
  };

  it("the English page of a Canadian province links inside /ca, to the country's English question pages too", () => {
    const html = render(fixture(), "apple-homeview-restock-times", ["ontario"], "ca");
    const text = strip(html);
    const links = hrefs(html).filter((h) => h.startsWith("/"));
    expect(text).toContain("When is the Apple HomeView restocked in Ontario?");
    expect(links).toContain("/ca/apple-homeview-restock-times");
    expect(links).toContain("/ca/stock/apple-homeview/ontario");
    expect(links).toContain("/ca/apple-tv-4k-restock-times/ontario");
    expect(links).toContain("/ca/which-apple-homeview-restocks-most");
    expect(links).toContain("/ca/apple-homeview-tabletop-restock-times");
    expect(links.filter((h) => !h.startsWith("/ca/") && !h.startsWith("/ca?") && !h.startsWith("/?") && h !== "/ca" && !h.startsWith("/how-it-works"))).toEqual([]);
    for (const h of links) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
    const page = (lds(html).find((x) => x["@graph"])!["@graph"] as Record<string, unknown>[]).find((x) => x["@type"] === "WebPage")!;
    expect(page.url).toBe("https://pickupchecker.com/ca/apple-homeview-restock-times/ontario");
    expect(page.inLanguage).toBeUndefined();
  });

  it("the French page says everything in French, links inside /fr-ca only, and never to an English-only page", () => {
    const html = render(fixture(), "apple-homeview-restock-times", ["ontario"], "ca", "fr-ca");
    const text = strip(html);
    const links = hrefs(html).filter((h) => h.startsWith("/"));
    expect(text).toContain(dict("fr-CA").modules.gearTimes.h1("Apple HomeView", dict("fr-CA").views.product.inPlace("Ontario", "state")));
    expect(text).not.toMatch(/restocked|Key facts|Updated|How long|Right now|Time of day|undefined|\[object/);
    expect(links).toContain("/fr-ca/apple-homeview-restock-times");
    expect(links).toContain("/fr-ca/stock/apple-homeview/ontario");
    expect(links).toContain("/fr-ca/apple-tv-4k-restock-times/ontario");
    expect(links).toContain("/fr-ca/apple-homeview-tabletop-restock-times");
    expect(links.some((h) => h.includes("which-apple-homeview-restocks-most"))).toBe(false);
    expect(links.filter((h) => h.startsWith("/ca/") || h === "/ca")).toEqual([]);
    for (const h of links) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
    const graph = lds(html).find((x) => x["@graph"])!["@graph"] as Record<string, unknown>[];
    expect(graph.find((x) => x["@type"] === "WebPage")!.url).toBe("https://pickupchecker.com/fr-ca/apple-homeview-restock-times/ontario");
    expect(graph.find((x) => x["@type"] === "WebPage")!.inLanguage).toBe("fr-CA");
    expect(graph.find((x) => x["@type"] === "Dataset")!.inLanguage).toBe("fr-CA");
  });

  it("the Japanese page of the Apple TV 4K country-wide: a native page that the English tree answers with another template", () => {
    const jp = treeOf("jp");
    const tvp = jp.productBySlug("apple-tv-4k")!;
    const st = jp.root.stores;
    const t = times(st, { n: 3, days: 2, stores: 2, byHour: hours({ 10: 2, 15: 1 }), daily: [day("2026-12-09", 1, 1, 15), day("2026-12-10", 2, 1, 10)], today: day("2026-12-10", 2, 1, 10), latest: { storeNumber: st[0].storeNumber, partNumber: tvp.parts[0], at: at(1, 41) }, byPart: [{ partNumber: tvp.parts[0], restocks: 3, lastAt: at(1, 41), lastStore: st[0].storeNumber }], topStores: [{ storeNumber: st[0].storeNumber, restocks: 2, days: 2, peakHour: 10, lastAt: at(1, 41) }, { storeNumber: st[1].storeNumber, restocks: 1, days: 1, peakHour: 15, lastAt: at(0, 10) }], byRegion: [] }, "jp");
    const lines = linesFor(st, tvp.parts);
    const d = { product: tvp, place: jp.root, lines, sell: noSell, times: t, now: gearNowFrom({ stores: st, lines, parts: tvp.parts, times: t, sell: noSell, now: NOW }) } as GearTimesData;
    const html = render(d, "apple-tv-4k-restock-times", [], "jp", "ja-jp");
    const text = strip(html);
    const links = hrefs(html).filter((h) => h.startsWith("/"));
    expect(text).toContain("Apple TV 4K");
    expect(text).not.toMatch(/restocked|Key facts|Updated|How long|Right now|undefined|\[object/);
    expect(links.filter((h) => h.startsWith("/jp/") || h === "/jp")).toEqual([]);
    // Other countries only where they have a version in the same language: from Japanese, none.
    expect(links.filter((h) => !h.startsWith("/ja-jp") && !h.startsWith("/how-it-works"))).toEqual([]);
    expect(links.some((h) => h.startsWith("/ja-jp/apple-tv-4k-restock-times/"))).toBe(true); // its regions
    expect(links).toContain("/ja-jp/stock/apple-tv-4k");
    for (const h of links) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
  });
});

describe("GearTimesView — the Mac Studio: two chips, one finish", () => {
  const studio = us.productBySlug("mac-studio")!;
  const [max, ultra] = partNumbersFor("mac-studio");
  const LATER = new Date(Date.UTC(2026, 11, 16, 15, 22, 30)); // 10:22 AM Eastern, Dec 16
  const on = (d: number, h: number, m = 0) => new Date(Date.UTC(2026, 11, d, h, m)).toISOString();
  const build = (product: Product, place: Place, over: Partial<RestockTimes>, have: Record<string, string[]> = {}): GearTimesData => {
    const t: RestockTimes = { ...emptyRestockTimes("us", LATER, { stores: place.stores }, "2026-12-12"), ...over };
    const lines = linesFor(place.stores, product.parts, have).map((l) => ({ ...l, lastCheckedAt: new Date(LATER.getTime() - 4000).toISOString() }));
    return { product, place, lines, sell: noSell, times: t, now: gearNowFrom({ stores: place.stores, lines, parts: product.parts, times: t, sell: noSell, now: LATER }) };
  };
  const ohioStudio = () => build(studio, ohio, {
    n: 10, days: 4, stores: 2, byHour: hours({ 10: 6, 11: 2, 15: 2 }), peakHour: 10,
    daily: [day("2026-12-12", 2, 1, 10), day("2026-12-13", 3, 2, 10), day("2026-12-14", 0, 0, null), day("2026-12-15", 3, 2, 10), day("2026-12-16", 2, 1, 10)],
    today: day("2026-12-16", 2, 1, 10),
    latest: { storeNumber: oh[0].storeNumber, partNumber: max, at: on(16, 15, 5) },
    byPart: [{ partNumber: max, restocks: 8, lastAt: on(16, 15, 5), lastStore: oh[0].storeNumber }, { partNumber: ultra, restocks: 2, lastAt: on(13, 16, 12), lastStore: oh[1].storeNumber }],
    topStores: [
      { storeNumber: oh[0].storeNumber, restocks: 7, days: 4, peakHour: 10, lastAt: on(16, 15, 5) },
      { storeNumber: oh[1].storeNumber, restocks: 3, days: 2, peakHour: 10, lastAt: on(15, 15, 40) },
    ],
  }, { [oh[0].storeNumber]: [max], [oh[1].storeNumber]: [max, ultra] });

  it("answers for the Mac Studio in a state from its own start date, and names its versions by chip alone", () => {
    const html = render(ohioStudio(), "mac-studio-restock-times", ["ohio"]);
    const text = strip(html);
    const links = hrefs(html);
    expect(text).toContain("When is the Mac Studio restocked in Ohio?");
    const answer = strip(html.match(/<p[^>]*data-answer[^>]*>([\s\S]*?)<\/p>/)![1]);
    expect(answer).toBe("80% of the 10 Mac Studio restocks in Ohio since December 12, 2026 landed between 10 AM and noon Eastern time; the busiest hour was 10–11 AM (6 restocks).");
    expect(text).toContain("tracked since December 12, 2026");
    expect(text).toMatch(new RegExp(`In stock as of Dec 16, 10:22 AM EST: 2 of the ${oh.length} Apple Stores in Ohio list the Mac Studio for pickup`));
    // The two chips, each with its own restock-times page; never "M5 Max Silver" (there is one finish).
    expect(text).toContain("Which Mac Studio version is restocked most often in Ohio?");
    expect(text).toContain("The M5 Max is the most restocked Mac Studio version in Ohio: 8 of 10 restocks (80%) since December 12, 2026.");
    expect(text).toMatch(new RegExp(`M5 Max 8 80% Dec 16, 10:05 AM EST 2 / ${oh.length}`));
    expect(text).toMatch(new RegExp(`M5 Ultra 2 20% Dec 13, 11:12 AM EST 1 / ${oh.length}`));
    expect(text).not.toMatch(/M5 (Max|Ultra) Silver/);
    expect(text).toContain("How long does a Mac Studio restock stay listed in Ohio?");
    expect(links).toContain("/mac-studio-m5-max-restock-times");
    expect(links).toContain("/mac-studio-m5-ultra-restock-times");
    expect(links).toContain("/mac-studio-restock-times");
    expect(links).toContain("/stock/mac-studio/ohio");
    expect(links).toContain("/which-mac-studio-restocks-most");
    expect(links).toContain("/where-to-buy-mac-studio");
    expect(links).toContain(productPath(studio, storePlace(oh[0])));
    // The other two products once each, in the link to their own page for this place; a phone never.
    expect(links).toContain("/apple-homeview-restock-times/ohio");
    expect(links).toContain("/apple-tv-4k-restock-times/ohio");
    expect(text.match(/Apple HomeView/g)).toHaveLength(1);
    expect(text.match(/Apple TV 4K/g)).toHaveLength(1);
    expect(text).not.toContain("iPhone");
    for (const h of links.filter((x) => x.startsWith("/"))) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
    const all = lds(html);
    const graph = all.find((x) => x["@graph"])!["@graph"] as Record<string, unknown>[];
    expect(graph.find((x) => x["@type"] === "WebPage")!.name).toBe("When Is the Mac Studio Restocked in Ohio? Hour by Hour");
    expect(graph.find((x) => x["@type"] === "Dataset")!.temporalCoverage).toBe("2026-12-12/..");
    const faq = all.find((x) => x["@type"] === "FAQPage")!.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(faq.map((q) => q.name)).toEqual([
      "Is there a fixed Mac Studio restock schedule in Ohio?", "What time should I check for the Mac Studio in Ohio?", "Since when has the Mac Studio been tracked in Ohio?",
      "How is a Mac Studio restock counted?", "Can I get an alert when the Mac Studio is restocked in Ohio?",
    ]);
    for (const q of faq) expect(q.acceptedAnswer.text).not.toMatch(/refund|undefined|\[object/);
    // Apple's own buy page for the Mac Studio is the page's first source.
    expect(html).toContain("https://www.apple.com/shop/buy-mac/mac-studio");
  });

  it("a chip's page is the configuration's page: country-wide, no version table, its sibling and its model linked", () => {
    const chip = us.productBySlug("mac-studio-m5-ultra")!;
    const html = render(build(chip, us.root, {
      n: 3, days: 2, stores: 2, byHour: hours({ 10: 2, 15: 1 }), daily: [day("2026-12-15", 1, 1, 15), day("2026-12-16", 2, 1, 10)], today: day("2026-12-16", 2, 1, 10),
      byPart: [{ partNumber: ultra, restocks: 3, lastAt: on(16, 15, 5), lastStore: oh[0].storeNumber }],
      topStores: [{ storeNumber: oh[0].storeNumber, restocks: 3, days: 2, peakHour: 10, lastAt: on(16, 15, 5) }],
    }), "mac-studio-m5-ultra-restock-times");
    const text = strip(html);
    const links = hrefs(html);
    expect(text).toContain("When is the Mac Studio M5 Ultra restocked in the US?");
    expect(text).not.toContain("version is restocked most often");
    expect(text).not.toMatch(/M5 Ultra Silver|M5 Max Silver/);
    expect(links).toContain("/mac-studio-restock-times");
    expect(links).toContain("/mac-studio-m5-max-restock-times");
    expect(links).not.toContain("/mac-studio-m5-ultra-restock-times");
    expect(links).toContain("/stock/mac-studio-m5-ultra");
    const crumbs = lds(html).find((x) => x["@type"] === "BreadcrumbList")!.itemListElement as { name: string }[];
    expect(crumbs.map((c) => c.name)).toEqual(["Mac Studio", "Restock times", "M5 Ultra"]);
    for (const h of links.filter((x) => x.startsWith("/"))) expect(publicRouteCheck(h.split(/[?#]/)[0]), h).toBeNull();
  });

  it("abroad: every country has the page in English and in its languages, each with the country's own start date and money-free copy", async () => {
    for (const id of ["ja-jp", "de-de", "fr-fr", "ko-kr", "ar-ae", "tr-tr", "es-mx", "zh-tw", "it-it", "nl-nl", "sv-se", "es-es", "zh-hk"]) {
      const l = nativeLocale(id)!;
      const tree = treeOf(l.cc);
      const p = tree.productBySlug("mac-studio")!;
      const st = tree.root.stores;
      const t: RestockTimes = { ...emptyRestockTimes(l.cc, LATER, { stores: st }, "2026-12-12"), n: 3, days: 2, stores: 1, byHour: hours({ 10: 2, 15: 1 }), daily: [day("2026-12-15", 1, 1, 15), day("2026-12-16", 2, 1, 10)], today: day("2026-12-16", 2, 1, 10), latest: { storeNumber: st[0].storeNumber, partNumber: p.parts[0], at: on(16, 1, 41) }, byPart: p.parts.map((x, i) => ({ partNumber: x, restocks: i === 0 ? 3 : 0, lastAt: i === 0 ? on(16, 1, 41) : null, lastStore: i === 0 ? st[0].storeNumber : null })), topStores: [{ storeNumber: st[0].storeNumber, restocks: 3, days: 2, peakHour: 10, lastAt: on(16, 1, 41) }] };
      const lines = linesFor(st, p.parts);
      const d = { product: p, place: tree.root, lines, sell: noSell, times: t, now: gearNowFrom({ stores: st, lines, parts: p.parts, times: t, sell: noSell, now: LATER }) } as GearTimesData;
      const html = render(d, "mac-studio-restock-times", [], l.cc, id);
      const text = strip(html);
      const links = hrefs(html).filter((h) => h.startsWith("/"));
      expect(text, id).toContain("Mac Studio");
      expect(text, id).toContain("M5 Ultra");
      expect(text, id).not.toMatch(/restocked|Key facts|Updated|How long|Right now|undefined|\[object|M5 (Max|Ultra) Silver/);
      expect(links, id).toContain(`/${id}/stock/mac-studio`);
      expect(links, id).toContain(`/${id}/mac-studio-m5-max-restock-times`);
      expect(links.some((h) => h.includes("which-mac-studio-restocks-most")), id).toBe(false);
      for (const h of links) expect(publicRouteCheck(h.split(/[?#]/)[0]), `${id} ${h}`).toBeNull();
      const m = await gearTimesMetadata(COUNTRIES[l.cc], MS, [], l);
      expect(m.alternates?.canonical, id).toBe(`/${id}/mac-studio-restock-times`);
    }
  });
});

describe("the head of a page", () => {
  it("is self-canonical; a place page stands alone, a country page names the same page in the other countries", async () => {
    const place = await gearTimesMetadata(COUNTRIES.us, TV, ["ohio"]);
    expect((place.title as { absolute: string }).absolute).toBe("When Is the Apple TV 4K Restocked in Ohio? Hour by Hour · PickupChecker");
    expect(place.alternates?.canonical).toBe("/apple-tv-4k-restock-times/ohio");
    expect(place.alternates?.languages).toBeUndefined();
    const silver = gearTimesSubject("apple-homeview-tabletop-silver-restock-times")!;
    const version = await gearTimesMetadata(COUNTRIES.uk, silver);
    expect(version.alternates?.canonical).toBe("/uk/apple-homeview-tabletop-silver-restock-times");
    const langs = version.alternates?.languages as Record<string, string>;
    expect(Object.values(langs).sort()).toEqual(["/apple-homeview-tabletop-silver-restock-times", "/apple-homeview-tabletop-silver-restock-times", "/au/apple-homeview-tabletop-silver-restock-times", "/ca/apple-homeview-tabletop-silver-restock-times", "/sg/apple-homeview-tabletop-silver-restock-times", "/uk/apple-homeview-tabletop-silver-restock-times"]);
    expect(langs["x-default"]).toBe("/apple-homeview-tabletop-silver-restock-times");
    // A long name falls back to the bare question rather than being cut.
    expect((version.title as { absolute: string }).absolute).toBe("When Is the Apple HomeView Tabletop Silver Restocked in the UK? · PickupChecker");
    // Native versions form their own cluster, each at its own URL.
    const ja = await gearTimesMetadata(COUNTRIES.jp, TV, [], nativeLocale("ja-jp")!);
    expect(ja.alternates?.canonical).toBe("/ja-jp/apple-tv-4k-restock-times");
    const native = ja.alternates?.languages as Record<string, string>;
    expect(native["ja-JP"]).toBe("/ja-jp/apple-tv-4k-restock-times");
    expect(native["de-DE"]).toBe("/de-de/apple-tv-4k-restock-times");
    expect(native["x-default"]).toBeUndefined();
    expect(Object.keys(native)).toHaveLength(NATIVE_LOCALES.length);
    expect(String((ja.title as { absolute: string }).absolute)).toContain("Apple TV 4K");
    expect(String(ja.description)).toContain("Apple TV 4K");
    // No page, no head.
    expect(await gearTimesMetadata(COUNTRIES.jp, HV)).toEqual({});
  });

  it("gives every page of a country its own title, in every language version: a region named like a city says what it is", async () => {
    const rome = await gearTimesMetadata(COUNTRIES.it, TV, ["rome"]);
    const romeCity = await gearTimesMetadata(COUNTRIES.it, TV, ["rome", "rome"]);
    expect((rome.title as { absolute: string }).absolute).toBe("When Is the Apple TV 4K Restocked in Rome (province)? · PickupChecker");
    expect((romeCity.title as { absolute: string }).absolute).toBe("When Is the Apple TV 4K Restocked in Rome? Hour by Hour · PickupChecker");
    expect(String((await gearTimesMetadata(COUNTRIES.es, TV, ["madrid"], nativeLocale("es-es")!)).title && ((await gearTimesMetadata(COUNTRIES.es, TV, ["madrid"], nativeLocale("es-es")!)).title as { absolute: string }).absolute)).toContain("Madrid (provincia)");
    for (const s of GEAR_TIMES_SUBJECTS) {
      for (const cc of gearTimesCountries(s)) {
        const places = gearTimesPlaces(s, cc);
        for (const loc of localesOf(cc)) {
          const seen = new Map<string, string>();
          for (const segments of [[], ...places.regions.map((p) => [p.regionSlug]), ...places.cities.map((p) => [p.regionSlug, p.citySlug!])]) {
            const m = await gearTimesMetadata(COUNTRIES[cc], s, segments, loc);
            const title = (m.title as { absolute: string }).absolute;
            const path = String(m.alternates?.canonical);
            expect(seen.has(title), `${loc.id}: "${title}" is the title of ${seen.get(title)} and ${path}`).toBe(false);
            seen.set(title, path);
          }
        }
      }
    }
  });
});

describe("every language has every sentence of the page", () => {
  const leaves = (o: unknown, path = ""): [string, unknown][] => (o && typeof o === "object" && !Array.isArray(o) ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k)) : [[path, o]]);
  const E = dict("en").modules.gearTimes;
  const en = leaves(E).map(([k]) => k);
  for (const lang of LANGS) {
    it(lang, () => {
      const W = dict(lang).modules.gearTimes;
      expect(leaves(W).map(([k]) => k)).toEqual(en);
      const name = "Apple HomeView", label = "LBL";
      const out: string[] = [
        W.title(name, label), W.titleShort(name, label), W.h1(name, label), W.crumb,
        W.description({ name, label, n: 0, days: 0, since: "SINCE", pct: null, range: null }),
        W.description({ name, label, n: 14, days: 4, since: "SINCE", pct: null, range: null }),
        W.description({ name, label, n: 14, days: 4, since: "SINCE", pct: "64%", range: "RANGE" }),
        textOf(W.updated("STAMP", "SINCE")),
        // (A language may wrap its functions, so the number of arguments is read from the English ones.)
        ...Object.entries(W.h2).map(([k, f]) => (E.h2[k as keyof typeof E.h2].length === 2 ? (f as (a: string, b: string) => string)(name, label) : (f as (a: string) => string)(name))),
        ...Object.values(W.nav), ...Object.values(W.head), W.soFar, W.localNote,
        textOf(W.daysLead({ days: 4, tracked: 5, name, label, since: "SINCE" })), textOf(W.daysLead({ days: 1, tracked: 1, name, label, since: "SINCE" })),
        textOf(W.most({ who: "WHO", k: 8, n: 14, name, label })),
        W.lastsTooFew({ n: 0, min: 10, name, label }), W.lastsTooFew({ n: 1, min: 10, name, label }), W.lastsTooFew({ n: 7, min: 10, name, label }),
        W.faq.scheduleQ(name, label), W.faq.scheduleA("FACT."), W.faq.whenQ(name, label), W.faq.whenA({ range: "RANGE", zone: "ZONE", pct: "64%" }), W.faq.whenNone({ label, min: 5, minDays: 3 }),
        W.faq.sinceQ(name, label), W.faq.sinceA({ since: "SINCE", min: 5, minDays: 3, medianMin: 10 }), W.faq.alertQ(name, label), W.faq.alertA(name), W.faq.countQ(name),
        W.links.live(name, label), W.links.times(name, label), W.ld.name(name, label), ...W.ld.variables,
      ];
      for (const s of out) {
        expect(typeof s, s).toBe("string");
        expect(s.trim().length, `${lang}: empty`).toBeGreaterThan(0);
        expect(s, lang).not.toMatch(/undefined|\[object|NaN|\$\{|iPhone/);
      }
      // The product and the place are named wherever the English names them.
      for (const s of [out[0], out[1], out[2], out[4], out[5], out[6]]) { expect(s, lang).toContain(name); expect(s, lang).toContain(label); }
      expect(out[6]).toContain("64%");
      expect(textOf(W.most({ who: "WHO", k: 8, n: 14, name, label }))).toContain("WHO");
      expect(W.faq.scheduleA("FACT.")).toContain("FACT.");
      expect(W.ld.variables).toHaveLength(6);
      // The headings are questions; the title fits a result line for a short place name.
      for (const q of [W.h1(name, label), W.faq.scheduleQ(name, label), W.faq.whenQ(name, label), W.faq.alertQ(name, label)]) expect(/[?？؟]\s*$/.test(q), `${lang}: ${q}`).toBe(true);
      expect(W.titleShort("Apple TV 4K", label).length, lang).toBeLessThanOrEqual(60);
      // Never a check interval of its own (the method line states them), and nothing about refunds.
      for (const s of out) expect(s, lang).not.toMatch(/\d+\s*(seconds|Sekunden|secondes|secondi|segundos|seconden|sekunder|秒|초|saniye|ثانية|ثوان)/);
      for (const s of out) expect(s.toLowerCase(), lang).not.toMatch(/refund|rembours|rimbors|reembols|erstattung|terugbetal|återbetal|返金|환불|退款|iade|استرداد/);
    });
  }
});
