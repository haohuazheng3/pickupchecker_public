/**
 * Apple HomeView and Apple TV 4K (2026-12-06): tracked at US stores next to the three phones, without becoming
 * phones. What must hold: the phone lists, rounds and statistics are exactly what they were; the new parts are
 * polled on their own slow lane; a rule on one is a rule like any other.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  ALL_MODELS, ALL_PART_NUMBERS, CATALOG, COVERAGE, GEAR, GEAR_CATALOG, GEAR_PART_NUMBERS, MODELS, PART_INDEX, STORES,
  appleBuyUrl, catalogFor, catalogOf, colorsFor, gearOf, isGearKey, itemFor, modelByKey, modelKeyFor, partNumbersFor, partNumbersForStore, partNumbersOf,
  phoneKeyFor, productModelByKey, storagesFor, storesOf,
} from "@/lib/apple/catalog";
import { GEAR_PRODUCTS, PHONE_PRODUCTS, US, productBySlug, productFor, statePlace } from "@/lib/seo/products";
import { treeOf } from "@/lib/seo/tree";
import { facetsFor, indexStock, storeLines } from "@/lib/seo/productData";
import { productDescription, productJsonLdFor, productTitle } from "@/lib/seo/productCopy";
import { GEAR_EVERY_ROUNDS, buildGearTasks, buildTasks } from "@/lib/stock/sweep";
import { countryScope } from "@/lib/stock/queries";
import { notGear } from "@/lib/stock/phoneOnly";
import { targetsFromRules, type RuleRow, type SubRow } from "@/lib/stock/fastlane";
import { ruleMatches } from "@/lib/stock/notify";
import { Body, ruleConfig, unsoldAt } from "@/app/api/watches/route";
import { buildPhoneCatalog } from "@/components/alerts/catalog";
import { startFromPool } from "@/lib/alertStart";
import { wizardStartFrom } from "@/lib/wizardStart";
import { liveKey, parseLiveKey } from "@/lib/liveScope";
import { GEAR_CHECKS, GEAR_COPY, gearIntro } from "@/content/gear-pages";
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
  it("is the US only", () => {
    expect(gearOf("us")).toHaveLength(7);
    expect(gearOf("uk")).toHaveLength(0);
    expect(catalogFor("homeview", "uk")).toHaveLength(0);
    expect(partNumbersFor("homeview", [], [], "ca")).toHaveLength(0);
    const us = STORES[0], uk = storesOf("uk")[0];
    expect(partNumbersForStore(us.storeNumber, "homeview", ["Tabletop"], ["Silver"])).toEqual(["MDH14LL/A"]);
    expect(partNumbersForStore(uk.storeNumber, "homeview", ["Tabletop"], ["Silver"])).toEqual([]);
  });
  it("links to Apple's own buy pages", () => {
    expect(appleBuyUrl(itemFor("MDH14LL/A")!)).toBe("https://www.apple.com/shop/buy-home/apple-homeview");
    expect(appleBuyUrl(itemFor(TV)!)).toBe("https://www.apple.com/shop/buy-tv/apple-tv-4k");
  });
});

describe("polling: a rotating slow lane beside the phones' round", () => {
  it("leaves the default round at 84 phone requests", () => {
    const t = buildTasks();
    expect(t).toHaveLength(COVERAGE.length * 2);
    expect(t.every((x) => x.parts.every((p) => ALL_PART_NUMBERS.includes(p)))).toBe(true);
  });
  it("asks the seven parts at every anchor once per pass, a quarter of them a round", () => {
    const seen = new Map<string, number>();
    for (let round = 0; round < GEAR_EVERY_ROUNDS; round++) {
      const t = buildGearTasks(round);
      expect(t.length).toBeGreaterThanOrEqual(Math.floor(COVERAGE.length / GEAR_EVERY_ROUNDS));
      expect(t.length).toBeLessThanOrEqual(Math.ceil(COVERAGE.length / GEAR_EVERY_ROUNDS));
      for (const x of t) {
        expect(x.parts).toEqual(GEAR_PART_NUMBERS);
        expect(x.batchIndex).toBe(2); // after the phones' two batches
        expect(x.store).toBeUndefined();
        seen.set(x.anchor.location, (seen.get(x.anchor.location) ?? 0) + 1);
      }
    }
    expect(seen.size).toBe(COVERAGE.length);
    expect([...seen.values()].every((n) => n === 1)).toBe(true);
    // The next pass starts over with the same slice.
    expect(buildGearTasks(GEAR_EVERY_ROUNDS).map((x) => x.anchor.location)).toEqual(buildGearTasks(0).map((x) => x.anchor.location));
  });
  it("can be turned off, and a slower pass asks fewer anchors a round", () => {
    expect(buildGearTasks(3, 0)).toEqual([]);
    expect(buildGearTasks(3, Number.NaN)).toEqual([]);
    expect(buildGearTasks(0, 6).length).toBeLessThanOrEqual(Math.ceil(COVERAGE.length / 6));
    expect(buildGearTasks(0, 1)).toHaveLength(COVERAGE.length);
  });
  it("the poller's full round is the phones plus that slice; the spare egress stays phones only", () => {
    const src = readFileSync(join(process.cwd(), "poller", "main.ts"), "utf8");
    expect(src).toContain("[...buildTasks(), ...buildGearTasks(sweepsSinceStart, GEAR_EVERY)]");
    expect(src).toContain("fallbackOrder(buildTasks())");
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
  it("another country's store list is left as it was", () => {
    const uk = storesOf("uk").slice(0, 2).map((s) => s.storeNumber);
    expect(countryScope("uk", uk, null)).toEqual({ stores: uk, parts: null });
  });
  it("notGear() names the seven parts", () => {
    const q = new PgDialect().sqlToQuery(notGear());
    expect(q.sql).toMatch(/^part_number not in \(\$1(, \$\d){6}\)$/);
    expect(q.params).toEqual(GEAR_PART_NUMBERS);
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
  it("only the US tree has them; another country answers with a phone", () => {
    expect(treeOf("us").productBySlug("apple-homeview")).toBeDefined();
    expect(treeOf("uk").productBySlug("apple-homeview")).toBeUndefined();
    expect(isGearKey(treeOf("uk").productFor("homeview").model)).toBe(false);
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
  it("titles, descriptions and structured data read as the product", () => {
    const p = productBySlug("apple-homeview")!;
    const tx = statePlace("Texas")!;
    expect(productTitle(p, US, 12)).toContain("Apple HomeView");
    expect(productTitle(p, tx, 2)).toBe("Apple HomeView in stock in Texas: 2 of " + tx.stores.length);
    expect(productDescription(p, US, 12, { week: 3 } as never)).toContain("Apple HomeView pickup stock: 12 of 269 US Apple Stores");
    expect(productJsonLdFor(p, US, 12)).toMatchObject({ name: "Apple HomeView", model: "Apple HomeView", offers: { "@type": "AggregateOffer", lowPrice: 299, highPrice: 299, offerCount: 6 } });
    expect(productJsonLdFor(productBySlug("apple-tv-4k")!, US, 0)).toMatchObject({ sku: TV, offers: { "@type": "Offer", price: 299, availability: "https://schema.org/OutOfStock" } });
  });
  it("says how often these are checked, without promising the phones' rhythm", () => {
    expect(GEAR_CHECKS).toBe("Every store is checked about once a minute; a store on a paid alert, every 5 seconds.");
    expect(gearIntro("homeview", "Apple HomeView", 0, 269)).toMatch(/^No US Apple Store lists the Apple HomeView for pickup right now\. /);
    expect(gearIntro("apple-tv-4k", "Apple TV 4K", 7, 269)).toMatch(/^7 of 269 US Apple Stores list the Apple TV 4K for pickup right now\. .*128GB, \$299\. Every store is checked about once a minute/);
    for (const g of GEAR) expect(GEAR_COPY[g.key].faq.length).toBeGreaterThanOrEqual(3);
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
  it("a store outside the US does not sell them", () => {
    expect(unsoldAt([{ model: "homeview", storage: "Tabletop", color: "Silver" }], [us])).toBeNull();
    expect(unsoldAt([{ model: "homeview", storage: "Tabletop", color: "Silver" }], [uk])).toMatch(/is not sold at/);
  });
  it("a saved rule resolves to its part and price, and matches only its own configuration", () => {
    const w = { model: "homeview", storages: ["Tabletop"], colors: ["Rose Pink"], storeNumbers: [us] };
    expect(ruleConfig(w)).toMatchObject({ partNumber: "MDH44LL/A", price: 299 });
    expect(ruleMatches(w, "homeview", "Tabletop", "Rose Pink", us)).toBe(true);
    expect(ruleMatches(w, "homeview", "Tabletop", "Silver", us)).toBe(false);
    expect(ruleMatches(w, "apple-tv-4k", "128GB", "Black", us)).toBe(false);
  });
  it("the alert setup offers them in the US only", () => {
    const usCat = buildPhoneCatalog("us");
    expect(usCat.configs.homeview?.map((c) => c.partNumber).sort()).toEqual(HOMEVIEW);
    expect(usCat.configs["apple-tv-4k"]).toHaveLength(1);
    expect(usCat.configs.duo.length).toBeGreaterThan(0);
    const ukCat = buildPhoneCatalog("uk");
    expect("homeview" in ukCat.configs).toBe(false);
    expect("apple-tv-4k" in ukCat.configs).toBe(false);
  });
  it("an 'Alert me' link on their pages opens the setup on them", () => {
    const q = (o: Record<string, string>) => (k: string) => o[k];
    expect(wizardStartFrom(q({ model: "homeview", storage: "Wall-mounted", color: "Silver" }))).toMatchObject({ requested: true, initialModel: "homeview", initialStorage: "Wall-mounted", initialColor: "Silver" });
    expect(wizardStartFrom(q({ model: "apple-tv-4k" }))).toMatchObject({ requested: true, initialModel: "apple-tv-4k" });
    const cat = buildPhoneCatalog("us");
    expect(startFromPool(q({ model: "homeview", storage: "Tabletop" }), [], cat.configs)).toMatchObject({ model: "homeview", storage: "Tabletop" });
    // A country without them ignores the product's options.
    expect(startFromPool(q({ model: "homeview", storage: "Tabletop" }), [], buildPhoneCatalog("uk").configs)).toMatchObject({ model: "homeview", storage: undefined });
  });
});
