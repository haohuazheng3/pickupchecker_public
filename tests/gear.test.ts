/**
 * Apple HomeView and Apple TV 4K (2026-12-06; every country and the phones' rhythm since 2026-12-07): tracked next
 * to the three phones, without becoming phones. What must hold: the phone lists, the phones' requests and the
 * statistics are exactly what they were; the new parts are a third request per anchor, every round, in every
 * country that sells them; a rule on one is a rule like any other.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  ALL_GEAR_PART_NUMBERS, ALL_MODELS, ALL_PART_NUMBERS, CATALOG, COVERAGE, GEAR, GEAR_CATALOG, GEAR_PART_NUMBERS, INTL_COVERAGE, MODELS, PART_INDEX, STORES,
  appleBuyUrl, catalogFor, catalogOf, colorsFor, gearOf, gearPartsOf, isGearKey, itemFor, modelByKey, modelKeyFor, partNumbersForStore, partNumbersOf,
  phoneKeyFor, priceFor, productModelByKey, storagesFor, storesOf,
} from "@/lib/apple/catalog";
import { COUNTRIES, INTL_CODES, formatPrice } from "@/lib/apple/countries";
import { GEAR_PRODUCTS, PHONE_PRODUCTS, US, productBySlug, productFor, statePlace } from "@/lib/seo/products";
import { treeOf } from "@/lib/seo/tree";
import { facetsFor, indexStock, storeLines } from "@/lib/seo/productData";
import { productDescription, productJsonLdFor, productTitle } from "@/lib/seo/productCopy";
import { GEAR_CALM_ROUNDS, GEAR_EVERY_MAX, GEAR_EVERY_ROUNDS, buildGearTasks, buildIntlTasks, buildTasks, nextGearPace } from "@/lib/stock/sweep";
import { countryScope, countryStoreNumbers } from "@/lib/stock/queries";
import { notGear } from "@/lib/stock/phoneOnly";
import { targetsFromRules, type RuleRow, type SubRow } from "@/lib/stock/fastlane";
import { ruleMatches } from "@/lib/stock/notify";
import { Body, ruleConfig, unsoldAt } from "@/app/api/watches/route";
import { buildPhoneCatalog } from "@/components/alerts/catalog";
import { startFromPool } from "@/lib/alertStart";
import { wizardStartFrom } from "@/lib/wizardStart";
import { liveKey, parseLiveKey } from "@/lib/liveScope";
import { GEAR_CHECKS, GEAR_COPY, GEAR_LISTING_TIME, gearCopy, gearIntro } from "@/content/gear-pages";
import type { PartStatus } from "@/lib/stock/queries";

const HOMEVIEW = ["MDH14LL/A", "MDH24LL/A", "MDH34LL/A", "MDH44LL/A", "MDV64LL/A", "MDV74LL/A"];
const TV = "MLFF4LL/A";

describe("catalogue: two more products, the phones untouched", () => {
  it("lists the seven parts Apple sells, at $299", () => {
    expect(GEAR_PART_NUMBERS).toEqual([...HOMEVIEW, TV]);
    expect(GEAR_CATALOG.every((c) => c.price === 299)).toBe(true);
    expect(catalogFor("homeview").map((c) => `${c.storage} ${c.color}`)).toEqual(["Tabletop Rose Pink", "Tabletop Silver", "Tabletop Space Gray", "Tabletop Starlight", "Wall-mounted Silver", "Wall-mounted Space Gray"]);
    expect(catalogFor("apple-tv-4k")).toMatchObject([{ storage: "128GB", color: "Black", partNumber: TV }]);
    expect(storagesFor("homeview")).toEqual(["Tabletop", "Wall-mounted"]);
    expect(colorsFor("homeview", "Wall-mounted")).toEqual(["Silver", "Space Gray"]);
  });
  it("keeps every phone list as it was", () => {
    expect(MODELS.map((m) => m.key)).toEqual(["duo", "18-pro", "18-pro-max"]);
    expect(ALL_PART_NUMBERS).toHaveLength(40);
    expect(CATALOG).toHaveLength(40);
    expect(partNumbersOf("us")).toEqual(ALL_PART_NUMBERS);
    expect(catalogOf("us")).toHaveLength(40);
    for (const p of GEAR_PART_NUMBERS) expect(ALL_PART_NUMBERS).not.toContain(p);
    expect(modelByKey("homeview")).toBeUndefined();
    expect(productModelByKey("homeview")?.name).toBe("Apple HomeView");
    expect(ALL_MODELS.map((m) => m.key)).toEqual(["duo", "18-pro", "18-pro-max", "homeview", "apple-tv-4k"]);
  });
  it("decodes the new parts, and never calls one a phone", () => {
    for (const p of HOMEVIEW) expect(modelKeyFor(PART_INDEX.get(p)!.model)).toBe("homeview");
    expect(modelKeyFor(itemFor(TV)!.model)).toBe("apple-tv-4k");
    expect(phoneKeyFor("Apple HomeView")).toBeNull();
    expect(phoneKeyFor("Apple TV 4K")).toBeNull();
    expect(phoneKeyFor("iPhone 18 Pro Max")).toBe("18-pro-max");
    expect(phoneKeyFor("iPhone Duo")).toBe("duo");
    expect(isGearKey("homeview")).toBe(true);
    expect(isGearKey("duo")).toBe(false);
  });
  it("every country sells the Apple TV 4K; five sell the Apple HomeView (apple.com, 2026-12-06)", () => {
    expect(gearOf("us")).toHaveLength(7);
    const withHomeView = (["us", ...INTL_CODES] as const).filter((cc) => catalogFor("homeview", cc).length > 0);
    expect(withHomeView).toEqual(["us", "ca", "uk", "au", "sg"]);
    for (const cc of withHomeView) expect(catalogFor("homeview", cc).map((c) => `${c.storage} ${c.color}`)).toEqual(catalogFor("homeview").map((c) => `${c.storage} ${c.color}`));
    for (const cc of INTL_CODES) {
      expect(catalogFor("apple-tv-4k", cc), cc).toHaveLength(1);
      expect(gearOf(cc), cc).toHaveLength(withHomeView.includes(cc) ? 7 : 1);
      // Its own currency, never the first country's price of a shared part.
      for (const c of gearOf(cc)) { expect(c.currency).toBe(COUNTRIES[cc].currency); expect(priceFor(c.partNumber, cc)).toBe(c.price); }
      for (const p of gearPartsOf(cc)) expect(partNumbersOf(cc)).not.toContain(p);
    }
    expect(catalogFor("homeview", "de")).toHaveLength(0);
    expect(formatPrice(COUNTRIES.uk, catalogFor("homeview", "uk")[0].price)).toBe("£299");
    expect(formatPrice(COUNTRIES.jp, catalogFor("apple-tv-4k", "jp")[0].price)).toBe("¥49,800");
    // One part number serves several countries (MLFF4FD/A: six of them), each at its own price.
    expect(priceFor("MLFF4FD/A", "de")).toBe(349);
    expect(priceFor("MLFF4FD/A", "ch")).toBe(299);
    const us = STORES[0], uk = storesOf("uk")[0], de = storesOf("de")[0];
    expect(partNumbersForStore(us.storeNumber, "homeview", ["Tabletop"], ["Silver"])).toEqual(["MDH14LL/A"]);
    expect(partNumbersForStore(uk.storeNumber, "homeview", ["Tabletop"], ["Silver"])).toEqual(["MDH14B/A"]);
    expect(partNumbersForStore(de.storeNumber, "homeview", ["Tabletop"], ["Silver"])).toEqual([]);
    expect(ALL_GEAR_PART_NUMBERS).toHaveLength(7 + 34);
    expect(new Set(ALL_GEAR_PART_NUMBERS).size).toBe(ALL_GEAR_PART_NUMBERS.length);
  });
  it("links to Apple's own buy pages", () => {
    expect(appleBuyUrl(itemFor("MDH14LL/A")!)).toBe("https://www.apple.com/shop/buy-home/apple-homeview");
    expect(appleBuyUrl(itemFor(TV)!)).toBe("https://www.apple.com/shop/buy-tv/apple-tv-4k");
  });
});

describe("polling: a third request per anchor, every round", () => {
  it("leaves the default round at 84 phone requests", () => {
    const t = buildTasks();
    expect(t).toHaveLength(COVERAGE.length * 2);
    expect(t.every((x) => x.parts.every((p) => ALL_PART_NUMBERS.includes(p)))).toBe(true);
  });
  it("asks the seven parts at every anchor every round: the phones' rhythm", () => {
    expect(GEAR_EVERY_ROUNDS).toBe(1);
    for (const round of [0, 1, 7]) {
      const t = buildGearTasks(round);
      expect(t.map((x) => x.anchor.location)).toEqual(COVERAGE.map((a) => a.location));
      for (const x of t) {
        expect(x.parts).toEqual(GEAR_PART_NUMBERS);
        expect(x.batchIndex).toBe(2); // after the phones' two batches
        expect(x.store).toBeUndefined();
      }
    }
  });
  it("a widened pass asks a different slice each round and still reaches every anchor once per pass", () => {
    const seen = new Map<string, number>();
    for (let round = 0; round < 4; round++) {
      const t = buildGearTasks(round, 4);
      expect(t.length).toBeGreaterThanOrEqual(Math.floor(COVERAGE.length / 4));
      expect(t.length).toBeLessThanOrEqual(Math.ceil(COVERAGE.length / 4));
      for (const x of t) seen.set(x.anchor.location, (seen.get(x.anchor.location) ?? 0) + 1);
    }
    expect(seen.size).toBe(COVERAGE.length);
    expect([...seen.values()].every((n) => n === 1)).toBe(true);
    expect(buildGearTasks(4, 4).map((x) => x.anchor.location)).toEqual(buildGearTasks(0, 4).map((x) => x.anchor.location));
  });
  it("the pace guard puts the phones first: a pressed round widens the pass, calm rounds narrow it back", () => {
    const round = (ms: number, fastP50Ms: number | null = 4400) => ({ ms, cadenceMs: 15_000, fastP50Ms, fastCadenceMs: 5_000 });
    const start = { every: 1, calm: 0 };
    // Room to spare: nothing changes.
    expect(nextGearPace(start, 1, round(12_600))).toEqual({ every: 1, calm: 0 });
    // The round ran into the last second of its cadence, or the fast lane is within 3% of its own: halve.
    expect(nextGearPace(start, 1, round(14_200))).toEqual({ every: 2, calm: 0 });
    expect(nextGearPace(start, 1, round(12_000, 4_900))).toEqual({ every: 2, calm: 0 });
    expect(nextGearPace({ every: 2, calm: 5 }, 1, round(14_500))).toEqual({ every: 4, calm: 0 });
    expect(nextGearPace({ every: GEAR_EVERY_MAX, calm: 0 }, 1, round(20_000)).every).toBe(GEAR_EVERY_MAX);
    // Back one step only after GEAR_CALM_ROUNDS roomy rounds in a row; a round in between starts the count again.
    let p = { every: 4, calm: 0 };
    for (let i = 0; i < GEAR_CALM_ROUNDS - 1; i++) p = nextGearPace(p, 1, round(11_900));
    expect(p).toEqual({ every: 4, calm: GEAR_CALM_ROUNDS - 1 });
    expect(nextGearPace(p, 1, round(13_000))).toEqual({ every: 4, calm: 0 });
    expect(nextGearPace(p, 1, round(11_900))).toEqual({ every: 2, calm: 0 });
    // No fast lane on this host: the round alone decides. Off stays off; a host set to a slower base never goes below it.
    expect(nextGearPace(start, 1, round(12_000, null))).toEqual({ every: 1, calm: 0 });
    expect(nextGearPace(start, 0, round(9_000))).toEqual({ every: 0, calm: 0 });
    let q = { every: 2, calm: 0 };
    for (let i = 0; i < GEAR_CALM_ROUNDS * 2; i++) q = nextGearPace(q, 2, round(9_000));
    expect(q.every).toBe(2);
  });
  it("the other countries ask theirs as a third batch per anchor; the phones' two batches are untouched", () => {
    const anchors = Object.values(INTL_COVERAGE).reduce((n, a) => n + a!.length, 0);
    const all = buildIntlTasks([...INTL_CODES]);
    const phonesOnly = buildIntlTasks([...INTL_CODES], { gear: false });
    expect(all.filter((t) => !t.store)).toHaveLength(anchors * 3);
    expect(all.filter((t) => t.batchIndex < 2)).toEqual(phonesOnly);
    for (const t of all.filter((x) => x.batchIndex === 2)) expect(t.parts).toEqual(gearPartsOf(t.country!));
    const uk = buildIntlTasks(["uk"]).filter((t) => t.batchIndex === 2);
    expect(uk[0].parts).toHaveLength(7);
    expect(buildIntlTasks(["de"]).filter((t) => t.batchIndex === 2)[0].parts).toEqual(["MLFF4FD/A"]);
    // A store asked on its own (Chermside, or one the anchors stopped returning) gets the third request too.
    expect(buildIntlTasks(["sg"], { anchors: {} })).toHaveLength(storesOf("sg").length * 3);
  });
  it("can be turned off, and a slower pass asks fewer anchors a round", () => {
    expect(buildGearTasks(3, 0)).toEqual([]);
    expect(buildGearTasks(3, Number.NaN)).toEqual([]);
    expect(buildGearTasks(0, 6).length).toBeLessThanOrEqual(Math.ceil(COVERAGE.length / 6));
    expect(buildGearTasks(0, 1)).toHaveLength(COVERAGE.length);
  });
  it("the poller's full round is the phones plus those requests at the guard's pace; the spare egress stays phones only", () => {
    const src = readFileSync(join(process.cwd(), "poller", "main.ts"), "utf8");
    expect(src).toContain("[...buildTasks(), ...buildGearTasks(sweepsSinceStart, gearPace.every)]");
    expect(src).toContain("fallbackOrder(buildTasks())");
    expect(src).toContain("gearPace = pace;");
    // GEAR_EVERY_ROUNDS=0 on a host stops them in the other countries' round as well.
    expect(src).toContain("buildIntlTasks(POLL_COUNTRIES, { direct: directStores(coverage), gear: GEAR_ON })");
  });
  it("puts a paid alert's store on the 5-second fast lane with the product's part", () => {
    const rule: RuleRow = { id: "g1", userId: "u1", active: true, paused: false, createdAt: new Date("2026-12-06T00:00:00Z"), model: "homeview", storages: ["Wall-mounted"], colors: ["Silver"], storeNumbers: [STORES[0].storeNumber] };
    const tv: RuleRow = { ...rule, id: "g2", model: "apple-tv-4k", storages: ["128GB"], colors: ["Black"] };
    const sub: SubRow = { userId: "u1", plan: "plus", status: "active", alertLimit: 10 };
    expect(targetsFromRules([rule, tv], [sub]).get(STORES[0].storeNumber)).toEqual(["MDV64LL/A", TV].sort());
    expect(targetsFromRules([rule], []).size).toBe(0);
  });
});

describe("statistics: a read that names no parts stays about phones", () => {
  const some = STORES.slice(0, 3).map((s) => s.storeNumber);
  it("a state, city or store list alone is filtered to the phone parts", () => {
    expect(countryScope("us", some, null)).toEqual({ stores: some, parts: ALL_PART_NUMBERS });
    expect(countryScope("us", null, null)).toEqual({ stores: null, parts: ALL_PART_NUMBERS });
  });
  it("a read that names its parts gets exactly those", () => {
    expect(countryScope("us", some, HOMEVIEW)).toEqual({ stores: some, parts: HOMEVIEW });
    expect(countryScope("us", null, [TV])).toEqual({ stores: null, parts: [TV] });
  });
  it("the same in every other country: a store list or the whole country alone means its phones", () => {
    const uk = storesOf("uk").slice(0, 2).map((s) => s.storeNumber);
    expect(countryScope("uk", uk, null)).toEqual({ stores: uk, parts: partNumbersOf("uk") });
    expect(countryScope("de", null, null)).toEqual({ stores: countryStoreNumbers("de"), parts: partNumbersOf("de") });
    expect(countryScope("jp", null, null)).toEqual({ stores: null, parts: partNumbersOf("jp") });
  });
  it("a product's part that other countries sell too is pinned by the country's store list", () => {
    // France's phone parts are its own, but its Apple TV 4K is MLFF4FD/A, which five other countries sell.
    expect(countryScope("fr", null, null)).toEqual({ stores: null, parts: partNumbersOf("fr") });
    expect(countryScope("fr", null, ["MLFF4FD/A"])).toEqual({ stores: countryStoreNumbers("fr"), parts: ["MLFF4FD/A"] });
    expect(countryScope("sg", null, gearPartsOf("sg"))).toEqual({ stores: countryStoreNumbers("sg"), parts: gearPartsOf("sg") });
    // Japan's is its own (MLFF4J/A): the part alone is enough, as for the US.
    expect(countryScope("jp", null, ["MLFF4J/A"])).toEqual({ stores: null, parts: ["MLFF4J/A"] });
  });
  it("notGear() names every country's parts of these products", () => {
    const q = new PgDialect().sqlToQuery(notGear());
    expect(q.sql.startsWith("part_number not in ($1, $2")).toBe(true);
    expect(q.params).toEqual(ALL_GEAR_PART_NUMBERS);
    expect(q.params.slice(0, 7)).toEqual(GEAR_PART_NUMBERS);
    for (const cc of INTL_CODES) for (const part of gearPartsOf(cc)) expect(q.params).toContain(part);
  });
  it("freshness, the site-wide facts and the service report's example leave them out", () => {
    const read = (f: string) => readFileSync(join(process.cwd(), "src", "lib", f), "utf8");
    expect(read("stock/fallback.ts")).toContain("from store_sku_status where ${notGear()} group by store_number");
    expect(read("content/siteFacts.ts").match(/\$\{notGear\(\)\}/g)).toHaveLength(3);
    expect(read("content/serviceHourly.ts")).toContain("${notGear(sql`e.part_number`)}");
  });
});

describe("pages: /stock/apple-homeview… and /stock/apple-tv-4k", () => {
  it("HomeView: the model, its two styles, its six finishes; Apple TV 4K: one page", () => {
    expect(GEAR_PRODUCTS.map((p) => p.slug)).toEqual([
      "apple-homeview", "apple-homeview-tabletop", "apple-homeview-wall-mounted",
      "apple-homeview-tabletop-rose-pink", "apple-homeview-tabletop-silver", "apple-homeview-tabletop-space-gray", "apple-homeview-tabletop-starlight",
      "apple-homeview-wall-mounted-silver", "apple-homeview-wall-mounted-space-gray",
      "apple-tv-4k",
    ]);
    expect([...productBySlug("apple-homeview")!.parts].sort()).toEqual(HOMEVIEW);
    expect(productBySlug("apple-homeview-tabletop")).toMatchObject({ kind: "storage", name: "Apple HomeView Tabletop", });
    expect([...productBySlug("apple-homeview-tabletop")!.parts].sort()).toEqual(HOMEVIEW.slice(0, 4));
    expect(productBySlug("apple-homeview-wall-mounted-silver")).toMatchObject({ kind: "config", parts: ["MDV64LL/A"] });
    expect(productBySlug("apple-tv-4k")).toMatchObject({ kind: "model", parts: [TV] });
    expect(PHONE_PRODUCTS.some((p) => isGearKey(p.model))).toBe(false);
  });
  it("an option without a page of its own falls back to the nearest page", () => {
    expect(productFor("apple-tv-4k", "128GB", "Black").slug).toBe("apple-tv-4k");
    expect(productFor("homeview", undefined, "Silver").slug).toBe("apple-homeview");
    expect(productFor("homeview", "Tabletop", "Space Gray").slug).toBe("apple-homeview-tabletop-space-gray");
    // A finish the style does not come in: the style's page.
    expect(productFor("homeview", "Wall-mounted", "Starlight").slug).toBe("apple-homeview-wall-mounted");
  });
  it("every country's tree has the products it sells; one it does not sell answers with a phone", () => {
    expect(treeOf("us").productBySlug("apple-homeview")).toBeDefined();
    const uk = treeOf("uk");
    expect(uk.productBySlug("apple-homeview")?.parts).toHaveLength(6);
    expect(uk.productBySlug("apple-homeview-wall-mounted-silver")?.parts).toEqual(["MDV64ZD/A"]);
    expect(uk.productBySlug("apple-tv-4k")?.parts).toEqual(["MLFF4B/A"]);
    expect(uk.productFor("homeview", "Tabletop", "Rose Pink").slug).toBe("apple-homeview-tabletop-rose-pink");
    // The same slugs as the US tree, after the country's 65 phone pages.
    expect(uk.products.slice(65).map((x) => x.slug)).toEqual(GEAR_PRODUCTS.map((x) => x.slug));
    expect(uk.products.slice(0, 65).every((x) => !isGearKey(x.model))).toBe(true);
    const de = treeOf("de");
    expect(de.productBySlug("apple-homeview")).toBeUndefined();
    expect(de.products.slice(65).map((x) => x.slug)).toEqual(["apple-tv-4k"]);
    expect(isGearKey(de.productFor("homeview").model)).toBe(false);
    expect(de.productFor("apple-tv-4k").slug).toBe("apple-tv-4k");
  });
  it("the chips switch between these products, and offer only choices that have a page", () => {
    const row = (store: string, part: string, on: boolean): PartStatus => ({ storeNumber: store, partNumber: part, status: on ? "available" : "unavailable", quote: null, since: null, lastCheckedAt: "2026-12-06T00:00:00.000Z", lastAvailableAt: on ? "2026-12-06T00:00:00.000Z" : null });
    const [a, b] = STORES;
    const ix = indexStock({ homeview: [row(a.storeNumber, "MDV64LL/A", true), row(a.storeNumber, "MDH14LL/A", false), row(b.storeNumber, "MDH14LL/A", false)], "apple-tv-4k": [row(b.storeNumber, TV, true)] });
    const model = facetsFor(ix, productBySlug("apple-homeview")!, US);
    expect(model.models.map((f) => f.label)).toEqual(GEAR.map((g) => g.short));
    expect(model.models.map((f) => f.count)).toEqual([1, 1]);
    expect(model.storages.map((f) => f.label)).toEqual(["All", "Tabletop", "Wall-mounted"]);
    expect(model.colors).toEqual([]); // no "Silver across both styles" page
    const style = facetsFor(ix, productBySlug("apple-homeview-wall-mounted")!, US);
    expect(style.colors.map((f) => f.label)).toEqual(["All", "Silver", "Space Gray"]);
    expect(style.colors[1].product.slug).toBe("apple-homeview-wall-mounted-silver");
    const tv = facetsFor(ix, productBySlug("apple-tv-4k")!, US);
    expect(tv.storages).toEqual([]);
    expect(tv.colors).toEqual([]);
    // A phone page keeps its three phones and its rows.
    const duo = facetsFor(ix, productBySlug("iphone-duo")!, US);
    expect(duo.models).toHaveLength(3);
    expect(duo.storages.length).toBeGreaterThan(2);
    expect(storeLines(ix, productBySlug("apple-homeview")!, [a, b]).map((l) => l.available.length)).toEqual([1, 0]);
  });
  it("a country's chips list only the products its stores sell, and its buy link is that country's Apple store", () => {
    const empty = indexStock({ homeview: [], "apple-tv-4k": [] });
    const jp = treeOf("jp");
    expect(facetsFor(empty, jp.productBySlug("apple-tv-4k")!, jp.root).models.map((f) => f.label)).toEqual(["Apple TV 4K"]);
    const uk = treeOf("uk");
    expect(facetsFor(empty, uk.productBySlug("apple-tv-4k")!, uk.root).models.map((f) => f.label)).toEqual(GEAR.map((g) => g.short));
    expect(appleBuyUrl(itemFor("MLFF4J/A", "jp")!, "jp")).toBe("https://www.apple.com/jp/shop/buy-tv/apple-tv-4k");
    expect(appleBuyUrl(itemFor("MDH14B/A", "uk")!, "uk")).toBe("https://www.apple.com/uk/shop/buy-home/apple-homeview");
    expect(appleBuyUrl(itemFor("MLFF4FD/A", "ch")!, "ch")).toBe("https://www.apple.com/ch-de/shop/buy-tv/apple-tv-4k");
  });
  it("every native dictionary names these products (five of them looked a phone up by key and threw)", async () => {
    const { NATIVE_LOCALES } = await import("@/lib/i18n/locales");
    const { dict } = await import("@/lib/i18n/dict");
    for (const loc of NATIVE_LOCALES) {
      const t = treeOf(loc.cc);
      const tv = t.productBySlug("apple-tv-4k")!;
      const V = dict(loc.lang).views.product;
      expect(() => V.title(tv, t.root, 0), loc.lang).not.toThrow();
      expect(String(V.title(tv, t.root, 0)), loc.lang).toContain("Apple TV 4K");
    }
  });
  it("titles, descriptions and structured data read as the product", () => {
    const p = productBySlug("apple-homeview")!;
    const tx = statePlace("Texas")!;
    expect(productTitle(p, US, 12)).toContain("Apple HomeView");
    expect(productTitle(p, tx, 2)).toBe("Apple HomeView in stock in Texas: 2 of " + tx.stores.length);
    expect(productDescription(p, US, 12, { week: 3 } as never)).toContain("Apple HomeView pickup stock: 12 of 269 US Apple Stores");
    expect(productJsonLdFor(p, US, 12)).toMatchObject({ name: "Apple HomeView", model: "Apple HomeView", offers: { "@type": "AggregateOffer", lowPrice: 299, highPrice: 299, offerCount: 6 } });
    expect(productJsonLdFor(productBySlug("apple-tv-4k")!, US, 0)).toMatchObject({ sku: TV, offers: { "@type": "Offer", price: 299, availability: "https://schema.org/OutOfStock" } });
  });
  it("says the phones' rhythm, the country and its price", () => {
    expect(GEAR_CHECKS).toBe("Every store is checked every 15 seconds; a store on a paid alert, every 5 seconds.");
    expect(GEAR_LISTING_TIME).not.toMatch(/minute/);
    expect(gearIntro("homeview", "Apple HomeView", 0, 269)).toMatch(/^No Apple Store in the US lists the Apple HomeView for pickup right now\. /);
    expect(gearIntro("apple-tv-4k", "Apple TV 4K", 7, 269)).toMatch(/^7 of 269 Apple Stores in the US list the Apple TV 4K for pickup right now\. .*128GB, \$299\. Every store is checked every 15 seconds/);
    const uk = { inName: "in the UK", price: "£299" };
    expect(gearIntro("homeview", "Apple HomeView", 3, 39, uk)).toMatch(/^3 of 39 Apple Stores in the UK list the Apple HomeView for pickup right now\. .*£299 each\. /);
    expect(gearCopy("apple-tv-4k", { inName: "in Japan", price: "¥49,800" }).faq[0].a).toContain("¥49,800 in Japan");
    for (const g of GEAR) {
      expect(GEAR_COPY[g.key].faq.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(gearCopy(g.key, uk))).not.toMatch(/once a minute|\$299|US Apple/);
    }
  });
  it("the live 'checked … ago' figure knows them", () => {
    expect(parseLiveKey(liveKey({ model: "homeview" })!)).toEqual({ model: "homeview", stores: [] });
    expect(parseLiveKey("m:apple-tv-4k|s:R085")).toEqual({ model: "apple-tv-4k", stores: ["R085"] });
  });
});

describe("alerts: a rule on one of them is a rule like any other", () => {
  const us = STORES[0].storeNumber, uk = storesOf("uk")[0].storeNumber;
  it("the save request accepts them", () => {
    expect(Body.safeParse({ items: [{ model: "homeview", storage: "Wall-mounted", color: "Space Gray" }], storeNumbers: [us] }).success).toBe(true);
    expect(Body.safeParse({ items: [{ model: "apple-tv-4k", storage: "128GB", color: "Black" }], storeNumbers: [us] }).success).toBe(true);
    expect(Body.safeParse({ items: [{ model: "homepod", storage: "x", color: "y" }], storeNumbers: [us] }).success).toBe(false);
  });
  it("a store is offered what its country sells", () => {
    const de = storesOf("de")[0].storeNumber;
    expect(unsoldAt([{ model: "homeview", storage: "Tabletop", color: "Silver" }], [us])).toBeNull();
    expect(unsoldAt([{ model: "homeview", storage: "Tabletop", color: "Silver" }], [uk])).toBeNull();
    expect(unsoldAt([{ model: "apple-tv-4k", storage: "128GB", color: "Black" }], [uk, de])).toBeNull();
    expect(unsoldAt([{ model: "homeview", storage: "Tabletop", color: "Silver" }], [de])).toMatch(/is not sold at/);
    // A rule abroad resolves to that country's part and price.
    const w = { model: "homeview", storages: ["Wall-mounted"], colors: ["Silver"], storeNumbers: [uk] };
    expect(ruleConfig(w)).toMatchObject({ partNumber: "MDV64ZD/A", price: 299 });
    const rule: RuleRow = { id: "g3", userId: "u1", active: true, paused: false, createdAt: new Date("2026-12-07T00:00:00Z"), model: "apple-tv-4k", storages: ["128GB"], colors: ["Black"], storeNumbers: [de] };
    expect(targetsFromRules([rule], [{ userId: "u1", plan: "plus", status: "active", alertLimit: 10 }]).get(de)).toEqual(["MLFF4FD/A"]);
  });
  it("a saved rule resolves to its part and price, and matches only its own configuration", () => {
    const w = { model: "homeview", storages: ["Tabletop"], colors: ["Rose Pink"], storeNumbers: [us] };
    expect(ruleConfig(w)).toMatchObject({ partNumber: "MDH44LL/A", price: 299 });
    expect(ruleMatches(w, "homeview", "Tabletop", "Rose Pink", us)).toBe(true);
    expect(ruleMatches(w, "homeview", "Tabletop", "Silver", us)).toBe(false);
    expect(ruleMatches(w, "apple-tv-4k", "128GB", "Black", us)).toBe(false);
  });
  it("the alert setup offers them wherever they are sold", () => {
    const usCat = buildPhoneCatalog("us");
    expect(usCat.configs.homeview?.map((c) => c.partNumber).sort()).toEqual(HOMEVIEW);
    expect(usCat.configs["apple-tv-4k"]).toHaveLength(1);
    expect(usCat.configs.duo.length).toBeGreaterThan(0);
    const ukCat = buildPhoneCatalog("uk");
    expect(ukCat.configs.homeview?.map((c) => c.partNumber).sort()).toEqual(gearPartsOf("uk").filter((x) => x.startsWith("MD")).sort());
    expect(ukCat.configs["apple-tv-4k"]).toMatchObject([{ partNumber: "MLFF4B/A", price: 299 }]);
    const deCat = buildPhoneCatalog("de", "de");
    expect("homeview" in deCat.configs).toBe(false);
    expect(deCat.configs["apple-tv-4k"]).toHaveLength(1);
  });
  it("an 'Alert me' link on their pages opens the setup on them", () => {
    const q = (o: Record<string, string>) => (k: string) => o[k];
    expect(wizardStartFrom(q({ model: "homeview", storage: "Wall-mounted", color: "Silver" }))).toMatchObject({ requested: true, initialModel: "homeview", initialStorage: "Wall-mounted", initialColor: "Silver" });
    expect(wizardStartFrom(q({ model: "apple-tv-4k" }))).toMatchObject({ requested: true, initialModel: "apple-tv-4k" });
    const cat = buildPhoneCatalog("us");
    expect(startFromPool(q({ model: "homeview", storage: "Tabletop" }), [], cat.configs)).toMatchObject({ model: "homeview", storage: "Tabletop" });
    expect(startFromPool(q({ model: "homeview", storage: "Tabletop" }), [], buildPhoneCatalog("uk").configs)).toMatchObject({ model: "homeview", storage: "Tabletop" });
    // A country without the product ignores its options.
    expect(startFromPool(q({ model: "homeview", storage: "Tabletop" }), [], buildPhoneCatalog("de").configs)).toMatchObject({ model: "homeview", storage: undefined });
  });
});
