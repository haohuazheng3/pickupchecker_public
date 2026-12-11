/**
 * Which restock-times pages the other tracked products have (Apple HomeView, Apple TV 4K), and where a URL that is
 * not one of them goes. Pure and database-free, so the proxy (seo/routes.ts), the sitemap, llms.txt, the links and
 * the pages (components/pages/GearTimesPage.tsx) all read the same list.
 *
 * Every product of the stock tree is a subject of its own — the model, each style, each configuration — so that
 * "When is the Apple HomeView Wall-mounted Space Gray restocked?" has a page that answers exactly that:
 *
 *   /{slug}                      the country page, slug = "{product slug}-restock-times"
 *   /{slug}/{region}[/{city}]    a place page — the whole model only (one version in one city is its stock page)
 *
 * under every country prefix that sells the product, and under the native versions of those countries. The places
 * follow the /stores rule exactly (placeTarget: one page per place): a region page where the region's /stores page
 * is its own, a city page where the city has two or more stores. Any other place URL answers with the page the place
 * collapses into: the product's stock page at the only store, the city's page, or the country's page.
 *
 * The two model pages of the US and of each country's English tree were there first
 * (components/pages/GearQuestionPage.tsx, content/gear-questions.ts) and keep their template; GearTimesPage draws
 * everything else.
 */
import { GEAR, citiesWithStores, isGearKey, placeTarget, statesWithStores, type GearKey, type Store } from "../apple/catalog";
import { ALL_CODES, prefixOf, type CountryCode } from "../apple/countries";
import { GEAR_PRODUCTS, productPath, storePlace, type Place, type Product } from "../seo/products";
import { treeOf } from "../seo/tree";

export interface GearTimesSubject {
  key: GearKey;
  /** The product's slug in the stock tree: "apple-homeview", "apple-homeview-tabletop-silver". */
  productSlug: string;
  /** The page's first path segment: "apple-homeview-tabletop-silver-restock-times". */
  slug: string;
  /** One style or configuration of a model: country pages only. */
  version: boolean;
}

/** Every subject: each model, then its styles and configurations (the stock tree's own order). */
export const GEAR_TIMES_SUBJECTS: GearTimesSubject[] = GEAR_PRODUCTS.map((p) => ({ key: p.model as GearKey, productSlug: p.slug, slug: `${p.slug}-restock-times`, version: p.kind !== "model" }));
const BY_SLUG = new Map(GEAR_TIMES_SUBJECTS.map((s) => [s.slug, s]));
const BY_PRODUCT = new Map(GEAR_TIMES_SUBJECTS.map((s) => [s.productSlug, s]));

/** The version pages' slugs: top-level routes of their own (seo/routes.ts TOP_LEVEL; the model slugs are gear-questions'). */
export const GEAR_TIMES_VERSION_SLUGS: string[] = GEAR_TIMES_SUBJECTS.filter((s) => s.version).map((s) => s.slug);
export const GEAR_TIMES_SLUGS: string[] = GEAR_TIMES_SUBJECTS.map((s) => s.slug);

export function gearTimesSubject(slug: string): GearTimesSubject | undefined {
  return BY_SLUG.get(slug);
}
/** The subject of a product of the stock tree (any country's: the slugs are the same). */
export function gearTimesSubjectOf(product: Pick<Product, "slug" | "model">): GearTimesSubject | undefined {
  return isGearKey(product.model) ? BY_PRODUCT.get(product.slug) : undefined;
}
/** The subject's product in a country's tree; undefined where the country does not sell it. */
export function gearTimesProduct(s: GearTimesSubject, cc: CountryCode): Product | undefined {
  return treeOf(cc).productBySlug(s.productSlug);
}
export function gearTimesSold(s: GearTimesSubject, cc: CountryCode): boolean {
  return Boolean(gearTimesProduct(s, cc));
}
/** The countries with the subject's page, the US first. */
export function gearTimesCountries(s: GearTimesSubject): CountryCode[] {
  return ALL_CODES.filter((cc) => gearTimesSold(s, cc));
}
/** A model's subjects: the model itself, then its versions (empty for a product with one version). */
export function gearTimesVersions(key: GearKey, cc: CountryCode): GearTimesSubject[] {
  return GEAR_TIMES_SUBJECTS.filter((s) => s.key === key && s.version && gearTimesSold(s, cc));
}
export function gearTimesModel(key: GearKey): GearTimesSubject {
  return BY_PRODUCT.get(GEAR.find((g) => g.key === key)!.slug)!;
}

/** /{cc}/{slug}[/{region}[/{city}]], in its English form (pathInLocale / localizePath give the native one). */
export function gearTimesPath(s: GearTimesSubject, cc: CountryCode, segments: string[] = []): string {
  return `${prefixOf(cc)}/${[s.slug, ...segments].join("/")}`;
}

/** A place with a restock-times page of its own. */
export interface GearTimesPlace {
  level: "region" | "city";
  /** English data names. */
  region: string;
  city?: string;
  regionSlug: string;
  citySlug?: string;
  stores: Store[];
  /** This page, English form. */
  path: string;
}

/**
 * Resolve /{cc}/{slug}/{region}[/{city}]: the place's own page (`page`), or where the URL 308s (`redirect`);
 * null = a real 404 (no such place, a version's place, a country that does not sell the product).
 */
export function gearTimesTarget(s: GearTimesSubject, cc: CountryCode, regionSlug: string, citySlug?: string): { page: GearTimesPlace } | { redirect: string } | null {
  if (s.version) return null;
  const product = gearTimesProduct(s, cc);
  if (!product) return null;
  const t = placeTarget(cc, regionSlug, citySlug);
  if (!t || t.level === "country") return null;
  if (!t.indexable) {
    if (t.kind === "store") return { redirect: productPath(product, storePlace(t.stores[0])) };
    if (t.kind === "stores") return { redirect: gearTimesPath(s, cc) };
    return { redirect: t.path.replace(`${prefixOf(cc)}/stores/`, `${prefixOf(cc)}/${s.slug}/`) };
  }
  const segments = citySlug !== undefined ? [regionSlug, citySlug] : [regionSlug];
  return { page: { level: t.level, region: t.region!, city: t.city, regionSlug, citySlug, stores: t.stores, path: gearTimesPath(s, cc, segments) } };
}

const PLACES = new Map<string, { regions: GearTimesPlace[]; cities: GearTimesPlace[] }>();
/** Every place page of a subject in a country: its regions (alphabetical), then its cities (by region, then name). */
export function gearTimesPlaces(s: GearTimesSubject, cc: CountryCode): { regions: GearTimesPlace[]; cities: GearTimesPlace[] } {
  const key = `${s.slug}|${cc}`;
  let out = PLACES.get(key);
  if (!out) {
    const pageOf = (r: ReturnType<typeof gearTimesTarget>) => (r && "page" in r ? r.page : null);
    const some = (x: GearTimesPlace | null): x is GearTimesPlace => Boolean(x);
    out = s.version || !gearTimesSold(s, cc)
      ? { regions: [], cities: [] }
      : {
        regions: statesWithStores(cc).map((r) => pageOf(gearTimesTarget(s, cc, r.slug))).filter(some),
        cities: citiesWithStores(cc).map((c) => pageOf(gearTimesTarget(s, cc, c.stateSlug, c.slug))).filter(some),
      };
    PLACES.set(key, out);
  }
  return out;
}

/**
 * The restock-times page that covers a place of the stock tree for a product (English form): the place's own page
 * where it has one, else the nearest one above it (a store → its city → its region → its country). A version has
 * its country page only. null where the product has no such page (a phone).
 */
export function gearTimesHrefFor(product: Pick<Product, "slug" | "model">, place: Pick<Place, "level" | "stateSlug" | "citySlug" | "country">): string | null {
  const s = gearTimesSubjectOf(product);
  const cc = place.country ?? "us";
  if (!s || !gearTimesSold(s, cc)) return null;
  if (!s.version && place.level !== "country" && place.stateSlug) {
    const city = place.citySlug ? gearTimesTarget(s, cc, place.stateSlug, place.citySlug) : null;
    if (city && "page" in city) return city.page.path;
    const region = gearTimesTarget(s, cc, place.stateSlug);
    if (region && "page" in region) return region.page.path;
    // A one-city region's own URL 308s to its city's page: link straight there.
    if (region && "redirect" in region && region.redirect.startsWith(`${gearTimesPath(s, cc)}/`)) return region.redirect;
  }
  return gearTimesPath(s, cc);
}
