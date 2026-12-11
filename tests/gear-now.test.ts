import { describe, expect, it, vi } from "vitest";

/* 2026-12-11: every page of Apple HomeView / Apple TV 4K (the model, each style, each configuration, at country,
   state, city and store level) opens with its own conclusion block (components/restocks/GearNow.tsx): the verdict, the
   evidence line, Key facts for exactly that product in exactly that place, the method line, the last restocks and a
   Dataset. Numbers are fixtures; production reads them live (lib/content/gearRestockTimes.ts). */

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@vercel/functions", () => ({ attachDatabasePool: () => undefined }));
vi.mock("@/components/ui/PendingLink", async () => {
  const { createElement } = await import("react");
  return { PendingLink: ({ children, href, className }: { children: unknown; href: string; className?: string }) => createElement("a", { href, className }, children as never) };
});
const { createElement } = await import("react");
const { renderToStaticMarkup } = await import("react-dom/server");
const { GearNowView, gearKeyFacts } = await import("@/components/restocks/GearNow");
const { textOf } = await import("@/components/restocks/DuoNow");
const { gearNowFrom } = await import("@/lib/content/gearPlaceNow");
const { gearTimesFrom } = await import("@/lib/content/gearRestockTimes");
const { emptyRestockTimes } = await import("@/lib/content/restockTimes");
const { EMPTY_SERVICE_STATS } = await import("@/lib/content/serviceStats");
const { storesOf, partNumbersFor, appleName, itemFor } = await import("@/lib/apple/catalog");
const { treeOf } = await import("@/lib/seo/tree");
const { productPath, storePlace } = await import("@/lib/seo/products");
const { gearTaxFact } = await import("@/content/gear-pages");
const { dict } = await import("@/lib/i18n/dict");
const { LANGS } = await import("@/lib/i18n/locales");
type ServiceStats = import("@/lib/content/serviceStats").ServiceStats;
type LaneStats = import("@/lib/content/serviceStats").LaneStats;
type Sellouts = import("@/lib/stock/sellouts").Sellouts;
type StoreLine = import("@/lib/seo/productData").StoreLine;
type Store = import("@/lib/apple/catalog").Store;
type RestockTimes = import("@/lib/content/restockTimes").RestockTimes;

const oh = storesOf("us").filter((s) => s.state === "Ohio");
const hv = partNumbersFor("homeview"); // 4 tabletop, then 2 wall-mounted
/** The first version as the page names it ("Tabletop Rose Pink"): Apple's own order, read from the catalogue. */
const FIRST = (() => { const i = itemFor(hv[0], "us")!; return `${i.storage} ${i.color}`; })();
const tv = partNumbersFor("apple-tv-4k");
const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 10, h, m)).toISOString();
const NOW = new Date(Date.UTC(2026, 11, 10, 15, 22, 30)); // 10:22 AM Eastern, Dec 10
const SINCE = "2026-12-06";
const noSell: Sellouts = { summary: { n: 0, medianSec: null, within30: 0, within60: 0, within120: 0, fastestSec: null, days: 30 }, byModel: {}, recent: [] };
const hours = (m: Record<number, number>) => Array.from({ length: 24 }, (_, h) => m[h] ?? 0);

/** One line per store: `have` lists the parts each store shows now; everyone answered `ago` seconds before NOW. */
function linesFor(stores: Store[], parts: string[], have: Record<string, string[]> = {}, ago: Record<string, number> = {}): StoreLine[] {
  return stores.map((s) => ({
    store: s,
    available: (have[s.storeNumber] ?? []).filter((p) => parts.includes(p)).map((p) => itemFor(p, "us")!),
    tracked: parts.length,
    lastCheckedAt: new Date(NOW.getTime() - (ago[s.storeNumber] ?? 4) * 1000).toISOString(),
    lastAvailableAt: null,
  }));
}

const times = (stores: Store[], over: Partial<RestockTimes>): RestockTimes => ({ ...emptyRestockTimes("us", NOW, { stores }, SINCE), ...over });

/** The Apple HomeView (all six versions) in Ohio: 14 restocks on 4 days, 64% between 9 and 11 AM, 12 timed listings. */
function stateData() {
  const t = times(oh, {
    n: 14, days: 4, byHour: hours({ 9: 6, 10: 3, 13: 2, 15: 2, 18: 1 }), peakHour: 9,
    today: { date: "2026-12-10", weekday: 4, restocks: 3, stores: 2, peakHour: 9, ours: true },
    latest: { storeNumber: oh[0].storeNumber, partNumber: hv[0], at: at(14, 41) },
    byPart: [{ partNumber: hv[0], restocks: 6, lastAt: at(14, 41), lastStore: oh[0].storeNumber }, { partNumber: hv[4], restocks: 5, lastAt: at(13, 2), lastStore: oh[1].storeNumber }, { partNumber: hv[1], restocks: 3, lastAt: at(9, 2), lastStore: oh[1].storeNumber }],
    sellout: { n: 12, medianSec: 240, within2min: 0.3, within20min: 0.9, fastestSec: 20 },
  });
  const sell: Sellouts = { ...noSell, recent: [
    { id: 1, at: new Date(at(14, 41)), storeNumber: oh[0].storeNumber, partNumber: hv[0], lowSec: 300, highSec: 420, exact: true, listedSec: null },
    { id: 2, at: new Date(at(13, 2)), storeNumber: oh[1].storeNumber, partNumber: hv[4], lowSec: 40, highSec: 45, exact: true, listedSec: null },
    { id: 3, at: new Date(at(9, 2)), storeNumber: oh[1].storeNumber, partNumber: hv[1], lowSec: 85, highSec: 90, exact: true, listedSec: null },
    { id: 4, at: new Date(at(8, 2)), storeNumber: oh[2].storeNumber, partNumber: tv[0], lowSec: 85, highSec: 90, exact: true, listedSec: null }, // another product: never in this block
  ] };
  return { t, sell };
}

const lane = (p50: number, p95: number, gaps: number, from = "2026-12-01T10:00:00.000Z"): LaneStats => ({ gaps, hours: 168, from, p50Sec: p50, p95Sec: p95, p99Sec: p95 + 1, maxSec: 31, onPlan: 0.9, under: 0.99 });
const STATS: ServiceStats = {
  ...EMPTY_SERVICE_STATS,
  at: "2026-12-10T15:00:00.000Z",
  lanes: { ...EMPTY_SERVICE_STATS.lanes, "7d": { "fast-us": lane(5.0, 5.4, 1203442), "round-us": lane(15.0, 15.3, 40211), "fast-intl": lane(7.7, 10.2, 412050), "round-intl": lane(15.0, 15.6, 40100) } },
};
const textOfHtml = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<(li|p|h2|h3|div)[^>]*>/g, "\n").replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\n\s*\n+/g, "\n").trim();
const ldOf = (html: string) => JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
const render = (props: Record<string, unknown>) => renderToStaticMarkup(createElement(GearNowView, props as never));

describe("gearNowFrom — what the page is about, and nothing else", () => {
  it("counts only the page's parts among the stores' live stock", () => {
    const { t, sell } = stateData();
    // One store lists two HomeView versions; a tabletop-only page sees one of them.
    const have = { [oh[0].storeNumber]: [hv[0], hv[4]] };
    const model = gearNowFrom({ stores: oh, lines: linesFor(oh, hv, have), parts: hv, times: t, sell, now: NOW });
    expect(model.inStock).toEqual([{ storeNumber: oh[0].storeNumber, configs: 2, parts: [hv[0], hv[4]] }]);
    expect(model.configsTotal).toBe(6);
    expect(model.storesTotal).toBe(oh.length);
    const tabletop = hv.slice(0, 4);
    const style = gearNowFrom({ stores: oh, lines: linesFor(oh, hv, have), parts: tabletop, times: t, sell, now: NOW });
    expect(style.inStock).toEqual([{ storeNumber: oh[0].storeNumber, configs: 1, parts: [hv[0]] }]);
    expect(style.lastThree.map((r) => r.partNumber)).toEqual([hv[0], hv[1]]); // the wall-mounted restock is not this page's
  });
  it("keeps the other product's rows out of the last restocks", () => {
    const { t, sell } = stateData();
    const d = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: t, sell, now: NOW });
    expect(d.lastThree).toHaveLength(3);
    expect(d.lastThree.every((r) => hv.includes(r.partNumber))).toBe(true);
    expect(d.last?.at).toBe(at(14, 41));
  });
  it("tells a current answer from an old one, per store", () => {
    const { t, sell } = stateData();
    const d = gearNowFrom({ stores: oh, lines: linesFor(oh, hv, {}, { [oh[1].storeNumber]: 190 }), parts: hv, times: t, sell, now: NOW });
    expect(d.fresh).toBe(oh.length - 1);
    expect(d.stale).toBe(1);
    expect(d.checkedAt).toBe(new Date(NOW.getTime() - 4000).toISOString());
  });
  it("names a most restocked version only where the page covers more than one", () => {
    const { t, sell } = stateData();
    const model = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: t, sell, now: NOW });
    expect(model.topPart).toEqual({ partNumber: hv[0], restocks: 6, share: 6 / 14 });
    const one = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: [hv[0]], times: { ...t, n: 6, byPart: [t.byPart[0]] }, sell, now: NOW });
    expect(one.topPart).toBeNull();
    expect(one.configsTotal).toBe(1);
  });
  it("states a median only from ten timed listings", () => {
    const { t, sell } = stateData();
    expect(gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: t, sell, now: NOW }).medianSec).toBe(240);
    const few = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: { ...t, sellout: null }, sell: { ...sell, summary: { ...noSell.summary, n: 6, medianSec: 70 } }, now: NOW });
    expect(few.medianSec).toBeNull();
    const enough = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: { ...t, sellout: null }, sell: { ...sell, summary: { ...noSell.summary, n: 11, medianSec: 70 } }, now: NOW });
    expect([enough.medianSec, enough.medianN]).toEqual([70, 11]);
  });
});

describe("gearTimesFrom — one version's restock times", () => {
  it("drops the rows of the model's other versions and lists only the page's", () => {
    const rows = [
      { storeNumber: oh[0].storeNumber, partNumber: hv[0], slot: at(14, 30), n: 2, last: at(14, 41) },
      { storeNumber: oh[1].storeNumber, partNumber: hv[4], slot: at(13, 0), n: 5, last: at(13, 2) },
    ];
    const one = gearTimesFrom("us", "homeview", [hv[0]], rows, [], NOW, { stores: oh }, SINCE);
    expect(one.n).toBe(2);
    expect(one.byPart).toEqual([{ partNumber: hv[0], restocks: 2, lastAt: at(14, 41), lastStore: oh[0].storeNumber }]);
    expect(one.latest?.partNumber).toBe(hv[0]);
    expect(one.since).toBe(SINCE);
    const all = gearTimesFrom("us", "homeview", hv, rows, [], NOW, { stores: oh }, SINCE);
    expect(all.n).toBe(7);
    expect(all.byPart).toHaveLength(6);
    expect(all.peakHour).toBeNull(); // 7 restocks on one day: no usual hour
  });
});

describe("GearNow — a state page of the model", () => {
  const { t, sell } = stateData();
  const product = treeOf("us").productBySlug("apple-homeview")!;
  const d = gearNowFrom({ stores: oh, lines: linesFor(oh, hv, { [oh[0].storeNumber]: [hv[0], hv[4]] }), parts: hv, times: t, sell, now: NOW });
  const tax = gearTaxFact("Apple HomeView", "us", "Ohio", 299, (v) => `$${v}`)!;
  const html = render({ d, product: "Apple HomeView", label: "in Ohio", name: "Ohio", stores: oh, country: "us", storeHref: (s: Store) => productPath(product, storePlace(s)), restockTimesHref: "/apple-homeview-restock-times", alertHref: "/?model=homeview#notify", extra: [tax], stats: STATS });
  const text = textOfHtml(html);

  it("opens with the verdict for this product in this place, with its stamp", () => {
    expect(text).toContain("Apple HomeView in Ohio right now");
    expect(text).toMatch(new RegExp(`In stock as of Dec 10, 10:22 AM EST: 1 of the ${oh.length} Apple Stores in Ohio lists the Apple HomeView for pickup — ${appleName(oh[0])} \\(2 of 6 versions\\)\\.`));
    expect(text).toContain(`Last in stock: ${FIRST} at`);
  });
  it("links each store to the product's own page there, not to the store's page", () => {
    expect(html).toContain(`href="${productPath(product, storePlace(oh[0]))}"`);
    expect(html).not.toContain(`href="/stores/`);
  });
  it("lists Key facts that each name the product, the place and the window", () => {
    expect(text).toContain("Key facts: Apple HomeView in Ohio");
    expect(text).toContain(`PickupChecker has confirmed 14 Apple HomeView restocks at the ${oh.length} Apple Stores in Ohio since December 6, 2026, on 4 different days.`);
    expect(text).toContain("64% of the 14 Apple HomeView restocks in Ohio since December 6, 2026 landed between 9 and 11 AM Eastern time; the busiest hour was 9–10 AM (6 restocks).");
    expect(text).toContain("The median Apple HomeView listing in Ohio lasted about 4 minutes on Apple's pickup page (12 timed listings since December 6, 2026).");
    expect(text).toContain(`The ${FIRST} is the most restocked Apple HomeView version in Ohio: 6 of 14 restocks (43%) since December 6, 2026.`);
    expect(text).toContain("PickupChecker has confirmed 3 Apple HomeView restocks in Ohio so far today (December 10, 2026, local time).");
    expect(text).toContain(tax);
    expect(tax).toMatch(/^With Ohio's average combined sales tax of [\d.]+% \(state plus local\), the Apple HomeView comes to about \$3\d\d at pickup/);
  });
  it("names no other product anywhere in the block", () => {
    expect(text).not.toMatch(/iPhone|Apple TV/);
    expect(text).not.toMatch(/undefined|NaN|\[object/);
  });
  it("carries the method line with the measured intervals and the last three restocks", () => {
    expect(text).toContain("A restock counts after two matching answers");
    expect(text).toContain("5.0 s at the median at stores with alerts");
    expect(text).toContain("The last 3 Apple HomeView restocks in Ohio");
    expect(text).toContain("listed 5 min–7 min");
    expect(html).toContain('href="/apple-homeview-restock-times"');
  });
  it("describes itself as a Dataset dated by the latest store check", () => {
    const ld = ldOf(html);
    expect(ld["@type"]).toBe("WebPage");
    expect(ld.dateModified).toBe(d.checkedAt);
    expect(ld.mainEntity["@type"]).toBe("Dataset");
    expect(ld.mainEntity.name).toBe("Apple HomeView in Ohio right now");
    expect(ld.mainEntity.temporalCoverage).toBe("2026-12-06/2026-12-10");
    expect(ld.mainEntity.description).toContain("14 Apple HomeView restocks");
    expect(ld.mainEntity.description).not.toContain("iPhone");
  });
});

describe("GearNow — a store page of a product with one version", () => {
  const one = [oh[0]];
  const name = appleName(oh[0]);
  const base = times(one, { n: 2, days: 1, byHour: hours({ 9: 2 }), today: { date: "2026-12-10", weekday: 4, restocks: 0, stores: 0, peakHour: null, ours: true }, latest: { storeNumber: oh[0].storeNumber, partNumber: tv[0], at: at(14, 2) }, byPart: [{ partNumber: tv[0], restocks: 2, lastAt: at(14, 2), lastStore: oh[0].storeNumber }] });

  it("says the product is listed, never '1 of 1'", () => {
    const d = gearNowFrom({ stores: one, lines: linesFor(one, tv, { [oh[0].storeNumber]: tv }), parts: tv, times: base, sell: noSell, now: NOW });
    const text = textOfHtml(render({ d, product: "Apple TV 4K", label: `at ${name}`, name, one: true, stores: one, country: "us", stats: STATS }));
    expect(text).toContain(`In stock as of Dec 10, 10:22 AM EST: ${name} lists the Apple TV 4K for pickup.`);
    expect(text).toContain("Last in stock: Apple TV 4K, Dec 10, 9:02 AM EST.");
    expect(text).not.toMatch(/1 of 1|128GB|most restocked/);
  });
  it("says why there is no usual hour yet, and nothing about a median", () => {
    const d = gearNowFrom({ stores: one, lines: linesFor(one, tv), parts: tv, times: base, sell: noSell, now: NOW });
    const text = textOfHtml(render({ d, product: "Apple TV 4K", label: `at ${name}`, name, one: true, stores: one, country: "us", stats: STATS }));
    expect(text).toContain(`Not in stock as of Dec 10, 10:22 AM EST: ${name} does not list the Apple TV 4K for pickup.`);
    expect(text).toContain(`2 confirmed Apple TV 4K restocks at ${name} on one day are too few to name a usual hour yet: PickupChecker waits for 5 restocks on 3 different days.`);
    expect(text).not.toContain("median Apple TV 4K listing");
    expect(text).not.toContain("median listing time");
  });
  it("before the first restock, says so with the day tracking began", () => {
    const d = gearNowFrom({ stores: one, lines: linesFor(one, tv), parts: tv, times: times(one, {}), sell: noSell, now: NOW });
    const text = textOfHtml(render({ d, product: "Apple TV 4K", label: `at ${name}`, name, one: true, stores: one, country: "us", stats: STATS }));
    expect(text).toContain(`No confirmed Apple TV 4K restock at ${name} since tracking began on December 6, 2026.`);
    expect(text).not.toContain("Last in stock");
  });
});

describe("the price with the place's tax (English pages)", () => {
  const usd = (v: number) => `$${v}`;
  it("adds a state's average combined rate, and says so where there is none", () => {
    expect(gearTaxFact("Apple TV 4K", "us", "California", 299, usd)).toContain("8.99%");
    expect(gearTaxFact("Apple TV 4K", "us", "California", 299, usd)).toContain("$326");
    expect(gearTaxFact("Apple TV 4K", "us", "Oregon", 299, usd)).toBe("Oregon has no sales tax: the Apple TV 4K costs $299 at pickup there, the same as on apple.com.");
  });
  it("adds a Canadian province's tax, and nothing where the price already includes it", () => {
    expect(gearTaxFact("Apple HomeView", "ca", "Ontario", 399, usd)).toBe("With Ontario's HST of 13%, the Apple HomeView comes to about $451 at pickup.");
    expect(gearTaxFact("Apple HomeView", "uk", "England", 299, usd)).toBeNull();
    expect(gearTaxFact("Apple HomeView", "us", undefined, 299, usd)).toBeNull();
  });
});

describe("every language", () => {
  const { t, sell } = stateData();
  const d = gearNowFrom({ stores: oh, lines: linesFor(oh, hv), parts: hv, times: t, sell, now: NOW });
  it("Key facts carry the numbers and the product, and never leak placeholders", () => {
    for (const lang of LANGS) {
      const D = dict(lang);
      const f = gearKeyFacts(d, { product: "Apple HomeView", label: "X", one: false, lang, D, country: "us", extra: [D.modules.gearNow.fPrice({ name: "Apple HomeView", price: "$299", note: "N" })] }).map((x) => x.text);
      expect(f, lang).toHaveLength(6);
      const all = f.join(" ");
      for (const piece of ["14", "64", "12", "43", "$299", "Apple HomeView", "PickupChecker"]) expect(all, `${lang} lacks ${piece}`).toContain(piece);
      expect(all, lang).not.toMatch(/undefined|NaN|\[object|iPhone/);
    }
  });
  it("verdicts name the product and the place in both counts", () => {
    for (const lang of LANGS) {
      const w = dict(lang).modules.gearNow;
      const texts = [
        w.eyebrow("Apple TV 4K", "LBL"), w.factsTitle("Apple TV 4K", "LBL"), w.lastThree(3, "Apple TV 4K", "LBL"), w.lastThree(1, "Apple TV 4K", "LBL"),
        w.neverYet({ name: "Apple TV 4K", label: "LBL", since: "SINCE" }),
        textOf(w.notNow({ stamp: "STAMP", n: 12, label: "LBL", name: "Apple TV 4K" })),
        textOf(w.notNow({ stamp: "STAMP", n: 1, label: "LBL", name: "Apple TV 4K" })),
        textOf(w.inStock({ stamp: "STAMP", k: 3, n: 12, label: "LBL", name: "Apple TV 4K", list: "LIST" })),
        textOf(w.inStock({ stamp: "STAMP", k: 1, n: 12, label: "LBL", name: "Apple TV 4K", list: "LIST" })),
      ];
      for (const x of texts) {
        expect(x, lang).toContain("Apple TV 4K");
        expect(x, lang).toContain("LBL");
        expect(x, lang).not.toMatch(/undefined|NaN|\[object|iPhone/);
      }
      const storeTexts = [
        textOf(w.notNowOne({ stamp: "STAMP", store: "STORE", name: "Apple TV 4K", total: 1 })),
        textOf(w.notNowOne({ stamp: "STAMP", store: "STORE", name: "Apple HomeView", total: 6 })),
        textOf(w.inStockOne({ stamp: "STAMP", k: 1, total: 1, store: "STORE", name: "Apple TV 4K", list: "LIST" })),
        textOf(w.inStockOne({ stamp: "STAMP", k: 2, total: 6, store: "STORE", name: "Apple HomeView", list: "LIST" })),
        w.storeTitle("STORE"),
      ];
      for (const x of storeTexts) {
        expect(x, lang).toContain("STORE");
        expect(x, lang).not.toMatch(/undefined|NaN|\[object|iPhone/);
      }
      // One version on the page: the product itself, never a count of versions.
      expect(storeTexts[2], lang).not.toContain("LIST");
      expect(storeTexts[3], lang).toContain("LIST");
      expect(textOf(w.storeItem("STORE", 1, 1)), lang).toBe("STORE");
      expect(textOf(w.storeItem("STORE", 2, 6)), lang).toMatch(/2.*6|6.*2/);
    }
  });
});
