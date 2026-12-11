import type { MetadataRoute } from "next";
import { ALL_MODELS, MODELS, STORES, catalogFor, isGearKey, statesWithStores, citiesWithStores, storePath, cityPath, hasStatePage, storesOf, placeTarget, mapPath, restocksPath } from "@/lib/apple/catalog";
import { INTL_CODES, prefixOf, type CountryCode } from "@/lib/apple/countries";
import { latestEventPerStore } from "@/lib/stock/queries";
import { PRODUCTS, US, productPath } from "@/lib/seo/products";
import { treeOf } from "@/lib/seo/tree";
import { NATIVE_LOCALES, pathInLocale } from "@/lib/i18n/locales";
import { restockPlacePages } from "@/lib/content/restockPlaces";
import { GEAR_QUESTIONS, GEAR_QUESTION_SLUGS } from "@/content/gear-questions";
import { GEAR_TIMES_SUBJECTS, gearTimesPath, gearTimesPlaces, gearTimesSold } from "@/lib/content/gearTimesPlaces";

/** Regenerated hourly: lastModified of a store/city/state page is its latest real availability event when one is known. */
export const revalidate = 3600;

type Entry = MetadataRoute.Sitemap[number];

/**
 * Another country's indexable pages (seo.md §12): its home, its store index (unless it collapses into the only
 * store), every region and city page that is its place's page (placeTarget), every store, the three model
 * pages, the restock log, the map, the restock-times page and its region and city versions. Nothing that redirects
 * or is noindex.
 */
export function countryEntries(cc: Exclude<CountryCode, "us">, base: string, now: Date, latestOf: (storeNumbers: string[]) => Date, english = true): Entry[] {
  const p = prefixOf(cc);
  const stores = storesOf(cc);
  const out: Entry[] = [{ url: `${base}${p}`, lastModified: latestOf(stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.9 }];
  if (placeTarget(cc)?.indexable) out.push({ url: `${base}${p}/stores`, lastModified: latestOf(stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.85 });
  for (const r of statesWithStores(cc)) {
    const t = placeTarget(cc, r.slug);
    if (t?.indexable) out.push({ url: `${base}${t.path}`, lastModified: latestOf(t.stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.85 });
  }
  for (const c of citiesWithStores(cc)) {
    const t = placeTarget(cc, c.stateSlug, c.slug);
    if (t?.indexable) out.push({ url: `${base}${t.path}`, lastModified: latestOf(t.stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.8 });
  }
  for (const s of stores) out.push({ url: `${base}${storePath(s)}`, lastModified: latestOf([s.storeNumber]), changeFrequency: "hourly", priority: 0.8 });
  for (const m of MODELS) out.push({ url: `${base}${p}/stock/${m.slug}`, lastModified: now, changeFrequency: "always", priority: 0.75 });
  const t = treeOf(cc);
  // The other tracked products the country sells (Apple TV 4K everywhere, Apple HomeView in four of them).
  for (const pr of t.products.filter((x) => x.kind === "model" && isGearKey(x.model))) out.push({ url: `${base}${productPath(pr, t.root)}`, lastModified: now, changeFrequency: "always", priority: 0.7 });
  // Every storage, colour and exact configuration page of the country (indexable since 2026-11-18, owner).
  for (const pr of t.products.filter((x) => x.kind !== "model")) out.push({ url: `${base}${productPath(pr, t.root)}`, lastModified: now, changeFrequency: "hourly", priority: 0.5 });
  out.push({ url: `${base}${restocksPath(cc)}`, lastModified: now, changeFrequency: "hourly", priority: 0.5 });
  out.push({ url: `${base}${mapPath(cc)}`, lastModified: now, changeFrequency: "hourly", priority: 0.5 });
  // The country's restock-times question page (seo.md §13): its numbers change with every restock.
  out.push({ url: `${base}${p}/iphone-duo-restock-times`, lastModified: latestOf(stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.7 });
  // …and its regions' and cities' own versions, one per place with a /stores page of its own (restockPlaces.ts).
  const places = restockPlacePages(cc);
  for (const pl of [...places.regions, ...places.cities]) out.push({ url: `${base}${pl.path}`, lastModified: latestOf(pl.stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.65 });
  // The restock-times pages of each other tracked product the country sells (lib/content/gearTimesPlaces.ts): the
  // model's country page, one per style and configuration, and the model's region and city pages (the /stores rule).
  // The native versions of the country carry the same set.
  for (const s of GEAR_TIMES_SUBJECTS.filter((x) => gearTimesSold(x, cc))) {
    out.push({ url: `${base}${gearTimesPath(s, cc)}`, lastModified: now, changeFrequency: "hourly", priority: s.version ? 0.55 : 0.65 });
    const places = gearTimesPlaces(s, cc);
    for (const pl of [...places.regions, ...places.cities]) out.push({ url: `${base}${pl.path}`, lastModified: now, changeFrequency: "hourly", priority: 0.6 });
  }
  // "Which Apple HomeView version restocks most" where the country sells it (content/gear-questions.ts): written in
  // English, so the native versions of the country skip it.
  for (const q of !english ? [] : GEAR_QUESTIONS.filter((x) => x.kind === "restocks-most" && catalogFor(x.key, cc).length > 0)) {
    out.push({ url: `${base}${p}/${q.slug}`, lastModified: now, changeFrequency: "hourly", priority: 0.6 });
  }
  // The decision pages (seo.md §16): which configuration and the API (the shortage and channels pages were retired 2026-11-08).
  for (const slug of ["which-iphone-duo-restocks-most", "iphone-duo-stock-api"]) {
    out.push({ url: `${base}${p}/${slug}`, lastModified: latestOf(stores.map((s) => s.storeNumber)), changeFrequency: "hourly", priority: 0.7 });
  }
  return out;
}

/**
 * The iPhone Duo question pages (seo.md §13): one answer page per question people put to search and answer
 * engines. Their numbers are live, so they change with the restock log.
 */
export const QUESTION_PAGES = ["/iphone-duo-restock-times", "/iphone-duo-sell-out-times", "/iphone-duo-stock-alerts", "/iphone-duo-near-me", "/which-iphone-duo-restocks-most", "/apple-store-pickup-availability-explained", "/how-to-grab-an-iphone-duo-restock", "/iphone-duo-back-in-stock", "/iphone-duo-stock-checker", "/where-to-buy-iphone-duo", "/iphone-duo-stock-api", "/iphone-duo-restock-alert-app"] as const;

/**
 * The proof pages (2026-11-09): the live service report (its figures change every hour) and the dated comparison of
 * iPhone stock trackers (our own row is live; the others change when they are re-read).
 */
export const PROOF_PAGES = ["/service-report", "/iphone-stock-tracker-comparison"] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pickupchecker.com";
  const now = new Date();
  const [latest, ...intlLatest] = await Promise.all([latestEventPerStore(), ...INTL_CODES.map((cc) => latestEventPerStore(cc))]);
  const all = Object.assign({}, latest, ...intlLatest) as Record<string, string>;
  const latestOf = (storeNumbers: string[]): Date => {
    let best: Date | null = null;
    for (const n of storeNumbers) { const iso = all[n]; if (iso) { const d = new Date(iso); if (!best || d > best) best = d; } }
    return best ?? now;
  };
  const statics = ["", "/how-it-works", "/pricing", "/install", "/map", "/restocks", "/about", "/research/iphone-duo-week-2026-11-07", "/contact", "/privacy", "/terms", "/refunds", "/stores"].map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.6 }));
  const questions = QUESTION_PAGES.map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: "hourly" as const, priority: 0.8 }));
  // The same questions for Apple HomeView and Apple TV 4K (one template, components/pages/GearQuestionPage.tsx).
  const gearQuestions = GEAR_QUESTION_SLUGS.map((slug) => ({ url: `${base}/${slug}`, lastModified: now, changeFrequency: "hourly" as const, priority: 0.75 }));
  // …and beyond the two national restock-times pages (lib/content/gearTimesPlaces.ts): one page per Apple HomeView style
  // and configuration, and for each model one per state with a page of its own and per two-plus-store city.
  const gearTimes = GEAR_TIMES_SUBJECTS.flatMap((s) => {
    const places = gearTimesPlaces(s, "us");
    return [
      ...(s.version ? [{ url: `${base}${gearTimesPath(s, "us")}`, lastModified: now, changeFrequency: "hourly" as const, priority: 0.6 }] : []),
      ...[...places.regions, ...places.cities].map((pl) => ({ url: `${base}${pl.path}`, lastModified: now, changeFrequency: "hourly" as const, priority: 0.65 })),
    ];
  });
  const proofs = PROOF_PAGES.map((p) => ({ url: `${base}${p}`, lastModified: now, changeFrequency: p === "/service-report" ? ("hourly" as const) : ("weekly" as const), priority: 0.7 }));
  // "When does the iPhone Duo restock in {state / city}?" (docs/research.md §8.3 B): one page per US state with a page of
  // its own and per two-plus-store city, under the national restock-times page; its numbers change with every restock.
  const restockPlaces = [
    ...statesWithStores().filter((s) => hasStatePage(s.name)).map((s) => ({ url: `${base}/iphone-duo-restock-times/${s.slug}`, lastModified: latestOf(STORES.filter((x) => x.state === s.name).map((x) => x.storeNumber)), changeFrequency: "hourly" as const, priority: 0.75 })),
    ...citiesWithStores().filter((c) => c.stores.length > 1).map((c) => ({ url: `${base}/iphone-duo-restock-times/${c.stateSlug}/${c.slug}`, lastModified: latestOf(c.stores.map((x) => x.storeNumber)), changeFrequency: "hourly" as const, priority: 0.75 })),
  ];
  // The three phones, then the other tracked products (Apple HomeView, Apple TV 4K).
  const models = ALL_MODELS.map((m) => ({ url: `${base}/stock/${m.slug}`, lastModified: now, changeFrequency: "always" as const, priority: 0.8 }));
  const states = statesWithStores().filter((s) => hasStatePage(s.name)).map((s) => ({ url: `${base}/stores/${s.slug}`, lastModified: latestOf(STORES.filter((x) => x.state === s.name).map((x) => x.storeNumber)), changeFrequency: "hourly" as const, priority: 0.9 }));
  const cities = citiesWithStores().filter((c) => c.stores.length > 1).map((c) => ({ url: `${base}${cityPath(c.state, c.name)}`, lastModified: latestOf(c.stores.map((x) => x.storeNumber)), changeFrequency: "hourly" as const, priority: 0.85 }));
  const stores = STORES.map((s) => ({ url: `${base}${storePath(s)}`, lastModified: latestOf([s.storeNumber]), changeFrequency: "hourly" as const, priority: 0.8 }));

  // Product pages: the national page of every storage size, colour and exact configuration (the models are above).
  // Every product page is indexable since 2026-11-18 (owner: "所有页面都对谷歌 index"); the place-level ones are in
  // /sitemap-places.xml and /sitemap-store-products.xml (lib/seo/productPages.ts), which robots.txt lists next to this one.
  const products: MetadataRoute.Sitemap = PRODUCTS.filter((p) => p.kind !== "model").map((p) => ({ url: `${base}${productPath(p, US)}`, lastModified: now, changeFrequency: "hourly" as const, priority: 0.5 }));
  const countries = INTL_CODES.flatMap((cc) => countryEntries(cc, base, now, latestOf));
  // Each country's pages in its own languages (docs/i18n.md §6): the same set under /{lang}-{cc}.
  const natives = NATIVE_LOCALES.flatMap((loc) => countryEntries(loc.cc as Exclude<CountryCode, "us">, base, now, latestOf, false).map((e) => ({ ...e, url: `${base}${pathInLocale(e.url.slice(base.length), loc)}` })));
  return [...statics, ...questions, ...gearQuestions, ...gearTimes, ...proofs, ...restockPlaces, ...models, ...states, ...cities, ...stores, ...products, ...countries, ...natives];
}
