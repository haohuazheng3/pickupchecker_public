/**
 * "When is the {Apple TV 4K} restocked {in Ohio}?" — the restock-times page of one of the other tracked products
 * (Apple HomeView, Apple TV 4K) for one subject (the model, one style, one configuration) in one place (a country, a
 * region, a city). Which pages exist: lib/content/gearTimesPlaces.ts.
 *
 * Shaped for an answer engine that looks up one product in one place: the title and the H1 are the question, the
 * first sentence is the answer with its sample and its window, the block under it is the place's own conclusion
 * (GearNow: in stock or not and as of when, Key facts, the last restocks, the method), and each section below is one
 * narrower question answered by one sentence and one table — by local hour, by day, by store, by place, by version,
 * and how long a restock stays listed. Every number is PickupChecker's own confirmed observation for exactly this
 * page's part numbers at exactly this page's stores, since the product's tracking began (gearRestockTimes), and says
 * how many restocks it rests on. No usual hour under 5 restocks on 3 days, no median under 10 timed listings.
 *
 * In every language the site has: the sentences that carry numbers are gearNow's, the page's own words gearTimes'.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cache } from "react";
import { notFound } from "next/navigation";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { JsonLd } from "@/components/seo/JsonLd";
import { Breadcrumbs, type Crumb } from "@/components/seo/Related";
import { RichFaq } from "@/components/content/RichFaq";
import { GearNowView, GearVerdict, gearKeyFacts } from "@/components/restocks/GearNow";
import { MEDIAN_MIN, N, about, dateIn, pctIn, stampIn } from "@/components/restocks/DuoNow";
import { GEAR, appleBuyUrl, isGearKey, itemFor, storeByNumber, storeTimeZone, type GearKey, type Store } from "@/lib/apple/catalog";
import { COUNTRIES, prefixOf, type Country, type CountryCode } from "@/lib/apple/countries";
import { emptyFacts } from "@/lib/content/facts";
import { gearNowFrom } from "@/lib/content/gearPlaceNow";
import { gearRestockTimes } from "@/lib/content/gearRestockTimes";
import { gearTimesCountries, gearTimesModel, gearTimesPath, gearTimesPlaces, gearTimesSold, gearTimesSubjectOf, gearTimesTarget, gearTimesVersions, type GearTimesSubject } from "@/lib/content/gearTimesPlaces";
import { serviceStats, type ServiceStats } from "@/lib/content/serviceStats";
import { PATTERN_MIN, PATTERN_MIN_DAYS } from "@/lib/content/siteFacts";
import type { Faq, Source } from "@/lib/content/types";
import { dict, type Dict } from "@/lib/i18n/dict";
import { NATIVE_LOCALES, englishLocale, localizePath, pathInLocale, type Lang, type Locale } from "@/lib/i18n/locales";
import { cityLabel, configLabel, countryLabel, productLabel, regionLabel, appleStoreLabel } from "@/lib/i18n/places";
import { pageLocale, t as dictT } from "@/lib/i18n/server";
import { indexStock, storeLines } from "@/lib/seo/productData";
import { productPath, storePlace, type Product } from "@/lib/seo/products";
import { regionTag, tagPlace } from "@/lib/seo/placeTitles";
import { treeOf } from "@/lib/seo/tree";
import { modelStock } from "@/lib/stock/queries";
import { sellouts } from "@/lib/stock/sellouts";
import { GEAR_COUNTRY_QUESTION_SLUGS, gearQuestionsOf, gearSince } from "@/content/gear-questions";
import { pickupHelp } from "@/content/country-tax";
import { placeAlert, placeName } from "./ProductPage";
import { alternatesIn } from "./shared";

const SITE = "https://pickupchecker.com";
/** Rows a table shows at most (the newest days, the busiest stores and places). */
const MAX_DAYS = 31;
const MAX_ROWS = 15;

const load = cache(async (cc: CountryCode, productSlug: string, path: string) => {
  const tree = treeOf(cc);
  const product = tree.productBySlug(productSlug);
  if (!product || !isGearKey(product.model)) return null;
  const place = tree.resolvePlace(path ? path.split("/") : []);
  if (!place || "redirect" in place || place.level === "store") return null;
  const numbers = place.stores.map((s) => s.storeNumber);
  const [rows, sell, times] = await Promise.all([
    modelStock(product.model, cc),
    sellouts({ storeNumbers: numbers, parts: product.parts, country: cc }),
    // The same read, with the same arguments, as the product's stock page for this place: one cache entry for both.
    gearRestockTimes(product.model, cc, gearSince(cc, product.model), place.level === "country" ? null : place.stores, product.parts),
  ]);
  const lines = storeLines(indexStock({ [product.model]: rows }), product, place.stores);
  const now = gearNowFrom({ stores: place.stores, lines, parts: product.parts, times, sell });
  return { product, place, lines, sell, times, now };
});
/** What a page is drawn from: the product, the place, its stores' live lines and its restock record. */
export type GearTimesData = NonNullable<Awaited<ReturnType<typeof load>>>;
type Loaded = GearTimesData;

/** The product and the place as the page's language names them: "Apple TV 4K", "Ohio", "in Ohio". */
function wordsOf(d: Pick<Loaded, "product" | "place">, c: Country, lang: Lang, D: Dict) {
  const pname = productLabel(d.product.name, lang);
  const placeNm = placeName(d.place, lang);
  const label = d.place.level === "country" && c.cc !== "us" ? D.views.common.inCountry(c) : D.views.product.inPlace(placeNm, d.place.level);
  // A region that shares its name with a city page of the country (the province of Rome and Rome) says what it is
  // in its title and H1, as the iPhone Duo's pages do (lib/seo/placeTitles.ts); everything else keeps the bare name.
  const tag = d.place.level === "state" ? regionTag(c.cc, d.place.state!, lang) : null;
  return { pname, placeNm, label, named: (text: string) => tagPlace(text, placeNm, tag) };
}

/** The question with its short promise where it fits a result line, the bare question where it does not. */
function titleOf(W: Dict["modules"]["gearTimes"], pname: string, label: string, named: (text: string) => string = (x) => x): string {
  const full = named(W.title(pname, label));
  return full.length <= 60 ? full : named(W.titleShort(pname, label));
}

function descriptionOf(d: Loaded, lang: Lang, D: Dict, pname: string, label: string): string {
  const W = D.modules.gearTimes;
  const now = d.now;
  if (now.unknown) return W.h1(pname, label);
  const usual = now.pattern && now.peakHour != null;
  return W.description({
    name: pname, label, n: now.n, days: Math.max(1, now.days), since: dateIn(now.since, lang),
    pct: usual ? pctIn(now.window.share, lang) : null, range: usual ? D.views.restockTimes.fmt.range(now.window.from, now.window.to) : null,
  });
}

/**
 * hreflang of a country page: the same subject in every country that sells it. English pages point at each other
 * (x-default: the US page); native versions form their own cluster, as everywhere on the site (shared.ts).
 */
function countryLanguages(s: GearTimesSubject, loc: Locale): Record<string, string> {
  if (loc.native) return Object.fromEntries(NATIVE_LOCALES.filter((l) => gearTimesSold(s, l.cc)).map((l) => [l.tag, pathInLocale(gearTimesPath(s, l.cc), l)]));
  return { ...Object.fromEntries(gearTimesCountries(s).map((cc) => [COUNTRIES[cc].hreflang, gearTimesPath(s, cc)])), "x-default": gearTimesPath(s, "us") };
}

export async function gearTimesMetadata(c: Country, subject: GearTimesSubject, segments: string[] = [], loc: Locale = englishLocale(c.cc)): Promise<Metadata> {
  const d = await load(c.cc, subject.productSlug, segments.join("/"));
  if (!d) return {};
  const D = dict(loc.lang);
  const { pname, label, named } = wordsOf(d, c, loc.lang, D);
  const title = titleOf(D.modules.gearTimes, pname, label, named);
  const description = descriptionOf(d, loc.lang, D, pname, label);
  const path = gearTimesPath(subject, c.cc, segments);
  const alternates = segments.length > 0 ? alternatesIn(path, loc) : { canonical: pathInLocale(path, loc), languages: countryLanguages(subject, loc) };
  return {
    title: { absolute: `${title} · PickupChecker` },
    description,
    alternates,
    openGraph: { type: "article", siteName: "PickupChecker", title, description, url: alternates.canonical },
  };
}

/* ---------------------------------------------------------------- small parts */

const th = "border-b border-line-2 py-2 pe-3 text-start font-semibold text-ink";
const td = "py-2 pe-3 align-top tabular-nums";
const rowTh = "py-2 pe-3 text-start font-medium text-ink";
const inText = "underline underline-offset-2";

function Table({ caption, head, children, min = "24rem" }: { caption: string; head: string[]; children: ReactNode; min?: string }) {
  return (
    <div className="my-5 overflow-x-auto">
      <table className="w-full border-collapse text-sm" style={{ minWidth: min }}>
        <caption className="mb-2 text-start text-xs text-ink-3">{caption}</caption>
        <thead><tr>{head.map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function ChipLinks({ items }: { items: { href: string; label: string }[] }) {
  if (items.length === 0) return null;
  return <div className="my-3 flex flex-wrap gap-1.5">{items.map((l) => <Link key={l.href} href={l.href} className="chip chip-sm no-underline!">{l.label}</Link>)}</div>;
}

interface Section { id: string; nav: string; h2: string; body: ReactNode }

/* ---------------------------------------------------------------- the page */

export async function GearTimesPage({ country: c, subject, segments = [] }: { country: Country; subject: GearTimesSubject; segments?: string[] }) {
  // The measured check intervals the method line quotes (cached an hour; null-safe).
  const [d, stats] = await Promise.all([load(c.cc, subject.productSlug, segments.join("/")), serviceStats()]);
  if (!d) notFound();
  return <GearTimesView country={c} subject={subject} segments={segments} d={d} stats={stats} />;
}

/** The page from its data (pure: tests render it from fixtures). */
export function GearTimesView({ country: c, subject, segments = [], d, stats }: { country: Country; subject: GearTimesSubject; segments?: string[]; d: GearTimesData; stats: ServiceStats | null }) {
  const cc = c.cc;
  const us = cc === "us";
  const loc = pageLocale();
  const lang = loc.lang;
  const D = dictT();
  const W = D.modules.gearTimes;
  const w = D.modules.gearNow;
  const G = D.gear.times;
  const dw = D.modules.duoNow;
  const F = D.views.restockTimes.fmt;
  const { product, place, lines, sell, times: t, now } = d;
  const tree = treeOf(cc);
  const { pname, placeNm, label, named } = wordsOf(d, c, lang, D);
  /** A table's caption: what it lists, of which product, where — so the table still says what it is when lifted out of the page. */
  const cap = (what: string) => `${what} · ${pname} · ${placeNm}`;
  const model = gearTimesModel(product.model as GearKey);
  const modelProduct = tree.productBySlug(model.productSlug)!;
  const modelName = productLabel(modelProduct.name, lang);
  const many = product.parts.length > 1;
  const since = dateIn(now.since, lang);
  const title = titleOf(W, pname, label, named);
  const enPath = gearTimesPath(subject, cc, segments);
  const url = `${SITE}${pathInLocale(enPath, loc)}`;

  const storeOf = (n: string) => place.stores.find((s) => s.storeNumber === n) ?? storeByNumber(n);
  const storeHref = (s: Store) => productPath(product, storePlace(s));
  const liveHref = productPath(product, place);
  const alert = placeAlert(product, place);
  const zones = [...new Set(place.stores.map((s) => storeTimeZone(s)))];
  const tz = zones.length === 1 ? zones[0] : c.timeZone;
  const stamp = (iso: string, storeNumber?: string | null) => { const s = storeNumber ? storeOf(storeNumber) : undefined; return stampIn(iso, s ? storeTimeZone(s) : tz, lang); };
  const cfg = (partNumber: string) => { const i = itemFor(partNumber, cc); return i ? configLabel(i, lang) : partNumber; };

  // The Key facts, in gearNow's order: [restocks since tracking began | none yet | unknown], then [the usual hours |
  // why none is named yet], … The page's first sentence is the one that answers "when".
  const facts = gearKeyFacts(now, { product: pname, label, one: false, lang, D, country: cc });
  const known = !now.unknown;
  const any = known && now.n > 0;
  const usual = any && now.pattern && now.peakHour != null;
  const answer = any ? facts[1] ?? facts[0] : facts[0];
  const first = facts[0];

  /* ---- by hour, by day */
  const hours = t.byHour.map((count, hour) => ({ hour, count })).filter((h) => h.count > 0);
  const tracked = Math.max(t.daily.length, t.days, 1);
  const days = [...t.daily].reverse().slice(0, MAX_DAYS);
  const todayYmd = t.today?.date;

  /* ---- by store, by place */
  const storeRows = t.topStores.map((r) => ({ ...r, store: storeOf(r.storeNumber) })).filter((r): r is typeof r & { store: Store } => Boolean(r.store) && r.restocks > 0).slice(0, MAX_ROWS);
  // A country breaks down by its regions, a region by its cities; a city by its stores alone.
  const unit = place.level === "country" ? "region" : place.level === "state" ? "city" : null;
  const placeHref = (regionSlug: string, citySlug?: string): string | null => {
    const r = gearTimesTarget(subject, cc, regionSlug, citySlug);
    if (r) return "page" in r ? r.page.path : r.redirect;
    // A version has no place pages: its stock page for the place.
    const p = citySlug ? tree.resolvePlace([regionSlug, citySlug]) : tree.resolvePlace([regionSlug]);
    return p ? productPath(product, "redirect" in p ? { segments: p.redirect, country: cc } : p) : null;
  };
  const placeRows = (unit === "region"
    ? t.byRegion.map((r) => ({ key: r.slug, name: regionLabel(cc, r.name, lang), restocks: r.restocks, stores: r.stores, total: r.storesTotal, href: placeHref(r.slug) }))
    : unit === "city"
      ? t.byCity.map((r) => ({ key: r.slug, name: cityLabel(cc, r.name, lang), restocks: r.restocks, stores: r.stores, total: r.storesTotal, href: placeHref(place.stateSlug!, r.slug) }))
      : []).filter((r) => r.restocks > 0).slice(0, MAX_ROWS);

  /* ---- by version */
  const subjectOfPart = (partNumber: string) => { const i = itemFor(partNumber, cc); return i ? gearTimesSubjectOf(tree.productFor(product.model, i.storage, i.color)) : undefined; };
  const listingNow = (partNumber: string) => lines.filter((l) => l.available.some((i) => i.partNumber === partNumber)).length;
  const versionRows = many ? t.byPart.map((r) => ({ ...r, label: cfg(r.partNumber), href: (() => { const s = subjectOfPart(r.partNumber); return s && s.slug !== subject.slug ? gearTimesPath(s, cc) : null; })(), now: listingNow(r.partNumber) })) : [];

  /* ---- how long */
  const timed = now.medianN || sell.summary.n;
  const lasts: ReactNode = now.medianSec != null && now.medianN >= MEDIAN_MIN
    ? w.fMedian({ median: about(now.medianSec, lang, dw), n: now.medianN, label, since, name: pname })
    : W.lastsTooFew({ n: timed, min: MEDIAN_MIN, name: pname, label });

  const lead = (node: ReactNode) => <p><b>{node}</b></p>;
  const noneYet = lead(first.node);

  const sections: Section[] = [];
  sections.push({
    id: "hours", nav: W.nav.hours, h2: W.h2.hours(pname, label),
    body: (
      <>
        {lead(answer.node)}
        {any && hours.length > 0 && (
          <>
            <Table caption={cap(W.nav.hours)} head={[W.head.hour, W.head.restocks, W.head.share]}>
              {hours.map((h) => (
                <tr key={h.hour} className="border-b border-line">
                  <th scope="row" className={rowTh}>{F.range(h.hour, h.hour + 1)}</th>
                  <td className={td}>{N(h.count, lang)}</td>
                  <td className={td}>{pctIn(h.count / t.n, lang)}</td>
                </tr>
              ))}
            </Table>
            <p className="text-sm text-ink-3">{W.localNote}</p>
          </>
        )}
      </>
    ),
  });
  if (any) sections.push({
    id: "days", nav: W.nav.days, h2: W.h2.days(pname, label),
    body: (
      <>
        <p>{W.daysLead({ days: t.days, tracked, name: pname, label, since })}</p>
        <Table caption={cap(W.nav.days)} head={[W.head.date, W.head.restocks, W.head.stores, W.head.busiest]}>
          {days.map((r) => (
            <tr key={r.date} className="border-b border-line">
              <th scope="row" className={rowTh}>{F.date(r.date)}{r.date === todayYmd ? ` · ${W.soFar}` : ""}</th>
              <td className={td}>{N(r.restocks, lang)}</td>
              <td className={td}>{N(r.stores, lang)}</td>
              <td className={td}>{r.peakHour != null ? F.range(r.peakHour, r.peakHour + 1) : "–"}</td>
            </tr>
          ))}
        </Table>
      </>
    ),
  });
  // By weekday: named only once the data spans two weeks (restockTimes.ts WEEKDAY_MIN_SPAN sets peakWeekday), as the
  // Duo's pages do; before that the day-by-day table answers "which days".
  if (any && t.peakWeekday != null) {
    const order = [1, 2, 3, 4, 5, 6, 0];
    sections.push({
      id: "weekdays", nav: G.nav.weekdays, h2: G.weekdaysH2(pname, label),
      body: (
        <>
          <p>{G.weekdaysLead({ day: F.weekday(t.peakWeekday), k: t.byWeekday[t.peakWeekday], n: t.n, span: t.spanDays, name: pname, label })}</p>
          <Table caption={cap(G.nav.weekdays)} head={[G.weekdayHead, W.head.restocks, W.head.share]}>
            {order.map((d) => (
              <tr key={d} className="border-b border-line">
                <th scope="row" className={rowTh}>{F.weekday(d)}</th>
                <td className={td}>{N(t.byWeekday[d], lang)}</td>
                <td className={td}>{pctIn(t.byWeekday[d] / t.n, lang)}</td>
              </tr>
            ))}
          </Table>
          <p className="text-sm text-ink-3">{G.weekdaysNote}</p>
        </>
      ),
    });
  }
  if (any && place.stores.length > 1 && storeRows.length > 0) {
    const top = storeRows[0];
    sections.push({
      id: "stores", nav: W.nav.stores, h2: W.h2.stores(pname, label),
      body: (
        <>
          <p>{W.most({ who: <Link href={storeHref(top.store)} className={inText}>{appleStoreLabel(top.store, lang)}</Link>, k: top.restocks, n: t.n, name: pname, label })}</p>
          <Table caption={cap(W.nav.stores)} head={[W.head.store, W.head.city, W.head.restocks, W.head.last]} min="30rem">
            {storeRows.map((r) => (
              <tr key={r.storeNumber} className="border-b border-line">
                <th scope="row" className={rowTh}><Link href={storeHref(r.store)} className={inText}>{appleStoreLabel(r.store, lang)}</Link></th>
                <td className={td}>{cityLabel(cc, r.store.city, lang)}</td>
                <td className={td}>{N(r.restocks, lang)}</td>
                <td className={td}><time dateTime={r.lastAt}>{stamp(r.lastAt, r.storeNumber)}</time></td>
              </tr>
            ))}
          </Table>
        </>
      ),
    });
  }
  if (any && unit && placeRows.length > 1) {
    const top = placeRows[0];
    sections.push({
      id: "places", nav: W.nav.places, h2: W.h2.places(pname, label),
      body: (
        <>
          <p>{W.most({ who: top.href ? <Link href={top.href} className={inText}>{top.name}</Link> : top.name, k: top.restocks, n: t.n, name: pname, label })}</p>
          <Table caption={cap(W.nav.places)} head={[W.head.place, W.head.restocks, W.head.stores]}>
            {placeRows.map((r) => (
              <tr key={r.key} className="border-b border-line">
                <th scope="row" className={rowTh}>{r.href ? <Link href={r.href} className={inText}>{r.name}</Link> : r.name}</th>
                <td className={td}>{N(r.restocks, lang)}</td>
                <td className={td}>{N(r.stores, lang)} / {N(r.total, lang)}</td>
              </tr>
            ))}
          </Table>
        </>
      ),
    });
  }
  if (many) {
    const top = any ? now.topPart : null;
    sections.push({
      id: "versions", nav: W.nav.versions, h2: W.h2.versions(pname, label),
      body: (
        <>
          {top && top.restocks > 0 ? lead(w.fTop({ config: cfg(top.partNumber), k: top.restocks, n: now.n, pct: pctIn(top.share, lang), label, since, name: pname })) : noneYet}
          <Table caption={cap(W.nav.versions)} head={[W.head.version, W.head.restocks, W.head.share, W.head.last, W.head.now]} min="34rem">
            {versionRows.map((r) => (
              <tr key={r.partNumber} className="border-b border-line">
                <th scope="row" className={rowTh}>{r.href ? <Link href={r.href} className={inText}>{r.label}</Link> : r.label}</th>
                <td className={td}>{N(r.restocks, lang)}</td>
                <td className={td}>{any ? pctIn(r.restocks / t.n, lang) : "–"}</td>
                <td className={td}>{r.lastAt ? <time dateTime={r.lastAt}>{stamp(r.lastAt, r.lastStore)}</time> : "–"}</td>
                <td className={td}>{N(r.now, lang)} / {N(place.stores.length, lang)}</td>
              </tr>
            ))}
          </Table>
        </>
      ),
    });
  }
  sections.push({ id: "lasts", nav: W.nav.lasts, h2: W.h2.lasts(pname, label), body: known ? lead(lasts) : noneYet });

  // The questions every one of these pages answers whatever the numbers (the Duo's restock-times pages have them too):
  // why apple.com shows "unavailable" everywhere, what to do the moment a store lists it, and how a restock is counted.
  const medianText = now.medianSec != null && now.medianN >= MEDIAN_MIN ? about(now.medianSec, lang, dw) : null;
  sections.push({
    id: "unavailable", nav: G.nav.unavailable, h2: G.unavailableH2(pname),
    body: (
      <>
        {lead(G.unavailableLead(pname))}
        {G.unavailableBody({ name: pname, label, median: medianText, days: any ? `${N(t.days, lang)}/${N(tracked, lang)}` : null }).map((x) => <p key={x}>{x}</p>)}
      </>
    ),
  });
  sections.push({
    id: "buying", nav: G.nav.buying, h2: G.buyingH2(pname),
    body: (
      <>
        {lead(G.buyingLead(pname))}
        <ol>{G.buying({ name: pname, many }).map((x) => <li key={x}>{x}</li>)}</ol>
        <p><Link href={alert} className={inText}>{dw.alertMe(label)}</Link></p>
      </>
    ),
  });
  sections.push({
    id: "method", nav: G.nav.method, h2: G.methodH2(pname),
    body: <ul>{G.method({ name: pname, label }).map((x) => <li key={x}>{x}</li>)}</ul>,
  });

  /* ---- links: the same question elsewhere, for each version, and the product's other pages */
  const short = (k: CountryCode) => (lang === "en" ? COUNTRIES[k].short : countryLabel(k, lang));
  const own = gearTimesPlaces(subject, cc);
  const regionName = (name: string) => regionLabel(cc, name, lang);
  const cityName = (name: string) => cityLabel(cc, name, lang);
  const elsewhere: { href: string; label: string }[] = [];
  if (place.level !== "country") elsewhere.push({ href: gearTimesPath(subject, cc), label: short(cc) });
  if (place.level === "city") {
    const region = own.regions.find((r) => r.regionSlug === place.stateSlug);
    if (region) elsewhere.push({ href: region.path, label: regionName(region.region) });
    for (const p of own.cities) if (p.regionSlug === place.stateSlug && p.citySlug !== place.citySlug) elsewhere.push({ href: p.path, label: cityName(p.city!) });
  }
  if (place.level === "state") {
    for (const p of own.cities) if (p.regionSlug === place.stateSlug) elsewhere.push({ href: p.path, label: cityName(p.city!) });
    for (const n of tree.neighborRegions(place.state!)) { const p = own.regions.find((r) => r.region === n.state); if (p) elsewhere.push({ href: p.path, label: regionName(p.region) }); }
  }
  if (place.level === "country") {
    for (const p of own.regions) elsewhere.push({ href: p.path, label: regionName(p.region) });
    // Cities whose region has no page of its own (a one-city region, a city that is its whole region).
    for (const p of own.cities) if (!own.regions.some((r) => r.regionSlug === p.regionSlug)) elsewhere.push({ href: p.path, label: cityName(p.city!) });
    // The other countries: every one from an English page; from a native page only those with a version in the same
    // language (PendingLink sends "/at/…" on a German page to "/de-at/…"), never a page in another language.
    for (const k of gearTimesCountries(subject)) if (k !== cc && (!loc.native || localizePath(gearTimesPath(subject, k), lang) !== gearTimesPath(subject, k))) elsewhere.push({ href: gearTimesPath(subject, k), label: short(k) });
  }

  const versions = gearTimesVersions(product.model as GearKey, cc);
  const versionLinks = versions.length === 0 ? [] : [
    ...(subject.version ? [{ href: gearTimesPath(model, cc), label: modelName }] : []),
    ...versions.filter((s) => s.slug !== subject.slug).map((s) => { const p = tree.productBySlug(s.productSlug)!; return { href: gearTimesPath(s, cc), label: productLabel(p.name, lang).replace(`${modelName} `, "") }; }),
  ];

  const samePlaceOf = (p: Product): string | null => {
    const s = gearTimesSubjectOf(p);
    if (!s || !gearTimesSold(s, cc)) return null;
    if (place.level === "country") return gearTimesPath(s, cc);
    const r = gearTimesTarget(s, cc, place.stateSlug!, place.level === "city" ? place.citySlug : undefined);
    return r && "page" in r ? r.page.path : null;
  };
  const more: { href: string; label: string }[] = [
    { href: liveHref, label: W.links.live(pname, label) },
    ...GEAR.filter((g) => g.key !== product.model).flatMap((g) => { const p = tree.productBySlug(g.slug); const href = p ? samePlaceOf(p) : null; return p && href ? [{ href, label: W.links.times(productLabel(p.name, lang), label) }] : []; }),
    // The product's other question pages are written in English: every one in the US, elsewhere the ones the country
    // has (content/gear-questions.ts). A native page links to none of them.
    ...(loc.native ? [] : gearQuestionsOf(product.model as GearKey).filter((q) => q.kind !== "restock-times" && (us || GEAR_COUNTRY_QUESTION_SLUGS.includes(q.slug))).map((q) => ({ href: `${prefixOf(cc)}/${q.slug}`, label: q.label }))),
  ];

  /* ---- FAQ, sources, structured data */
  const faq: Faq[] = [
    { q: W.faq.scheduleQ(pname, label), a: W.faq.scheduleA(first.text) },
    { q: W.faq.whenQ(pname, label), a: usual ? W.faq.whenA({ range: F.range(now.window.from, now.window.to), zone: dw.zone(now.zones.length === 1 ? now.zones[0] : null), pct: pctIn(now.window.share, lang) }) : W.faq.whenNone({ label, min: PATTERN_MIN, minDays: PATTERN_MIN_DAYS }) },
    { q: W.faq.sinceQ(pname, label), a: W.faq.sinceA({ since, min: PATTERN_MIN, minDays: PATTERN_MIN_DAYS, medianMin: MEDIAN_MIN }) },
    { q: W.faq.countQ(pname), a: dw.technique },
    { q: W.faq.alertQ(pname, label), a: W.faq.alertA(pname) },
  ];
  const item = itemFor(product.parts[0], cc);
  const sources: Source[] = [
    ...(item ? [{ label: D.views.product.buySource(pname, c), url: appleBuyUrl(item, cc) }] : []),
    us ? pickupHelp("us") : D.place.sources(cc as Exclude<CountryCode, "us">).pickupHelp,
  ];
  const inLanguage = loc.native ? { inLanguage: loc.tag } : {};
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": url, url, name: title, description: descriptionOf(d, lang, D, pname, label), isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${SITE}/#organization` }, dateModified: now.checkedAt ?? now.at, ...inLanguage },
      {
        "@type": "Dataset", "@id": `${url}#dataset`, name: W.ld.name(pname, label), description: facts.map((f) => f.text).join(" "), url,
        creator: { "@id": `${SITE}/#organization` }, isAccessibleForFree: true, temporalCoverage: `${now.since}/..`, spatialCoverage: placeNm,
        variableMeasured: W.ld.variables, measurementTechnique: dw.technique, ...inLanguage,
      },
    ],
  };

  const crumbs: Crumb[] = [
    ...(us ? [] : [{ href: prefixOf(cc), label: short(cc) }]),
    { href: productPath(modelProduct, tree.root), label: modelName },
    ...(place.level === "country" && !subject.version ? [{ label: W.crumb }] : [{ href: gearTimesPath(model, cc), label: W.crumb }]),
    ...(subject.version ? [{ label: pname.replace(`${modelName} `, "") }] : []),
    ...(place.level === "city" ? (() => { const r = own.regions.find((x) => x.regionSlug === place.stateSlug); return r ? [{ href: r.path, label: regionName(r.region) }] : []; })() : []),
    ...(place.level !== "country" ? [{ label: placeName(place, lang, true) }] : []),
  ];

  const nowH2 = W.h2.now(pname, label);
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8" data-page="gear-times">
      <JsonLd data={ld} />
      <Breadcrumbs items={crumbs} />
      <h1 className="display mt-2 text-3xl sm:text-5xl">{named(W.h1(pname, label))}</h1>
      <p className="mt-4 text-lg text-ink-2" data-answer><b className="text-ink">{answer.node}</b></p>
      <p className="mt-2 text-sm text-ink-3">{W.updated(<time dateTime={now.checkedAt ?? now.at}>{stampIn(now.checkedAt ?? now.at, tz, lang)}</time>, since)}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href={alert} className="btn btn-primary">{dw.alertMe(label)}</Link>
        <Link href={liveHref} className="btn btn-ghost">{W.links.live(pname, label)}</Link>
      </div>
      <nav aria-label={D.views.restockTimes.onThisPage} className="mt-6 flex flex-wrap gap-2 text-sm">
        <a href="#now" className="chip px-3 py-1.5 text-xs">{W.nav.now}</a>
        {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="chip px-3 py-1.5 text-xs">{s.nav}</a>)}
        <a href="#faq" className="chip px-3 py-1.5 text-xs">{W.nav.faq}</a>
      </nav>

      <section id="now" className="mt-8 scroll-mt-24" aria-labelledby="now-h">
        <h2 id="now-h" className="text-2xl font-semibold">{nowH2}</h2>
        <GearVerdict d={now} product={pname} label={label} name={placeNm} stores={place.stores} country={cc} storeHref={storeHref} />
        <div className="mt-4">
          <GearNowView d={now} product={pname} label={label} name={placeNm} stores={place.stores} country={cc} storeHref={storeHref} verdictAbove alertHref={alert} ld={false} stats={stats} />
        </div>
      </section>

      <div className="pane prose-site mt-8 p-6 sm:p-8">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2>{s.h2}</h2>
            {s.body}
          </section>
        ))}
        {elsewhere.length > 0 && (
          <section id="elsewhere" className="scroll-mt-24">
            <h2>{W.h2.elsewhere(pname)}</h2>
            <ChipLinks items={elsewhere} />
          </section>
        )}
        {versionLinks.length > 0 && (
          <section id="each-version" className="scroll-mt-24">
            <h2>{W.h2.otherVersions(modelName)}</h2>
            <ChipLinks items={versionLinks} />
          </section>
        )}
        <section id="more" className="scroll-mt-24">
          <h2>{W.h2.more(modelName)}</h2>
          <ChipLinks items={more} />
        </section>
      </div>

      <div className="mt-10"><RichFaq items={faq} facts={emptyFacts(cc)} /></div>
      <section className="mt-8 text-sm" aria-labelledby="src-h" data-block="gear-sources">
        <h2 id="src-h" className="text-lg font-semibold">{D.content.sources}</h2>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-ink-2">
          <li>{dw.technique}</li>
          {sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">{x.label}</a></li>)}
        </ol>
      </section>
    </div>
  );
}
