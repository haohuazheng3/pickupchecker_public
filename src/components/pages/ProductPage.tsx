/**
 * One page per product × place, in any country: /stock/{product}/{place…} in the US, /{cc}/stock/… elsewhere.
 * Reads: three cached status reads (one per model and country, shared by every page), the cached place
 * statistics, the restock-hour histogram and the latest changes. The place's country (seo/tree.ts) decides
 * the catalogue, stores and links. Indexed: every page, at every level (owner 2026-11-18; before, only the national
 * model/storage/colour pages of seo.md §10, §12).
 *
 * Every tree also has pages for the other tracked products its country sells (Apple TV 4K everywhere; Apple HomeView
 * in the US, CA, UK, AU, SG; catalog-core GEAR). Those load their own status rows instead of the three phones',
 * switch between each other in the model row, and on English pages carry their own short copy
 * (content/gear-pages.ts) where the phone pages say "iPhone"; a native-language page uses the dictionary's words.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LiveChecked } from "@/components/site/LiveChecked";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { GEAR, STORE_INDEX, appleBuyUrl, catalogFor, cityPath, isGearKey, statePath, storePath, appleName, itemFor, placeTarget, mapPath, restocksPath, storesIndexPath, type ModelKey } from "@/lib/apple/catalog";
import { ALL_CODES, COUNTRIES, formatPrice, prefixOf, theName, type Country } from "@/lib/apple/countries";
import { productPath, storePlace, type Place, type Product } from "@/lib/seo/products";
import { treeOf } from "@/lib/seo/tree";
import { childPlaces, configGrid, facetsFor, indexStock, lastChecked, nearestWithStock, siblingPlaces, storeLines } from "@/lib/seo/productData";
import { productJsonLdFor } from "@/lib/seo/productCopy";
import { priceRange } from "@/lib/seo/countryCopy";
import { alertHref, distText, normalizeHours, storeJsonLd } from "@/lib/seo/enrich";
import { storesStock, modelStock, placeStats, restockFeed, restockStats, restockReportStats } from "@/lib/stock/queries";
import { Breadcrumbs, LinkRow, RelatedBlock } from "@/components/seo/Related";
import { JsonLd } from "@/components/seo/JsonLd";
import { StatStrip, type Stat } from "@/components/seo/StatStrip";
import { Faq } from "@/components/seo/Faq";
import { PlaceCountList, ProductGrid, ProductNav, ProductStoreList, StatusCard } from "@/components/seo/ProductParts";
import { RestockFeed } from "@/components/restocks/RestockFeed";
import { RestockClock } from "@/components/restocks/RestockClock";
import { DuoNow, DuoVerdict } from "@/components/restocks/DuoNow";
import { GearNow, GearVerdict } from "@/components/restocks/GearNow";
import { gearNowFrom } from "@/lib/content/gearPlaceNow";
import { gearRestockTimes } from "@/lib/content/gearRestockTimes";
import { gearTimesHrefFor } from "@/lib/content/gearTimesPlaces";
import { StoreInfo } from "@/components/stores/StoreInfo";
import { alertsSentAt, duoNowFrom } from "@/lib/content/duoNow";
import { duoRestockTimes, duoRestockTimesAt, restockTimesPath } from "@/lib/content/restockTimes";
import { SellOutTimes } from "@/components/restocks/SellOutTimes";
import { sellouts } from "@/lib/stock/sellouts";
import { DailyBars } from "@/components/restocks/DailyBars";
import { RestocksByConfig } from "@/components/restocks/RestocksByConfig";
import { LiveAgo } from "@/components/site/LiveAgo";
import { Dot } from "@/components/stock/StatusBits";
import { PRODUCT_TITLES } from "@/content/titles";
import { PRODUCT_COPY } from "@/content/product-pages";
import { GEAR_CHECKS, GEAR_FACETS, GEAR_FACETS_FR, GEAR_LISTING_TIME, MAC_STUDIO_FACETS, gearCopy, gearIntro, gearTaxFact } from "@/content/gear-pages";
import { GEAR_COUNTRY_QUESTION_SLUGS, gearQuestionsOf, gearSince } from "@/content/gear-questions";
import { SALES_TAX_SOURCE } from "@/content/sales-tax";
import { getFacts, emptyFacts } from "@/lib/content/facts";
import { Inline } from "@/components/content/Inline";
import { Figure } from "@/components/content/Figure";
import { QuickCheckServer } from "@/components/content/QuickCheckServer";
import { KeywordSections, slugId, type KeywordSection } from "@/components/content/KeywordSections";
import { RichFaq, SourceList } from "@/components/content/RichFaq";
import { AlertPanelFor } from "@/components/alerts/AlertPanelServer";
import { CA_TAX_SOURCE, TAX_SOURCES, pickupHelp } from "@/content/country-tax";
import { INTL_PLACE_PHOTOS } from "@/content/place-photos-intl";
import { hreflangFor, sinceLabel } from "./shared";
import { NATIVE_LOCALES, englishLocale, pathInLocale, type Lang, type Locale } from "@/lib/i18n/locales";
import { dict, productWords, type Dict } from "@/lib/i18n/dict";
import { pageLocale, t as dictT } from "@/lib/i18n/server";
import { distance, bidi, price as priceIn } from "@/lib/i18n/format";
import { appleStoreLabel, chipWords, cityLabel, configLabel, countryLabel, productLabel, regionLabel, storeLabel } from "@/lib/i18n/places";

const BASE = "https://pickupchecker.com";

export type ProductParams = { product: string; place?: string[] };

// Keyed by strings: React's cache compares arguments by identity, and the page and its metadata get different arrays.
const load = cache(async (cc: Country["cc"], slug: string, path: string) => {
  const t = treeOf(cc);
  const product = t.productBySlug(slug);
  if (!product) return null;
  const place = t.resolvePlace(path ? path.split("/") : []);
  if (!place) return null;
  if ("redirect" in place) return { kind: "redirect" as const, to: productPath(product, { segments: place.redirect, country: product.country }) };
  const numbers = place.stores.map((s) => s.storeNumber);
  // The iPhone Duo model page of a place opens with the conclusion block (lib/content/duoNow.ts); it needs the
  // place's live stock per store, its restock times since tracking began and the alerts sent.
  const duoPage = product.model === "duo" && product.kind === "model";
  const gear = isGearKey(product.model);
  const [duo, pro, max, stats, clock, feed, reports, sell, stock, times, alerts, gearTimes] = await Promise.all([
    gear ? modelStock(GEAR[0].key, cc) : modelStock("duo", cc),
    gear ? modelStock(GEAR[1].key, cc) : modelStock("18-pro", cc),
    gear ? modelStock(GEAR[2].key, cc) : modelStock("18-pro-max", cc),
    placeStats({ storeNumbers: numbers, parts: product.parts, tz: place.tz, country: cc }),
    restockStats(numbers, place.tz, 30, undefined, product.parts, cc),
    restockFeed({ parts: product.parts, storeNumbers: numbers, kind: "all", limit: 8, country: cc }),
    restockReportStats(numbers, place.tz, 30, undefined, product.parts, cc),
    sellouts({ storeNumbers: numbers, parts: product.parts, country: cc }),
    duoPage ? storesStock(numbers) : Promise.resolve(new Map<string, never>()),
    duoPage ? (place.level === "country" ? duoRestockTimes(cc) : duoRestockTimesAt(cc, place.stores)) : Promise.resolve(null),
    duoPage ? alertsSentAt(numbers) : Promise.resolve(null),
    // A page of Apple HomeView / Apple TV 4K / Mac Studio opens with its own conclusion block at every level
    // (lib/content/gearPlaceNow.ts): the restock times of exactly its parts in exactly this place, since their tracking began.
    gear ? gearRestockTimes(product.model, cc, gearSince(cc, product.model), place.level === "country" ? null : place.stores, product.parts) : Promise.resolve(null),
  ]);
  const ix = indexStock(gear ? { [GEAR[0].key]: duo, [GEAR[1].key]: pro, [GEAR[2].key]: max } : { duo, "18-pro": pro, "18-pro-max": max });
  const now = duoPage && times ? duoNowFrom({ stores: place.stores, stock, times, sell, alerts, configsTotal: product.parts.length }) : null;
  const lines = storeLines(ix, product, place.stores);
  const inStock = lines.filter((l) => l.available.length > 0).length;
  const gearNow = gear && gearTimes ? gearNowFrom({ stores: place.stores, lines, parts: product.parts, times: gearTimes, sell }) : null;
  // Index scope: every product page, at every level, in every country (owner 2026-11-18: "所有页面都对谷歌 index";
  // until then only national model/storage/colour pages were, seo.md §10, §12). The canonical still points a page that
  // collapses into another (a one-city state, a one-store city) at that page.
  return { kind: "page" as const, product, place, ix, lines, inStock, stats, clock, feed, reports, sell, now, gearNow };
});

/** The phone of a page with bound titles (those are phone pages only: intlBound and the US titles name no other product). */
const phone = (product: Product) => product.model as ModelKey;

/** Another country's model page binds its own titles (seo.md §12). */
function intlBound(c: Country, product: Product, place: Place, P: Dict["place"]) {
  return c.cc !== "us" && place.level === "country" && product.kind === "model" && !isGearKey(product.model) ? P.modelPageTitles(c.cc, phone(product)) : undefined;
}

/**
 * hreflang of a national page of Apple HomeView or Apple TV 4K: the countries that sell it, nothing else (the
 * HomeView page of Germany does not exist). English pages point at each other, x-default the US one; native
 * versions form their own cluster, as the phones' do (shared.ts hreflangFor).
 */
function gearHreflang(slug: string, loc: Locale): Record<string, string> {
  const sold = (cc: Country["cc"]) => Boolean(treeOf(cc).productBySlug(slug));
  const at = (cc: Country["cc"]) => productPath({ slug, country: cc }, treeOf(cc).root);
  if (loc.native) return Object.fromEntries(NATIVE_LOCALES.filter((l) => sold(l.cc)).map((l) => [l.tag, pathInLocale(at(l.cc), l)]));
  return { ...Object.fromEntries(ALL_CODES.filter(sold).map((cc) => [COUNTRIES[cc].hreflang, at(cc)])), "x-default": at("us") };
}

/** A place's name in the page's language (English: the tree's own name, or its breadcrumb label when `short`). */
export function placeName(place: Place, lang: Lang, short = false): string {
  if (lang === "en") return short ? place.label : place.name;
  const cc = place.country ?? "us";
  if (place.level === "country") return countryLabel(cc, lang);
  if (place.level === "state") return regionLabel(cc, place.state!, lang);
  if (place.level === "city") return cityLabel(cc, place.city!, lang);
  return short ? storeLabel(place.store!, lang) : appleStoreLabel(place.store!, lang);
}

export async function productMetadata(c: Country, p: ProductParams, loc: Locale = englishLocale(c.cc)): Promise<Metadata> {
  const { product: slug, place: segments = [] } = p;
  const d = await load(c.cc, slug, segments.join("/"));
  if (!d || d.kind === "redirect") return {};
  const t = treeOf(c.cc);
  const D = dict(loc.lang);
  const inStock = d.place.level === "store" ? d.lines[0]?.available.length ?? 0 : d.inStock;
  const bound = c.cc === "us" && d.place.level === "country" ? PRODUCT_TITLES[d.product.slug] : undefined;
  const ib = intlBound(c, d.product, d.place, D.place);
  const title = bound?.main.title ?? ib?.title ?? D.views.product.title(d.product, d.place, inStock);
  const description = bound?.description ?? (ib ? D.place.modelDescription(c.cc, phone(d.product), inStock) : D.views.product.description(d.product, d.place, inStock, d.stats));
  const inLoc = (path: string) => (loc.native ? pathInLocale(path, loc) : path);
  const url = inLoc(productPath(d.product, d.place));
  const canonical = inLoc(productPath(d.product, t.canonicalPlace(d.place)));
  // The three model pages are the same page in every country (hreflang, x-default = the US one).
  const languages = d.place.level === "country" && d.product.kind === "model" ? (isGearKey(d.product.model) ? gearHreflang(d.product.slug, loc) : hreflangFor({ model: d.product.slug }, loc)) : undefined;
  return {
    title, description, alternates: { canonical, ...(languages ? { languages } : {}) },
    openGraph: { type: "website", siteName: "PickupChecker", title, description, url },
  };
}

/** The all-models page for the same place. */
function placePagePath(place: Place): string {
  const cc = place.country ?? "us";
  if (place.level === "country") return cc === "us" ? "/stores" : (placeTarget(cc)?.path ?? prefixOf(cc));
  if (place.level === "state") return statePath(place.state!, cc);
  if (place.level === "city") return cityPath(place.state!, place.city!, cc);
  return storePath(place.store!);
}

export function placeAlert(product: Product, place: Place): string {
  return alertHref({ model: product.model, storage: product.storage, color: product.color, store: place.store?.storeNumber, state: place.level === "state" || place.level === "city" ? place.stateSlug : undefined, city: place.level === "city" ? place.citySlug : undefined, country: place.country });
}

export async function ProductPage({ country: c, params: p }: { country: Country; params: ProductParams }) {
  const { product: slug, place: segments = [] } = p;
  const d = await load(c.cc, slug, segments.join("/"));
  if (!d) notFound();
  if (d.kind === "redirect") permanentRedirect(d.to);
  const us = c.cc === "us";
  const t = treeOf(c.cc);
  const loc = pageLocale();
  const lang = loc.lang;
  const D = dictT();
  const V = productWords(D, lang, d.product.name);
  const C = D.views.common;
  const inLoc = (path: string) => (loc.native ? pathInLocale(path, loc) : path);
  const { product, place, ix, lines, inStock, stats, clock, feed, reports, sell, now, gearNow } = d;
  const top = place.level === "country";
  const atStore = place.level === "store";
  // Apple HomeView / Apple TV 4K / Mac Studio: on English pages their own copy where the phone pages say "iPhone"
  // (the country's price and name in it); a native-language page keeps the dictionary's words and leaves that copy out.
  const gearKey = isGearKey(product.model) ? product.model : null;
  const isGear = Boolean(gearKey);
  const gearCatalog = gearKey ? catalogFor(gearKey, c.cc) : [];
  // The page's own versions and what they cost: one amount for every product but the Mac Studio's model page (two chips).
  const gearTiers = [...new Map(gearCatalog.filter((i) => product.parts.includes(i.partNumber)).map((i) => [i.price, { label: i.storage, price: i.price }])).values()];
  const gearPrice = gearTiers[0]?.price;
  const gearWhere = { inName: c.inName, price: gearCatalog[0] ? formatPrice(c, gearCatalog[0].price) : "", tiers: Object.fromEntries(gearCatalog.map((i) => [i.storage, formatPrice(c, i.price)])) };
  const gear = gearKey && lang === "en" ? gearCopy(gearKey, gearWhere) : null;
  const studio = gearKey === "mac-studio";
  const gearFacets = !isGear ? undefined : studio ? (lang === "en" ? MAC_STUDIO_FACETS : { storage: chipWords(lang).row, color: D.content.product.color }) : lang === "en" ? GEAR_FACETS : lang === "fr" || lang === "fr-CA" ? GEAR_FACETS_FR : undefined;
  const gearGrid = gear ? gear.gridTitle : studio ? chipWords(lang).grid : isGear && (lang === "fr" || lang === "fr-CA") ? "Par modèle et finition" : null;
  const manyConfigs = catalogFor(product.model, c.cc).length > 1;
  const line = lines[0];
  const chain = t.placeChain(place);
  const facets = facetsFor(ix, product, place);
  const grid = configGrid(ix, product, place);
  const children = childPlaces(ix, product, place);
  const siblings = siblingPlaces(ix, product, place, atStore ? 8 : 6);
  const nearest = inStock === 0 || (atStore && (line?.available.length ?? 0) === 0) ? nearestWithStock(ix, product, place) : null;
  const checked = lastChecked(lines);
  const one = product.parts.length === 1;
  const configItem = one ? itemFor(product.parts[0], c.cc) : undefined;
  const lr = stats.lastRestock;
  const lrItem = lr ? itemFor(lr.partNumber, c.cc) : undefined;
  const lrStore = lr ? STORE_INDEX.get(lr.storeNumber) : undefined;
  const dist = (miles: number) => (lang !== "en" ? distance(lang, c.cc, miles) : us ? `${Math.round(miles)} mi` : distText(miles, c.cc));
  // "in Tokyo" / "at Apple Ginza", and the country's "in the UK", in the page's language.
  const where = V.inPlace(placeName(place, lang), place.level);
  const inCountry = C.inCountry(c);
  const label = top && !us ? inCountry : where;
  // The whole country: the stores that have it, or — when none do — the ones that had it most recently.
  const usNone = top && inStock === 0;
  const shownLines = !top ? lines : usNone ? lines.filter((l) => l.lastAvailableAt).slice(0, 12) : lines.filter((l) => l.available.length > 0).slice(0, 40);
  const faq = [...V.faq(product, place, lines, stats, clock, nearest ? { name: storeLabel(nearest.store, lang), city: cityLabel(c.cc, nearest.store.city, lang), distance: nearest.distance } : null), ...(gear?.faq ?? [])];
  // Keyword-bound national pages (seo.md §3): entry titles, an Answer-First intro, one section per secondary keyword.
  const bound = us && top ? PRODUCT_TITLES[product.slug] : undefined;
  const copy = bound ? PRODUCT_COPY[product.slug] : undefined;
  const facts = us && top ? await getFacts() : null;
  const sections = bound && copy ? bound.h2.map((h) => ({ id: slugId(h.keyword), h2: h.title, ...(copy.sections[h.keyword] ?? { lead: "", blocks: [] }) })).filter((x) => x.lead) : [];
  // Another country's model page: its own titles, an Answer-First intro and two keyword sections (seo.md §12).
  const ib = intlBound(c, product, place, D.place);
  const countryName = lang === "en" ? theName(c) : countryLabel(c.cc, lang);
  const intlSections: KeywordSection[] = ib ? modelSections(c, product, lines, inStock, ib.h2[0], lang, D, countryName) : [];
  const intlFaq = ib ? modelFaq(c, product, inStock, D, countryName) : [];

  const stat: Stat[] = [
    atStore
      ? { label: V.inStockNow, value: one ? (inStock ? V.yes : V.no) : `${line?.available.length ?? 0}/${product.parts.length}`, hint: one ? (line?.status?.quote ?? V.pickup) : V.configurations, live: inStock > 0 }
      : { label: V.inStockNow, value: inStock, hint: V.ofStores(place.stores.length), live: inStock > 0 },
    { label: V.restocks24h, value: stats.day, hint: V.restocksHint(stats.week, stats.month, stats.days) },
    { label: V.sellOuts(stats.days), value: stats.soldouts, hint: stats.medianMs != null ? V.stays(stats.medianMs) : V.noPairs },
    { label: V.lastRestock, value: lr ? <LiveAgo iso={lr.at} /> : V.noneYet, hint: lr && lrItem ? `${one ? "" : configLabel(lrItem, lang)}${lrStore && !atStore ? `${one ? "" : " · "}${storeLabel(lrStore, lang)}` : ""}` || V.thisConfig : V.inDays(stats.days) },
  ];
  const intlTop = !us && top;
  // Below the country level the Duo page opens with the live verdict; the country pages keep their bound intros.
  const verdictTop = Boolean(now) && !top;
  // Apple HomeView / Apple TV 4K: the same answer-first opening on every page of theirs. Below the country level, and
  // on a native-language national page (which has no intro of its own), the verdict sits straight under the title.
  const pname = productLabel(product.name, lang);
  const gearVerdictTop = Boolean(gearNow) && (!top || !gear);
  const gearStoreHref = (s: Place["stores"][number]) => productPath(product, storePlace(s));
  // "Hour by hour": the restock-times page that covers this product in this place (its own, else the nearest above).
  const gearTimesHref = gearKey ? gearTimesHrefFor(product, place) : null;
  // Key facts the page adds to the block: Apple's price where the page is, and (US states, Canadian provinces, on the
  // English pages) what it comes to with the place's tax.
  const gearTax = gearNow && gearPrice != null && lang === "en" ? gearTaxFact(product.name, c.cc, place.state, gearPrice, (v) => formatPrice(c, v), gearTiers) : null;
  const gearExtra: ReactNode[] = gearNow && gearPrice != null
    ? [D.modules.gearNow.fPrice({ name: pname, price: V.priceLabel(product), note: us || c.cc === "ca" ? V.beforeTax : V.taxNote(c) }), ...(gearTax ? [gearTax] : [])]
    : [];
  const gearItem = isGear ? itemFor(product.parts[0], c.cc) : undefined;
  const gearSources = !isGear ? [] : [
    ...(gearItem ? [{ label: V.buySource(pname, c), url: appleBuyUrl(gearItem, c.cc) }] : []),
    c.cc === "us" ? pickupHelp(c.cc) : D.place.sources(c.cc).pickupHelp,
    ...(c.cc === "us" ? (gearTax ? [SALES_TAX_SOURCE] : []) : c.cc === "ca" && lang === "en" ? [CA_TAX_SOURCE] : [D.place.sources(c.cc).tax]),
  ];
  // A new product's national page in another country (English tree or native version): the two sections the iPhone
  // pages there have — where it is now by region, what it costs — and their questions (owner 2026-12-12, "补齐全部").
  // The US page keeps its own copy (content/gear-pages.ts), as the Duo's does.
  const gearIntl = isGear && top && !us;
  const gearIntlSections: KeywordSection[] = gearIntl ? gearCountrySections(c, product, lines, inStock, gearTiers.map((t) => ({ label: t.label, price: priceIn(lang, c, t.price) })), V.taxNote(c), lang, D) : [];
  const gearIntlFaq = gearIntl && gearPrice != null ? gearCountryFaq(c, pname, inStock, priceIn(lang, c, Math.min(...gearTiers.map((t) => t.price))), gearIntlSections, V.taxNote(c), D, !gear) : [];
  const h1 = bound ? bound.main.h1 ?? bound.main.title : ib ? ib.title : top ? (us ? `${product.name} pickup stock` : V.h1Country(product.name, c)) : V.h1Place(product.name, where);
  const short = lang === "en" ? c.short : countryLabel(c.cc, lang);
  const photo = ib ? (INTL_PLACE_PHOTOS[c.cc] ?? "phone-map") : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8">
      <JsonLd data={loc.native ? { ...productJsonLdFor(product, place, atStore ? line?.available.length ?? 0 : inStock), url: `${BASE}${inLoc(productPath(product, place))}` } : productJsonLdFor(product, place, atStore ? line?.available.length ?? 0 : inStock)} />
      {!atStore && place.stores.length > 1 && (
        <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: V.itemList(product.name, label), numberOfItems: Math.min(50, lines.length), itemListElement: lines.slice(0, 50).map((l, i) => ({ "@type": "ListItem", position: i + 1, name: lang === "en" ? `${appleName(l.store)}` : appleStoreLabel(l.store, lang), url: `${BASE}${inLoc(productPath(product, storePlace(l.store)))}` })) }} />
      )}
      {isGear && place.store && <JsonLd data={storeJsonLd(place.store, normalizeHours(place.store.hours), lang)} />}
      {chain.length > 1 ? <Breadcrumbs items={chain.map((x, i) => ({ href: i < chain.length - 1 ? productPath(product, x) : undefined, label: placeName(x, lang, true) }))} />
        : intlTop && <Breadcrumbs items={[{ href: prefixOf(c.cc), label: short }, { label: productLabel(product.name, lang) }]} />}

      <h1 className="display mt-2 text-3xl sm:text-5xl">{h1}</h1>
      {/* A place's iPhone Duo page: the answer straight under the title (owner 2026-11-18), in place of the stores-in-stock line. */}
      {verdictTop && now && <DuoVerdict d={now} label={label} name={placeName(place, lang)} one={atStore} stores={place.stores} country={c.cc} />}
      {gearVerdictTop && gearNow && <GearVerdict d={gearNow} product={pname} label={label} name={placeName(place, lang)} one={atStore} stores={place.stores} country={c.cc} storeHref={gearStoreHref} />}
      {copy && facts && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-2"><Inline text={copy.intro} facts={facts} /></p>}
      {gearKey && gear && top && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-2">{gearIntro(gearKey, product.name, inStock, place.stores.length, gearWhere)}</p>}
      {ib && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-ink-2"><Inline text={D.place.modelIntro(c.cc, phone(product), inStock)} facts={emptyFacts(c.cc)} /></p>}
      <p className={`mt-2 items-center gap-2 text-lg text-ink-2 ${copy || ib || verdictTop || gearVerdictTop || (gear && top) ? "hidden" : "flex"}`}>
        <Dot state={inStock ? "ok" : "idle"} live={inStock > 0} />
        {atStore
          ? (one ? <b className={inStock ? "text-accent" : "text-ink"}>{inStock ? V.inStockNow : V.notInStockNow}</b> : V.configsInStock(line?.available.length ?? 0, product.parts.length))
          : V.inStockAt(inStock, place.stores.length)}
      </p>
      <p className="mt-0.5 text-sm text-ink-3">{V.checked(<LiveChecked iso={checked} model={product.model} stores={top ? null : place.stores.map((s) => s.storeNumber)} country={us ? undefined : c.cc} />, V.priceLabel(product), !us && c.cc !== "ca" ? ` · ${V.taxNote(c)}` : c.cc === "ca" ? ` · ${V.beforeTax}` : "")}</p>
      {gear && !top && <p className="mt-0.5 text-sm text-ink-3">{GEAR_CHECKS}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={placeAlert(product, place)} className="btn btn-primary btn-sm">{C.alertMe}</Link>
        {configItem && !atStore && <a href={appleBuyUrl(configItem, c.cc)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">{V.buyOnApple}</a>}
        <Link href={placePagePath(place)} className="btn btn-ghost btn-sm max-w-full truncate">{top ? (us ? "All stores" : V.allStoresIn(c)) : gear ? (atStore ? "Store page" : `Apple Stores ${where}`) : atStore ? V.everyIphoneHere : V.everyIphone(where)}</Link>
      </div>
      <AlertPanelFor href={placeAlert(product, place)} summary={V.panel(product.name, top ? (us ? null : inCountry) : where)} country={c.cc} />
      {now && (
        <div className="mt-5"><DuoNow d={now} label={label} name={placeName(place, lang)} one={atStore} stores={place.stores} country={c.cc} verdictAbove={verdictTop}
          restockTimesHref={us ? (top ? "/iphone-duo-restock-times" : place.level === "store" ? null : restockTimesPath(place.state!, place.level === "city" ? place.city! : undefined)) : `${prefixOf(c.cc)}/iphone-duo-restock-times`}
          alertHref={placeAlert(product, place)} /></div>
      )}
      {gearNow && (
        <div className="mt-5"><GearNow d={gearNow} product={pname} label={label} name={placeName(place, lang)} one={atStore} stores={place.stores} country={c.cc} storeHref={gearStoreHref}
          verdictAbove={gearVerdictTop} restockTimesHref={gearTimesHref} alertHref={placeAlert(product, place)} extra={gearExtra} /></div>
      )}

      {us && top && <div className="mt-5 max-w-3xl"><QuickCheckServer model={product.model} product={product} /></div>}

      <div className="mt-6"><ProductNav facets={facets} place={place} unit={atStore ? V.unitConfigs : V.unitStores} labels={gearFacets} /></div>

      <div className="mt-6"><StatStrip items={stat} cols={4} /></div>

      {atStore ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {one && line && <StatusCard line={line} />}
            {manyConfigs && (
              <section className="pane p-5">
                <h2 className="text-lg font-semibold">{one ? V.otherConfigsHere : gearGrid ?? V.byStorageColor}</h2>
                <div className="mt-3"><ProductGrid grid={grid} place={place} current={product} /></div>
              </section>
            )}
            {isGear && place.store && (
              <section className="pane p-5" data-block="gear-store">
                <h2 className="text-lg font-semibold">{D.modules.gearNow.storeTitle(placeName(place, lang))}</h2>
                <div className="mt-2"><StoreInfo store={place.store} showMapLink={false} /></div>
              </section>
            )}
          </div>
          <aside className="pane p-5">
            <h2 className="text-lg font-semibold">{V.nearestStores}</h2>
            {nearest && <p className="mt-1 text-sm text-ink-2">{V.closest(<Link href={productPath(product, storePlace(nearest.store))} className="font-medium text-accent hover:underline">{storeLabel(nearest.store, lang)}</Link>, dist(nearest.distance))}</p>}
            <div className="mt-2"><PlaceCountList product={product} items={siblings} /></div>
          </aside>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className="pane p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">{usNone ? V.mostRecentlyInStock : top ? V.storesWithItNow : V.storesIn(where)}</h2>
              <span className="text-xs text-ink-3">{one ? V.colStatus : V.colConfigs}</span>
            </div>
            {nearest && inStock === 0 && <p className="mt-1 text-sm text-ink-2">{V.closest(<Link href={productPath(product, storePlace(nearest.store))} className="font-medium text-accent hover:underline">{V.storeCity(storeLabel(nearest.store, lang), cityLabel(c.cc, nearest.store.city, lang))}</Link>, dist(nearest.distance))}</p>}
            <div className="mt-2"><ProductStoreList product={product} lines={shownLines} showCity={place.level !== "city"} emptyText={top ? V.noStoreHasIt : V.noStoreHereHasIt} /></div>
            {top && !usNone && inStock > shownLines.length && <p className="mt-3 text-sm text-ink-3">{V.moreStores(inStock - shownLines.length)}</p>}
          </section>
          <aside className="space-y-6">
            {manyConfigs && (
              <section className="pane p-5">
                <h2 className="text-lg font-semibold">{gearGrid ?? V.byStorageColor}</h2>
                <div className="mt-3"><ProductGrid grid={grid} place={place} current={product} /></div>
              </section>
            )}
            {children.length > 0 && (
              <section className="pane p-5">
                <h2 className="text-lg font-semibold">{top ? (us ? "By state" : V.byRegion(c)) : V.byCity}</h2>
                <div className="mt-2"><PlaceCountList product={product} items={children} /></div>
              </section>
            )}
            {place.level === "city" && siblings.length > 0 && (
              <section className="pane p-5">
                <h2 className="text-lg font-semibold">{V.nearbyStores}</h2>
                <div className="mt-2"><PlaceCountList product={product} items={siblings} /></div>
              </section>
            )}
          </aside>
        </div>
      )}

      {facts && sections.length > 0 && (
        <div className="mx-auto mt-8 max-w-3xl">
          {copy?.photos[0] && <Figure id={copy.photos[0]} />}
          <KeywordSections sections={sections} facts={facts} model={phone(product)} />
        </div>
      )}
      {intlSections.length > 0 && (
        <div className="mx-auto mt-8 max-w-3xl">
          {photo && <Figure id={photo} />}
          <KeywordSections sections={intlSections} facts={emptyFacts(c.cc)} />
          <Figure id={product.model === "duo" ? "foldable-hands" : "apple-store-pickup-counter"} />
        </div>
      )}
      {gearIntlSections.length > 0 && (
        <div className="mx-auto mt-8 max-w-3xl" data-block="gear-country">
          <KeywordSections sections={gearIntlSections} facts={emptyFacts(c.cc)} />
          <Figure id="apple-store-pickup-counter" />
        </div>
      )}
      {us && top && !copy && !isGear && (
        <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-2">
          {(product.model === "duo" ? ["foldable-hands", "apple-store-pickup-counter"] : ["phone-hand-camera", "apple-store-pickup-counter"]).map((id) => <Figure key={id} id={id} className="my-0" />)}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="text-lg font-semibold">{V.latestChanges}</h2>
          <RestockFeed rows={feed} showModel={product.kind === "model"} emptyText={V.nothingLogged} />
        </section>
        <section className="pane p-5">
          <h2 className="text-lg font-semibold">{V.whenRestocks}</h2>
          <div className="mt-3"><RestockClock stats={clock} label={label} reports={reports} /></div>
        </section>
        <section className="pane p-5">
          <h2 className="text-lg font-semibold">{V.howFast}</h2>
          <div className="mt-3"><SellOutTimes data={sell} label={label} showStore={place.stores.length > 1} definition={gear ? GEAR_LISTING_TIME : isGear ? "" : undefined} /></div>
        </section>
        {stats.month > 0 && (
          <section className="pane p-5">
            <h2 className="text-lg font-semibold">{C.lastDays(stats.days)}</h2>
            <div className="mt-3"><DailyBars stats={stats} label={label} /></div>
          </section>
        )}
        {stats.month > 0 && !one && (
          <section className="pane p-5">
            <h2 className="text-lg font-semibold">{V.restocksByConfig}</h2>
            <div className="mt-3"><RestocksByConfig stats={stats} label={label} store={place.store?.storeNumber} country={us ? undefined : c.cc} /></div>
          </section>
        )}
      </div>

      {copy && facts ? (
        <div className="mx-auto mt-8 max-w-3xl space-y-8">
          <RichFaq items={[...faq, ...copy.faq]} facts={facts} title={`${product.name} FAQ`} />
          <SourceList sources={copy.sources} facts={facts} />
        </div>
      ) : ib ? (
        <div className="mx-auto mt-8 max-w-3xl space-y-8">
          <RichFaq items={[...faq, ...intlFaq].slice(0, loc.native ? 5 : undefined)} facts={emptyFacts(c.cc)} title={V.faqTitleCountry(product.name, c)} />
          <SourceList sources={[c.cc === "us" ? pickupHelp(c.cc) : dictT().place.sources(c.cc).pickupHelp, { label: V.buySource(product.name, c), url: appleBuyUrl({ model: product.name, storage: "256GB", color: "" }, c.cc) }, c.cc === "us" ? TAX_SOURCES[c.cc as Exclude<typeof c.cc, "us">] : dictT().place.sources(c.cc).tax]} facts={emptyFacts(c.cc)} where={C.sourcesWhere(place.stores.length, c)} since={c.cc === "us" ? C.since : sinceLabel(c, lang, C.since)} />
        </div>
      ) : (
        <div className="mt-6"><Faq items={[...faq, ...gearIntlFaq]} title={V.faqTitle(bidi(product.short, lang), label)} /></div>
      )}
      {isGear && gearSources.length > 0 && (
        <section className="mt-6 text-sm" aria-labelledby="src-h" data-block="gear-sources">
          <h2 id="src-h" className="text-lg font-semibold">{D.content.sources}</h2>
          <ol className="mt-2 list-decimal space-y-1 ps-5 text-ink-2">
            <li>{D.modules.duoNow.technique}</li>
            {gearSources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">{x.label}</a></li>)}
          </ol>
        </section>
      )}

      <RelatedBlock title={V.nearby}>
        {place.level === "state" && siblings.length > 0 && <LinkRow title={us ? "Neighboring states" : V.otherRegions(c)} links={siblings.map((s) => ({ href: productPath(product, s.place), label: placeName(s.place, lang), meta: `${s.inStock}/${s.stores}` }))} />}
        {(place.level === "city" || place.level === "store") && place.state && t.regionPlace(place.state) && (
          <LinkRow title={V.elsewhereIn(regionLabel(c.cc, place.state, lang))} links={[t.regionPlace(place.state)!, ...(place.level === "store" && place.city ? [t.cityPlace(place.state, place.city)].filter((x): x is Place => Boolean(x)) : [])].map((x) => ({ href: productPath(product, x), label: placeName(x, lang) }))} />
        )}
        {/* The product's question pages (English trees): every one in the US, the restock-times page elsewhere. */}
        {gearKey && gear && !loc.native && (
          <LinkRow title={`${product.name} questions`} links={gearQuestionsOf(gearKey).filter((q) => us || GEAR_COUNTRY_QUESTION_SLUGS.includes(q.slug)).map((q) => ({ href: `${prefixOf(c.cc)}/${q.slug}`, label: q.label }))} />
        )}
        <LinkRow title={C.more} links={[
          { href: placePagePath(place), label: top ? (us ? "Every Apple Store" : V.everyAppleStoreIn(c)) : gear ? `Apple Stores ${where}` : V.everyIphone(where) },
          // The restock log and the map: their model filters know the new products too since 2026-12-07 (a chip in each
          // country that sells them), so a new product's page links to them as a phone's does (added 2026-12-12).
          { href: `${restocksPath(c.cc)}?model=${product.model}`, label: C.restockLog },
          { href: `${mapPath(c.cc)}?model=${product.model}${place.store ? `&store=${place.store.storeNumber}` : ""}`, label: C.liveMap },
          ...(top ? [] : [{ href: productPath(product, t.root), label: V.across(bidi(product.short, lang), c) }]),
          ...(intlTop ? [{ href: prefixOf(c.cc), label: C.checker(c) }, ...(placeTarget(c.cc)?.indexable ? [{ href: storesIndexPath(c.cc), label: C.appleStoresIn(c) }] : [])] : []),
          // Native versions only (English pages keep their links): the Duo page leads to the restock-times page.
          ...(intlTop && loc.native && product.model === "duo" ? [{ href: `${prefixOf(c.cc)}/iphone-duo-restock-times`, label: dictT().place.home.restockTimesChip }] : []),
          // …and a new product's native national page to its own restock-times page, as the Duo's does.
          ...(intlTop && loc.native && gearTimesHref ? [{ href: gearTimesHref, label: D.modules.gearTimes.links.times(pname, inCountry) }] : []),
        ]} />
      </RelatedBlock>
    </div>
  );
}

/** The two keyword sections of another country's model page: where it is now (nearest first, by region), and its price. */
function modelSections(c: Country, product: Product, lines: ReturnType<typeof storeLines>, inStock: number, nearH2: string, lang: Lang, D: Dict, countryName: string): KeywordSection[] {
  const V = D.views.product;
  const have = lines.filter((l) => l.available.length > 0);
  const n = lines.length;
  const byRegion = new Map<string, number>();
  for (const l of have) byRegion.set(l.store.state, (byRegion.get(l.store.state) ?? 0) + 1);
  const regions = [...byRegion.entries()].sort((a, b) => b[1] - a[1]);
  const lead = V.nearLead(c, product.name, inStock, n, have.map((l) => ({ store: lang === "en" ? appleName(l.store) : appleStoreLabel(l.store, lang), city: cityLabel(c.cc, l.store.city, lang), configs: l.available.length })));
  const blocks: KeywordSection["blocks"] = [];
  if (regions.length > 1 && c.regionNoun) blocks.push({ t: "table", head: V.nearHead(c), rows: regions.map(([r, k]) => [regionLabel(c.cc, r, lang), String(k)]), caption: V.nearCaption(c, product.name) });
  blocks.push({ t: "p", text: V.nearMe(c, product.name, alertHref({ model: phone(product), country: c.cc })) });
  return [
    { id: "near-me", h2: nearH2, lead, blocks },
    D.place.priceSection(c.cc, countryName, undefined, phone(product)),
  ];
}

/** Two more questions for another country's model page, around the tax one: the price and whether it can be reserved. */
function modelFaq(c: Country, product: Product, inStock: number, D: Dict, countryName: string): { q: string; a: string }[] {
  const r = priceRange(c.cc, phone(product));
  const f = D.views.product.modelFaq(c, product.name, r.low, r.high, inStock);
  return [f.price, D.place.taxFaq(c.cc, countryName), f.reserve];
}

/**
 * A new product's national page in another country: where it is now (the stores that list it, by region) and what it
 * costs, the two sections the country's iPhone pages open with (modelSections). `tiers`: the page's versions by price.
 */
function gearCountrySections(c: Country, product: Product, lines: ReturnType<typeof storeLines>, inStock: number, tiers: { label: string; price: string }[], note: string, lang: Lang, D: Dict): KeywordSection[] {
  const G = D.gear.country;
  const pname = productLabel(product.name, lang);
  const have = lines.filter((l) => l.available.length > 0);
  const byRegion = new Map<string, number>();
  for (const l of have) byRegion.set(l.store.state, (byRegion.get(l.store.state) ?? 0) + 1);
  const regions = [...byRegion.entries()].sort((a, b) => b[1] - a[1]);
  const near: KeywordSection = {
    id: "near-me", h2: G.nearH2(pname, c),
    lead: G.nearLead({ name: pname, c, k: inStock, n: lines.length, versions: product.parts.length, have: have.map((l) => ({ store: lang === "en" ? appleName(l.store) : appleStoreLabel(l.store, lang), city: cityLabel(c.cc, l.store.city, lang), configs: l.available.length })) }),
    blocks: [
      ...(regions.length > 1 && c.regionNoun ? [{ t: "table" as const, head: G.nearHead(c), rows: regions.map(([r, k]) => [regionLabel(c.cc, r, lang), String(k)]), caption: G.nearCaption(pname, c) }] : []),
      { t: "p" as const, text: G.nearMe(pname, c, alertHref({ model: product.model, storage: product.storage, color: product.color, country: c.cc })) },
    ],
  };
  if (tiers.length === 0) return [near];
  const price: KeywordSection = {
    id: "price", h2: G.priceH2(pname, c),
    lead: G.priceLead({ name: pname, c, tiers, note }),
    blocks: [
      ...(tiers.length > 1 ? [{ t: "table" as const, head: G.priceHead, rows: tiers.map((t) => [t.label, t.price]), caption: G.priceCaption(pname, c) }] : []),
      { t: "p" as const, text: G.pickup(pname) },
    ],
  };
  return [near, price];
}

/** Its questions: the price (native pages; the English ones already answer it), the tax, and whether it can be reserved. */
function gearCountryFaq(c: Country, pname: string, inStock: number, lowest: string, sections: KeywordSection[], note: string, D: Dict, withPrice: boolean): { q: string; a: string }[] {
  const F = D.gear.country.faq;
  const price = sections.find((x) => x.id === "price");
  return [
    ...(withPrice && price ? [{ q: F.priceQ(pname, c), a: price.lead }] : []),
    { q: F.taxQ(pname, c), a: F.taxA({ name: pname, c, included: c.pricesIncludeTax, note, price: lowest }) },
    { q: F.reserveQ(pname, c), a: F.reserveA({ name: pname, k: inStock }) },
  ];
}
