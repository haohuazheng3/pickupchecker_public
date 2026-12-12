/**
 * The product × place page tree under /stock (other countries: the same tree under /{cc}/stock, built by
 * seo/tree.ts from that country's catalogue and stores; a Place or Product carrying `country` links there):
 *
 *   /stock/{product}                               the whole US
 *   /stock/{product}/{state}                       one state
 *   /stock/{product}/{state}/{city}                one city (only cities with 2+ stores; a one-store
 *                                                  city redirects to its store)
 *   /stock/{product}/{state}/{city}/{store}        one store
 *
 * A product is a model ("iphone-duo"), a model in one storage ("iphone-duo-512gb"), in one color
 * ("iphone-duo-night-sky") or one exact configuration ("iphone-duo-512gb-night-sky"): 3 + 12 + 10 + 40 = 65.
 * Every page links to its neighbours along both axes, so moving between them is one tap.
 *
 * The US tree also carries Apple's other tracked products (catalog-core GEAR): Apple HomeView as a model, its two
 * styles (the `storage` slot: "apple-homeview-tabletop", "apple-homeview-wall-mounted") and its six finishes
 * ("apple-homeview-tabletop-silver"); Apple TV 4K, sold in one configuration, as the model page alone; Mac Studio as
 * a model and its two chips ("mac-studio-m5-max", "mac-studio-m5-ultra"), each of which is one configuration.
 */
import { ALL_MODELS, GEAR, MODELS, STORES, STATE_CODES, catalogFor, citiesWithStores, citySlug, colorsFor, stateSlug, stateCodeOf, storagesFor, storeTimeZone, type ProductKey, type Store, appleName } from "../apple/catalog-us";
import { prefixOf, type CountryCode } from "../apple/countries";

export type ProductKind = "model" | "storage" | "color" | "config";

export interface Product {
  slug: string;
  kind: ProductKind;
  /** A phone, or one of the other tracked products (isGearKey). */
  model: ProductKey;
  /** A phone's storage; an Apple HomeView's style ("Tabletop", "Wall-mounted"). */
  storage?: string;
  color?: string;
  /** "iPhone Duo 512GB Night Sky" */
  name: string;
  /** "Duo 512GB Night Sky" */
  short: string;
  /** "512GB Night Sky", "512GB", "Night Sky" or "" for a whole model. */
  variant: string;
  /** Apple part numbers covered, storage then color order (of `country`'s catalogue). */
  parts: string[];
  /** Absent = the US. */
  country?: CountryCode;
}

export function slugPart(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function productSlug(model: ProductKey, storage?: string, color?: string): string {
  const m = ALL_MODELS.find((x) => x.key === model)!;
  return [m.slug, storage ? slugPart(storage) : null, color ? slugPart(color) : null].filter(Boolean).join("-");
}

function make(model: ProductKey, storage?: string, color?: string): Product {
  const m = ALL_MODELS.find((x) => x.key === model)!;
  const variant = [storage, color].filter(Boolean).join(" ");
  const kind: ProductKind = storage && color ? "config" : storage ? "storage" : color ? "color" : "model";
  const parts = catalogFor(model).filter((c) => (!storage || c.storage === storage) && (!color || c.color === color)).map((c) => c.partNumber);
  return { slug: productSlug(model, storage, color), kind, model, storage, color, name: variant ? `${m.name} ${variant}` : m.name, short: variant ? `${m.short} ${variant}` : m.short, variant, parts };
}

/** The phones, model by model: the model, its storages, its colors, then every configuration. */
export const PHONE_PRODUCTS: Product[] = MODELS.flatMap((m) => [
  make(m.key),
  ...storagesFor(m.key).map((s) => make(m.key, s)),
  ...colorsFor(m.key).map((c) => make(m.key, undefined, c)),
  ...catalogFor(m.key).map((c) => make(m.key, c.storage, c.color)),
]);
/**
 * Which pages a product that is not a phone gets from its configurations (the US tree and every country's): the
 * model, then (only where it comes in more than one configuration) its styles and each configuration. A style sold
 * in a single finish is its configuration already (the Mac Studio's two chips, silver only), so it gets no second
 * page under the finish's name. No colour-only pages: "Silver" across a tabletop and a wall-mounted display is not
 * something anyone shops for.
 */
export function gearVariants(configs: { storage: string; color: string }[]): { storage: string; color?: string }[] {
  if (configs.length < 2) return [];
  const styles = [...new Set(configs.map((c) => c.storage))];
  const finishes = (style: string) => configs.filter((c) => c.storage === style).length;
  return [
    ...(styles.length > 1 ? styles.map((s) => ({ storage: s })) : []),
    ...configs.filter((c) => styles.length < 2 || finishes(c.storage) > 1).map((c) => ({ storage: c.storage, color: c.color })),
  ];
}
export const GEAR_PRODUCTS: Product[] = GEAR.flatMap((m) => [make(m.key), ...gearVariants(catalogFor(m.key)).map((v) => make(m.key, v.storage, v.color))]);
/** Every product page of the US tree, phones first. */
export const PRODUCTS: Product[] = [...PHONE_PRODUCTS, ...GEAR_PRODUCTS];
const BY_SLUG = new Map(PRODUCTS.map((p) => [p.slug, p]));

export function productBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}

/** The product for a model and (optional) storage / color; an option the model does not have is dropped. */
export function productFor(model: ProductKey, storage?: string, color?: string): Product {
  const s = storage && storagesFor(model).includes(storage) ? storage : undefined;
  const c = color && colorsFor(model).includes(color) ? color : undefined;
  return BY_SLUG.get(productSlug(model, s, c)) ?? BY_SLUG.get(productSlug(model, s)) ?? BY_SLUG.get(productSlug(model))!;
}

/* ------------------------------------------------------------------ places */

/** "country" = the whole country (the US, or `country`); "state" = a state or another country's region. */
export type PlaceLevel = "country" | "state" | "city" | "store";

export interface Place {
  level: PlaceLevel;
  /** URL segments after the product slug. */
  segments: string[];
  /** "the US", "Texas", "Austin, TX", "Apple Barton Creek" */
  name: string;
  /** Breadcrumb label: "US", "Texas", "Austin", "Barton Creek" */
  label: string;
  stores: Store[];
  state?: string;
  stateSlug?: string;
  stateCode?: string;
  city?: string;
  citySlug?: string;
  store?: Store;
  tz: string;
  lat: number;
  lng: number;
  /** Absent = the US. */
  country?: CountryCode;
}

const mid = (stores: Store[]) => ({ lat: stores.reduce((a, s) => a + s.lat, 0) / Math.max(1, stores.length), lng: stores.reduce((a, s) => a + s.lng, 0) / Math.max(1, stores.length) });

export const US: Place = { level: "country", segments: [], name: "the US", label: "US", stores: STORES, tz: "America/New_York", ...mid(STORES) };

export function statePlace(stateName: string): Place | null {
  const stores = STORES.filter((s) => s.state === stateName);
  if (stores.length === 0) return null;
  const code = STATE_CODES[stateName] ?? stateName.slice(0, 2).toUpperCase();
  return { level: "state", segments: [stateSlug(stateName)], name: stateName, label: stateName, stores, state: stateName, stateSlug: stateSlug(stateName), stateCode: code, tz: storeTimeZone(stores[0]), ...mid(stores) };
}

/** A city page exists only where a city has two or more stores; otherwise the store page is the city page. */
export function cityPlace(stateName: string, city: string): Place | null {
  const stores = STORES.filter((s) => s.state === stateName && s.city === city).sort((a, b) => a.name.localeCompare(b.name));
  if (stores.length < 2) return null;
  const code = STATE_CODES[stateName] ?? stateName.slice(0, 2).toUpperCase();
  return { level: "city", segments: [stateSlug(stateName), citySlug(city)], name: `${city}, ${code}`, label: city, stores, state: stateName, stateSlug: stateSlug(stateName), stateCode: code, city, citySlug: citySlug(city), tz: storeTimeZone(stores[0]), ...mid(stores) };
}

/** Any country's store (its page links stay in its country's tree). */
export function storePlace(store: Store): Place {
  const intl = store.country && store.country !== "us";
  const code = intl ? stateCodeOf(store) : (STATE_CODES[store.state] ?? store.state.slice(0, 2).toUpperCase());
  return { level: "store", segments: [stateSlug(store.state), citySlug(store.city), store.slug], name: `${appleName(store)}`, label: store.name, stores: [store], state: store.state, stateSlug: stateSlug(store.state), stateCode: code, city: store.city, citySlug: citySlug(store.city), store, tz: storeTimeZone(store), lat: store.lat, lng: store.lng, ...(intl ? { country: store.country } : {}) };
}

/** Cities with two or more stores (the only city pages in the product tree). */
export function multiStoreCities() {
  return citiesWithStores().filter((c) => c.stores.length > 1);
}

/** URL segments → place; a one-store city answers with the segments of its store. */
export function resolvePlace(segments: string[]): Place | { redirect: string[] } | null {
  if (segments.length === 0) return US;
  const state = STORES.find((s) => stateSlug(s.state) === segments[0])?.state;
  if (!state) return null;
  if (segments.length === 1) return statePlace(state);
  const inCity = STORES.filter((s) => s.state === state && citySlug(s.city) === segments[1]);
  if (inCity.length === 0) return null;
  if (segments.length === 2) return inCity.length === 1 ? { redirect: storePlace(inCity[0]).segments } : cityPlace(state, inCity[0].city);
  if (segments.length === 3) {
    const store = inCity.find((s) => s.slug === segments[2]);
    return store ? storePlace(store) : null;
  }
  return null;
}

/** The chain of places from the US down to this one (one-store cities are skipped). */
export function placeChain(place: Place): Place[] {
  const out: Place[] = [US];
  if (place.level === "country") return out;
  out.push(statePlace(place.state!)!);
  if (place.level === "state") return out;
  const city = cityPlace(place.state!, place.city!);
  if (city) out.push(city);
  if (place.level === "store") out.push(place);
  return out;
}

/** The page of a product at a place; the place's country (else the product's) gives the prefix: /stock/… or /uk/stock/…. */
export function productPath(product: Pick<Product, "slug"> & { country?: CountryCode }, place: Pick<Place, "segments"> & { country?: CountryCode } = US): string {
  return `${prefixOf(place.country ?? product.country ?? "us")}/stock/${product.slug}${place.segments.length ? `/${place.segments.join("/")}` : ""}`;
}

/**
 * The page a place's content really belongs to: a state with one store is that store's page, a state
 * whose stores all sit in one (two-plus-store) city is that city's page. Used for canonical and sitemap.
 */
export function canonicalPlace(place: Place): Place {
  if (place.level !== "state") return place;
  if (place.stores.length === 1) return storePlace(place.stores[0]);
  const cities = new Set(place.stores.map((s) => s.city));
  if (cities.size === 1) return cityPlace(place.state!, place.stores[0].city) ?? place;
  return place;
}

/** Shortest phrase for "in {place}" / "at {store}". */
export function inPlace(place: Place): string {
  return place.level === "store" ? `at ${place.name}` : `in ${place.name}`;
}
