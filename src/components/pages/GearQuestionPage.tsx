/**
 * The question pages of the other tracked products (Apple HomeView, Apple TV 4K, Mac Studio), in the form of the iPhone Duo's:
 * the question as the H1, one quotable answer sentence under it and under every H2, live numbers that are
 * PickupChecker's own, tables instead of paragraphs, 4–5 questions at the end, and JSON-LD (WebPage with
 * dateModified, BreadcrumbList, FAQPage, Dataset or HowTo, ItemList of the stores listing it now).
 *
 * One template, eight questions (content/gear-questions.ts). Every number comes from the product's own rows: the
 * live status (lib/content/gearNow.ts), the confirmed restocks since its tracking began (restockTimes.ts
 * productRestockTimes) and the latest restocks (stock/queries restockFeed). These products have been tracked since
 * 2026-12-06 (the Mac Studio since 2026-12-12), so every sentence that needs history states how much there is and names no pattern below the site's
 * thresholds (PATTERN_MIN restocks on PATTERN_MIN_DAYS days; 10 timed sell-outs for a median). A read that fails
 * says so instead of showing zeros as facts.
 */
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { Breadcrumbs } from "@/components/seo/Related";
import { Figure } from "@/components/content/Figure";
import { RichFaq } from "@/components/content/RichFaq";
import { JsonLd } from "@/components/seo/JsonLd";
import { NearMeFinder, type NearMeData } from "@/components/content/NearMeFinder";
import { Measured, Points, Stat, StatGrid, type Point } from "@/components/ui/Viz";
import { getFacts, tokenValue } from "@/lib/content/facts";
import type { Faq, Source } from "@/lib/content/types";
import { GEAR, appleFamilyUrl, appleName, catalogFor, cityLine, storeByNumber, storePath, storesOf, type CatalogItem, type Store } from "@/lib/apple/catalog";
import type { GearKey } from "@/lib/apple/catalog-core";
import { COUNTRIES, US, formatPrice, prefixOf, type Country, type CountryCode } from "@/lib/apple/countries";
import { PAID_PLANS, PLANS, REMIND_NOTE, SPEED } from "@/lib/plans";
import { PATTERN_MIN, PATTERN_MIN_DAYS, hourLabel, localStamp } from "@/lib/content/siteFacts";
import { busiestWindow, productRestockTimes, type RestockTimes } from "@/lib/content/restockTimes";
import { gearCountries, gearSnapshotFrom, gearWorld, type GearCountryNow, type GearSnapshot } from "@/lib/content/gearNow";
import { modelStock, restockFeed, type RestockRow } from "@/lib/stock/queries";
import { aAn, alertHref, itemListJsonLd, listWords, plural } from "@/lib/seo/enrich";
import { productPath } from "@/lib/seo/products";
import { treeOf } from "@/lib/seo/tree";
import { GEAR_COUNTRY_QUESTION_SLUGS, RESTOCKS_MOST_TAIL, gearQuestionOf, gearQuestionsOf, gearSince, type GearQuestion, type GearQuestionKind } from "@/content/gear-questions";
import { MAC_STUDIO_BTO, MAC_STUDIO_CONFIGS } from "@/content/gear-pages";
import { gearTimesModel, gearTimesPath, gearTimesPlaces, gearTimesVersions } from "@/lib/content/gearTimesPlaces";

const SITE = "https://pickupchecker.com";
const APPLE_PICKUP = "https://www.apple.com/shop/shipping-pickup";
const WIKI_MEDIAN = "https://en.wikipedia.org/wiki/Median";
const WIKI_INVENTORY = "https://en.wikipedia.org/wiki/Inventory";
/** The day Apple's buy pages were read for a product's versions, prices and countries. */
const APPLE_READ_ON: Record<GearKey, string> = { homeview: "December 6, 2026", "apple-tv-4k": "December 6, 2026", "mac-studio": "December 11, 2026" };
/**
 * What one of a product's versions is called: the HomeView has "versions" (a style and a finish), the Apple TV 4K one
 * "model", the Mac Studio "configurations" (Apple's own word for its chip, memory and storage sets).
 */
const NOUN: Record<GearKey, { one: string; many: string }> = {
  homeview: { one: "version", many: "versions" },
  "apple-tv-4k": { one: "model", many: "models" },
  "mac-studio": { one: "configuration", many: "configurations" },
};
/** "An Apple HomeView", "A Mac Studio". */
const AAn = (next: string) => (aAn(next) === "an" ? "An" : "A");

const n = (x: number) => x.toLocaleString("en-US");
/** Rows of the latest-restocks feed a page reads. */
const FEED_LIMIT = 12;
const pct = (x: number) => (x > 0 && x < 0.005 ? "<1%" : `${Math.round(x * 100)}%`);
const LONG = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
const longDate = (ymd: string) => LONG.format(new Date(`${ymd}T12:00:00Z`));
const SHORT = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
const shortDate = (ymd: string) => SHORT.format(new Date(`${ymd}T12:00:00Z`));
const gearOf = (key: GearKey) => GEAR.find((g) => g.key === key)!;
/** "Tabletop Silver" for the HomeView, "128GB" for the Apple TV 4K and "M5 Max" for the Mac Studio (one colour: not worth saying). */
const versionOf = (key: GearKey, i: Pick<CatalogItem, "storage" | "color">) => (key === "homeview" ? `${i.storage} ${i.color}` : i.storage);

/** The page's address in a country: the US at the top level, another country under its prefix. */
export function gearQuestionPath(q: Pick<GearQuestion, "slug">, cc: CountryCode = "us"): string {
  return `${prefixOf(cc)}/${q.slug}`;
}

/** Does this question have a page in this country? Every question in the US; restock times and "which version restocks most" wherever the product is sold. */
export function gearQuestionExists(q: GearQuestion, cc: CountryCode): boolean {
  if (cc === "us") return true;
  return GEAR_COUNTRY_QUESTION_SLUGS.includes(q.slug) && catalogFor(q.key, cc).length > 0;
}

function words(q: GearQuestion, c: Country) {
  const us = c.cc === "us";
  const name = gearOf(q.key).name;
  const total = storesOf(c.cc).length;
  /** "the 269 US Apple Stores", "the 39 Apple Stores in the UK", "the Apple Store in Turkey" when there is one. */
  const stores = total === 1 ? `the Apple Store ${c.inName}` : us ? `the ${total} US Apple Stores` : `the ${total} Apple Stores ${c.inName}`;
  const title = us ? q.title : q.title.replace("? Hour by Hour", ` ${c.inName}?`).replace(`? ${RESTOCKS_MOST_TAIL[q.key] ?? "All 6 Versions"}`, ` ${c.inName}?`);
  const h1 = us ? q.h1 : q.h1.replace(/\?$/, ` ${c.inName}?`);
  return { us, name, total, stores, title, h1 };
}

const DESCRIPTIONS: Record<GearQuestionKind, (name: string, stores: string, key: GearKey) => string> = {
  "restock-times": (name, stores) => `Every confirmed ${name} restock at ${stores}, by hour, day and store, from checks every ${SPEED.checkSec} seconds. No guessed schedule.`,
  "back-in-stock": (name, stores) => `Is the ${name} back in stock? Which of ${stores} list it for pickup right now and the latest restocks, checked every ${SPEED.checkSec} seconds.`,
  "stock-checker": (name, stores) => `Which of ${stores} list the ${name} for pickup right now, by state, plus every other country that sells it. Checked every ${SPEED.checkSec} seconds.`,
  "stock-alerts": (name) => `${name} in-stock alerts: your Apple Stores checked every ${SPEED.fastSec} seconds, a push about ${SPEED.alertSec} seconds after a confirmed restock. What it covers and costs.`,
  "near-me": (name, stores) => `Which of ${stores} list the ${name} for pickup right now, sorted by distance from you or your ZIP. Checked every ${SPEED.checkSec} seconds.`,
  "where-to-buy": (name, stores) => `Where to buy the ${name} today: which of ${stores} have it for pickup now, and Apple's price in every country that sells it.`,
  "sell-out-times": (name, stores) => `How long ${aAn(name)} ${name} restock stays listed at ${stores}, timed between checks ${SPEED.checkSec} seconds apart, with the sample size stated.`,
  "restocks-most": (name, stores, key) => `${key === "mac-studio" ? `${name} M5 Max and M5 Ultra` : `All six ${name} versions`} side by side: confirmed restocks and the stores listing each now at ${stores}. Checked every ${SPEED.checkSec} seconds.`,
  "how-to-grab": (name) => `How long ${aAn(name)} ${name} restock lasts at Apple Stores, what to set up before one, and the four steps that reserve it in the minute it is listed.`,
  "alert-app": (name) => `Apple's own app sends no ${name} restock alert. PickupChecker does: a push about ${SPEED.alertSec} seconds after your Apple Store lists it. Install, speed, cost.`,
};

/** hreflang between the countries that have this page (restock times, which version restocks most); the others are US-only. */
function languages(q: GearQuestion): Record<string, string> | undefined {
  if (!GEAR_COUNTRY_QUESTION_SLUGS.includes(q.slug)) return undefined;
  const codes = gearCountries(q.key);
  return { ...Object.fromEntries(codes.map((cc) => [COUNTRIES[cc].hreflang, gearQuestionPath(q, cc)])), "x-default": gearQuestionPath(q, "us") };
}

export function gearQuestionMetadata(key: GearKey, kind: GearQuestionKind, country: Country = US): Metadata {
  const q = gearQuestionOf(key, kind);
  if (!q || !gearQuestionExists(q, country.cc)) return {};
  const w = words(q, country);
  const description = DESCRIPTIONS[kind](w.name, w.stores, key);
  const path = gearQuestionPath(q, country.cc);
  return {
    title: { absolute: `${w.title} · PickupChecker` },
    description,
    alternates: { canonical: path, languages: languages(q) },
    openGraph: { type: "article", siteName: "PickupChecker", title: w.title, description, url: path },
  };
}

// ---------------------------------------------------------------- small pieces (the Duo pages' look)

const th = "border-b border-line-2 py-2 pe-3 text-start font-semibold text-ink";
const td = "py-2 pe-3 align-top tabular-nums";
const rowTh = "py-2 pe-3 text-start font-medium text-ink";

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

function Keys({ items }: { items: Point[] }) {
  return <Points items={items} className="my-3 ml-0!" />;
}

function ChipLinks({ items }: { items: { href: string; label: string }[] }) {
  return <div className="my-3 flex flex-wrap gap-1.5">{items.map((l) => <Link key={l.href} href={l.href} className="chip chip-sm no-underline!">{l.label}</Link>)}</div>;
}

function Steps({ steps }: { steps: { title: ReactNode; hint: ReactNode }[] }) {
  return (
    <ol className="my-4 grid gap-3 sm:grid-cols-3">
      {steps.map((s, i) => (
        <li key={i} className="pane-2 flex gap-3 p-4">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-[var(--accent-ink)]">{i + 1}</span>
          <span className="min-w-0 text-sm leading-snug"><span className="block font-semibold text-ink">{s.title}</span><span className="mt-1 block text-xs text-ink-3">{s.hint}</span></span>
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- the page's facts, as sentences

interface Ctx {
  q: GearQuestion;
  c: Country;
  us: boolean;
  name: string;
  short: string;
  total: number;
  /** "the 269 US Apple Stores" */
  stores: string;
  items: CatalogItem[];
  /** Apple's price as a figure: "$299", or the span of a product with two ("$2,499–$5,499"). */
  money: string;
  /** The same in a sentence: "$299", "$2,499 with M5 Max and $5,499 with M5 Ultra". */
  priced: string;
  /** What one of its versions is called ("version", "model", "configuration"), and several. */
  noun: string;
  nouns: string;
  /** The day Apple's buy page was read. */
  read: string;
  snap: GearSnapshot;
  rt: RestockTimes;
  feed: RestockRow[];
  world: GearCountryNow[];
  asOf: string;
  since: string;
  count: number;
  /** Confirmed restocks since tracking began: the history's count, or the live feed's when the cached history lags it. */
  n: number;
  /** The live answer, one sentence. */
  live: string;
  /** What the restock history holds, one sentence. */
  history: string;
  /** The usual hour, or why none is named. */
  pattern: string;
  hasPattern: boolean;
  /** How long a restock lasts, or why no figure is given. */
  lasts: string;
  productHref: string;
  alert: string;
  buy: string;
  path: string;
  page: (kind: GearQuestionKind) => string | null;
}

function build(q: GearQuestion, c: Country, snap: GearSnapshot, rt: RestockTimes, feed: RestockRow[], world: GearCountryNow[], asOf: string): Ctx {
  const w = words(q, c);
  const g = gearOf(q.key);
  const items = catalogFor(q.key, c.cc);
  // One price for every version of a product, except the Mac Studio's two chips.
  const tiers = [...new Map(items.map((i) => [i.price, i])).values()];
  const money = tiers.length > 1 ? `${formatPrice(c, tiers[0].price)}–${formatPrice(c, tiers[tiers.length - 1].price)}` : formatPrice(c, items[0]?.price ?? 0);
  const priced = tiers.length > 1 ? listWords(tiers.map((i) => `${formatPrice(c, i.price)} with ${i.storage}`)) : money;
  const count = snap.now.length;
  const since = gearSince(c.cc, q.key);
  const one = w.total === 1;
  const live = snap.unknown
    ? `Live ${w.name} stock could not be read at this moment.`
    : one
      ? `${appleName(storesOf(c.cc)[0])}, the Apple Store ${c.inName}, ${count > 0 ? "lists" : "does not list"} the ${w.name} for pickup right now (as of ${asOf}).`
      : count > 0
        ? `${count} of ${w.stores} list the ${w.name} for pickup right now (as of ${asOf}).`
        : `None of ${w.stores} lists the ${w.name} for pickup right now (as of ${asOf}).`;
  // The history is cached for five minutes and the feed is not: right after a restock the feed is ahead, and the
  // page must not say "none" above a table that lists one. The larger count is the true lower bound.
  const lag = !rt.unknown && feed.length > rt.n;
  const restocks = rt.unknown ? 0 : Math.max(rt.n, feed.length);
  const nStores = lag ? new Set(feed.map((r) => r.store.storeNumber)).size : rt.stores;
  const fromHistory = rt.latest ? { at: rt.latest.at, store: storeByNumber(rt.latest.storeNumber), item: items.find((i) => i.partNumber === rt.latest!.partNumber) } : null;
  const latest = feed[0] ? { at: new Date(feed[0].at).toISOString(), store: feed[0].store, item: feed[0].item } : fromHistory;
  const history = rt.unknown
    ? `The ${w.name} restock history could not be read just now.`
    : restocks === 0
      ? `No confirmed ${w.name} restock has been recorded ${c.inName} since tracking began on ${longDate(since)}.`
      : `PickupChecker has recorded ${lag && feed.length >= FEED_LIMIT ? "at least " : ""}${plural(restocks, "confirmed restock")} of the ${w.name} at ${plural(nStores, "Apple Store")} ${c.inName} since ${longDate(since)}${latest?.store ? `; the latest was ${latest.item && items.length > 1 ? `${aAn(versionOf(q.key, latest.item))} ${versionOf(q.key, latest.item)}` : "one"} at ${appleName(latest.store)}, ${localStamp(latest.at, latest.store)} store time` : ""}.`;
  const hasPattern = !rt.unknown && rt.peakHour !== null;
  const win = busiestWindow(rt.byHour);
  const pattern = hasPattern
    ? `${pct(win.share)} of them fell between ${hourLabel(win.from)} and ${hourLabel(win.to)} store local time.`
    : `That is too little to name a usual hour: PickupChecker states one only from ${PATTERN_MIN} restocks on ${PATTERN_MIN_DAYS} different days, and says so until then.`;
  const sell = rt.sellout;
  const lasts = sell
    ? `Half of the ${n(sell.n)} ${w.name} restocks timed so far were gone within ${n(sell.medianSec)} seconds, and ${pct(sell.within20min)} within 20 minutes.`
    : `Fewer than 10 ${w.name} restocks have been timed from listing to sell-out so far, which is too few for a typical figure; none is given until there are 10.`;
  const tree = treeOf(c.cc);
  const product = tree.productBySlug(g.slug);
  return {
    q, c, us: w.us, name: w.name, short: g.short, total: w.total, stores: w.stores, items, money, priced, noun: NOUN[q.key].one, nouns: NOUN[q.key].many, read: APPLE_READ_ON[q.key], snap, rt, feed, world, asOf, since, count, n: restocks, live, history, pattern, hasPattern, lasts,
    productHref: product ? productPath(product, tree.root) : prefixOf(c.cc) || "/",
    alert: alertHref({ model: q.key, country: c.cc }),
    buy: appleFamilyUrl(q.key, c.cc),
    path: gearQuestionPath(q, c.cc),
    page: (kind) => { const o = gearQuestionOf(q.key, kind); return o && gearQuestionExists(o, c.cc) ? gearQuestionPath(o, c.cc) : null; },
  };
}

/** The price sentence, word for word in the body and in a FAQ answer (answer engines quote it as is). */
const PRICE_SENTENCE = `Alerts from $${PLANS.plus.priceUsd}/month: the stores you pick are checked every ${SPEED.fastSec} seconds, with a push sent about ${SPEED.alertSec} seconds after a restock is confirmed.`;
const RHYTHM = `Every store is checked every ${SPEED.checkSec} seconds, in the same round as the iPhones; a store that a paid alert points at is checked every ${SPEED.fastSec} seconds.`;
const CONFIRM = "A restock counts only when two consecutive checks agree, and a store's first sighting of a version is not a restock.";

// ---------------------------------------------------------------- sections

interface Section { id: string; nav: string; h2: string; body: ReactNode }

/** "Which versions, what price, how many stores now": every page has it once. */
function versionsSection(x: Ctx): Section {
  const many = x.items.length > 1;
  const studio = x.q.key === "mac-studio";
  const tree = treeOf(x.c.cc);
  // The pages of a product's styles: the HomeView's two on its US pages, the Mac Studio's two chips in every country.
  const styles = !many || !(x.us || studio) ? [] : [...new Set(x.items.map((i) => i.storage))].map((s) => ({ href: productPath(tree.productFor(x.q.key, s), tree.root), label: s }));
  return {
    id: "versions", nav: studio ? "Configurations" : many ? "Versions" : "The model",
    h2: studio ? `Which ${x.name} configurations do Apple Stores stock, and which are in stock now?` : many ? `Which ${x.name} versions does Apple sell, and which are in stock?` : `Which ${x.name} is tracked, and what does it cost?`,
    body: (
      <>
        <p><b>{x.q.key === "homeview"
          ? `Apple sells the ${x.name} ${x.c.inName} in six versions, ${x.money} each: a tabletop display in Silver, Space Gray, Starlight and Rose Pink, and a wall-mounted one in Silver and Space Gray.`
          : studio
            ? `Apple Stores ${x.c.inName} stock two ${x.name} configurations, both in silver: ${MAC_STUDIO_CONFIGS.map((m) => `${m.key} (${m.short}) at ${formatPrice(x.c, x.items.find((i) => i.storage === m.key)?.price ?? 0)}`).join(" and ")}.`
            : `The current ${x.name} is the 4th generation with 128GB of storage, ${x.money} ${x.c.inName}; earlier generations are not tracked.`}</b>{studio ? ` ${MAC_STUDIO_BTO}.` : ""} {studio ? "Configurations" : "Versions"} and prices are Apple&apos;s own (<a href={x.buy} target="_blank" rel="noopener">apple.com buy page</a>, read {x.read}).</p>
        <Table caption={`${x.name}: Apple Stores ${x.c.inName} listing each ${studio ? x.noun : "version"} for pickup at the latest check (${x.asOf})`} head={[studio ? "Configuration" : "Version", "Price", `Stores listing it now (of ${x.total})`, "Last seen in stock"]}>
          {x.snap.byConfig.map((v) => (
            <tr key={v.item.partNumber} className="border-b border-line">
              <th scope="row" className={rowTh}>{versionOf(x.q.key, v.item)}</th>
              <td className={td}>{formatPrice(x.c, v.item.price)}</td>
              <td className={td}>{x.snap.unknown ? "–" : v.stores}</td>
              <td className={td}>{x.snap.unknown ? "–" : v.stores > 0 ? "now" : v.lastAvailableAt && v.lastStore ? `${localStamp(v.lastAvailableAt, v.lastStore)}, ${appleName(v.lastStore)}` : `not since ${shortDate(x.since)}`}</td>
            </tr>
          ))}
        </Table>
        <ChipLinks items={[{ href: x.productHref, label: `${x.name}: every store, live` }, ...styles]} />
      </>
    ),
  };
}

/** The stores listing it now: named when there are few, counted per region when there are many. */
function nowSection(x: Ctx, h2: string): Section {
  const byRegion = new Map<string, typeof x.snap.now>();
  for (const s of x.snap.now) byRegion.set(s.store.state, [...(byRegion.get(s.store.state) ?? []), s]);
  const regions = [...byRegion.keys()].sort();
  const few = x.count > 0 && x.count <= 40;
  const tree = treeOf(x.c.cc);
  const product = tree.productBySlug(gearOf(x.q.key).slug);
  const regionHref = (name: string) => { const place = tree.regionPlace(name); return product && place ? productPath(product, tree.canonicalPlace(place)) : x.productHref; };
  const noun = x.us ? "State" : x.c.regionNoun ? `${x.c.regionNoun[0].toUpperCase()}${x.c.regionNoun.slice(1)}` : "Region";
  return {
    id: "now", nav: "Stores with it now", h2,
    body: (
      <>
        <p><b>{x.live}</b>{!x.snap.unknown && x.count > 0 && <> {few ? "Each one is listed below with the versions it shows." : `They are counted per ${noun.toLowerCase()} below; each ${noun.toLowerCase()} links to its stores.`}</>}</p>
        {few && regions.map((r) => (
          <div key={r}>
            <h3><Link href={regionHref(r)}>{r}</Link></h3>
            <ul>
              {byRegion.get(r)!.map((s) => (
                <li key={s.store.storeNumber}><Link href={storePath(s.store)}>{appleName(s.store)}</Link>, {cityLine(s.store)}{x.items.length > 1 ? <>: {s.items.map((i) => versionOf(x.q.key, i)).join(", ")}</> : null}</li>
              ))}
            </ul>
          </div>
        ))}
        {!x.snap.unknown && !few && x.total > 1 && (
          <Table caption={`${x.name}: Apple Stores listing it for pickup per ${noun.toLowerCase()}, ${x.asOf}`} head={[noun, "Stores listing it now", "Stores"]} min="20rem">
            {x.snap.byRegion.map((r) => (
              <tr key={r.name} className="border-b border-line">
                <th scope="row" className={rowTh}><Link href={regionHref(r.name)}>{r.name}</Link></th>
                <td className={td}>{r.now}</td>
                <td className={td}>{r.total}</td>
              </tr>
            ))}
          </Table>
        )}
        {!x.snap.unknown && x.count === 0 && (
          <Keys items={[
            { text: <>Sold out everywhere is a state Apple&apos;s own page shows as <b className="text-ink">&quot;Currently unavailable&quot;</b>, store by store</> },
            { text: <>{x.history}</> },
            { text: <>An alert on the stores you can reach replaces the refreshing</>, step: true },
          ]} />
        )}
      </>
    ),
  };
}

/** The latest confirmed restocks, one row each. */
function latestSection(x: Ctx): Section {
  const rows = x.feed.slice(0, 10);
  return {
    id: "latest", nav: "Latest restocks", h2: `When was the ${x.name} last restocked, and where?`,
    body: (
      <>
        <p><b>{x.history}</b> {CONFIRM}</p>
        {rows.length > 0 && (
          <Table caption={`The latest confirmed ${x.name} restocks ${x.c.inName}, newest first (store local time)`} head={["When", "Store", ...(x.items.length > 1 ? [x.q.key === "mac-studio" ? "Configuration" : "Version"] : []), "Still listed?"]}>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-line">
                <td className={td}>{localStamp(new Date(r.at).toISOString(), r.store)}</td>
                <th scope="row" className={rowTh}><Link href={storePath(r.store)}>{appleName(r.store)}</Link>, {cityLine(r.store)}</th>
                {x.items.length > 1 && <td className={td}>{versionOf(x.q.key, r.item)}</td>}
                <td className={td}>{r.nowAvailable == null ? "–" : r.nowAvailable ? "yes" : "sold out"}</td>
              </tr>
            ))}
          </Table>
        )}
        <ChipLinks items={[...(x.page("restock-times") ? [{ href: x.page("restock-times")!, label: "By hour, day and store" }] : []), ...(x.page("sell-out-times") ? [{ href: x.page("sell-out-times")!, label: "How long a restock lasts" }] : [])]} />
      </>
    ),
  };
}

/** By hour, by day, by store: the restock-times page's core, stated only as far as the data goes. */
function timesSections(x: Ctx): Section[] {
  const rt = x.rt;
  const blocks = [[0, 6], [6, 9], [9, 12], [12, 15], [15, 18], [18, 24]] as const;
  const total = rt.byHour.reduce((a, b) => a + b, 0);
  const days = rt.daily.slice(-14);
  const top: { store: Store; restocks: number; days: number; lastAt: string }[] = [];
  for (const t of rt.topStores.slice(0, 10)) { const store = storeByNumber(t.storeNumber); if (store) top.push({ store, restocks: t.restocks, days: t.days, lastAt: t.lastAt }); }
  return [
    {
      id: "hour", nav: "By hour", h2: `What time of day does Apple restock the ${x.name}?`,
      body: (
        <>
          <p><b>{rt.unknown ? x.history : x.n === 0 ? `There is no hour to name yet: ${x.history.charAt(0).toLowerCase()}${x.history.slice(1)}` : x.hasPattern ? `${x.pattern.replace(" of them ", ` of the ${n(rt.n)} confirmed restocks since ${longDate(x.since)} `)}` : `${x.history} ${x.pattern}`}</b></p>
          {total > 0 && (
            <Table caption={`Confirmed ${x.name} restocks ${x.c.inName} by store local time, since ${longDate(x.since)} (${n(total)} restocks)`} head={["Local time", "Restocks", "Share"]} min="18rem">
              {blocks.map(([a, b]) => { const k = rt.byHour.slice(a, b).reduce((p, v) => p + v, 0); return (
                <tr key={a} className="border-b border-line">
                  <th scope="row" className={rowTh}>{hourLabel(a)}–{hourLabel(b % 24)}</th>
                  <td className={td}>{n(k)}</td>
                  <td className={td}>{pct(k / total)}</td>
                </tr>
              ); })}
            </Table>
          )}
          <Keys items={[
            { text: <>A time on this page is always the <b className="text-ink">store&apos;s own clock</b>, never a single time zone</> },
            { text: <>What is counted: a store that listed a version as unavailable <b className="text-ink">lists it again</b>, confirmed by a second check</> },
            { text: <>A usual hour is named only from <b className="text-ink">{PATTERN_MIN} restocks on {PATTERN_MIN_DAYS} days</b>; a weekday only over two weeks</>, no: !x.hasPattern },
          ]} />
        </>
      ),
    },
    {
      id: "day", nav: "Day by day", h2: `Does Apple restock the ${x.name} every day?`,
      body: (
        <>
          <p><b>{rt.unknown ? x.history : x.n === 0 ? `Not on any day so far: no confirmed restock since ${longDate(x.since)}.` : rt.n === 0 ? x.history : `On ${plural(rt.days, "day")} of the ${plural(rt.daily.length, "day")} tracked so far (since ${longDate(x.since)}), at least one Apple Store ${x.c.inName} restocked the ${x.name}.`}</b> The table lists every tracked day, zero or not{rt.n < x.n ? "; it refreshes every five minutes, so the newest restocks may not be in it yet" : ""}.</p>
          {days.length > 0 && !rt.unknown && (
            <Table caption={`${x.name} restocks per day ${x.c.inName} (store local dates; the latest ${days.length})`} head={["Day", "Restocks", "Stores"]} min="18rem">
              {[...days].reverse().map((d) => (
                <tr key={d.date} className="border-b border-line">
                  <th scope="row" className={rowTh}>{shortDate(d.date)}</th>
                  <td className={td}>{n(d.restocks)}</td>
                  <td className={td}>{n(d.stores)}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      ),
    },
    {
      id: "stores", nav: "By store", h2: `Which Apple Stores restock the ${x.name} most?`,
      body: (
        <>
          <p><b>{top.length === 0
            ? x.n > 0 ? `${x.history} The per-store ranking refreshes every five minutes and will list them shortly.` : `No store has a confirmed ${x.name} restock yet, so there is no ranking; every store's page shows its own history as it builds.`
            : `${appleName(top[0].store)} (${cityLine(top[0].store)}) has the most so far: ${plural(top[0].restocks, "confirmed restock")} on ${plural(top[0].days, "day")} since ${longDate(x.since)}.`}</b> Count is not a schedule: a store that restocked often may simply sell out often.</p>
          {top.length > 0 && (
            <Table caption={`The Apple Stores ${x.c.inName} with the most confirmed ${x.name} restocks since ${longDate(x.since)}`} head={["Store", "Restocks", "Days", "Last restock (store time)"]}>
              {top.map((t) => (
                <tr key={t.store.storeNumber} className="border-b border-line">
                  <th scope="row" className={rowTh}><Link href={storePath(t.store)}>{appleName(t.store)}</Link>, {cityLine(t.store)}</th>
                  <td className={td}>{n(t.restocks)}</td>
                  <td className={td}>{t.days}</td>
                  <td className={td}>{localStamp(t.lastAt, t.store)}</td>
                </tr>
              ))}
            </Table>
          )}
        </>
      ),
    },
  ];
}

/** Restocks per version: which one comes back most, which is listed most. */
function rankSection(x: Ctx, h2: string): Section {
  const restocks = new Map(x.rt.byPart.map((p) => [p.partNumber, p]));
  const rows = x.snap.byConfig.map((v) => ({ ...v, restocks: restocks.get(v.item.partNumber)?.restocks ?? 0 }));
  const most = [...rows].sort((a, b) => b.restocks - a.restocks)[0];
  const widest = [...rows].sort((a, b) => b.stores - a.stores)[0];
  const answer = x.snap.unknown || x.rt.unknown
    ? "The live figures could not be read just now."
    : x.rt.n === 0
      ? `${x.n === 0 ? `No ${x.noun} has a confirmed restock yet since ${longDate(x.since)}` : `The per-${x.noun} restock counts refresh every five minutes and do not include the newest restocks yet`}; right now the ${versionOf(x.q.key, widest.item)} is the one listed at the most stores (${widest.stores} of ${x.total}).`
      : `The ${versionOf(x.q.key, most.item)} has the most confirmed restocks since ${longDate(x.since)} (${n(most.restocks)}), and the ${versionOf(x.q.key, widest.item)} is listed at the most stores right now (${widest.stores} of ${x.total}).`;
  return {
    id: "rank", nav: x.q.key === "mac-studio" ? "M5 Max vs M5 Ultra" : "Version by version", h2,
    body: (
      <>
        <p><b>{answer}</b> Many restocks mean a {x.noun} that keeps selling out and coming back; many stores listing it mean one that is simply available.</p>
        <Table caption={`${x.name} ${x.nouns} ${x.c.inName}: confirmed restocks since ${longDate(x.since)} and stores listing each now (${x.asOf})`} head={[x.q.key === "mac-studio" ? "Configuration" : "Version", "Confirmed restocks", `Stores listing it now (of ${x.total})`]}>
          {[...rows].sort((a, b) => b.restocks - a.restocks || b.stores - a.stores).map((v) => (
            <tr key={v.item.partNumber} className="border-b border-line">
              <th scope="row" className={rowTh}>{versionOf(x.q.key, v.item)}</th>
              <td className={td}>{x.rt.unknown ? "–" : n(v.restocks)}</td>
              <td className={td}>{x.snap.unknown ? "–" : v.stores}</td>
            </tr>
          ))}
        </Table>
      </>
    ),
  };
}

/** How long a restock stays listed. */
function selloutSection(x: Ctx): Section {
  const sell = x.rt.sellout;
  return {
    id: "sellout", nav: "How long it lasts", h2: `How long does ${aAn(x.name)} ${x.name} restock stay in stock?`,
    body: (
      <>
        <p><b>{x.lasts}</b> A sell-out time here is the span from the check that first saw the version listed to the check that first saw it gone, so it is accurate to one check interval.</p>
        {sell ? (
          <StatGrid cols={3} className="my-4">
            <Stat value={n(sell.medianSec)} unit="s" label={<>the <a href={WIKI_MEDIAN} target="_blank" rel="noopener">median</a> of {n(sell.n)} timed restocks</>} tone="warn" />
            <Stat value={pct(sell.within2min)} label="gone within 2 minutes" />
            <Stat value={n(sell.fastestSec)} unit="s" label="the shortest one timed" />
          </StatGrid>
        ) : (
          <Keys items={[
            { text: <>Timed so far: <b className="text-ink">fewer than 10</b> restocks from listing to sell-out since {longDate(x.since)}</>, no: true },
            { text: <>Listed right now at <b className="text-ink">{x.snap.unknown ? "–" : x.count} of {x.total}</b> stores: a version that stays listed has no sell-out to time</> },
            { text: <>The figure appears here by itself once 10 restocks have been timed</>, step: true },
          ]} />
        )}
        <Measured>
          Stores are checked every {SPEED.checkSec} seconds (every {SPEED.fastSec} where a paid alert points), so a listing shorter than one interval can be missed entirely and every time is an upper bound. A restock still listed now has no end yet and is not in the sample.
        </Measured>
      </>
    ),
  };
}

/** How often we check, and what counts. */
function checksSection(x: Ctx): Section {
  return {
    id: "checks", nav: "How it is checked", h2: `How often is ${x.name} stock checked?`,
    body: (
      <>
        <p><b>{RHYTHM}</b> {CONFIRM}</p>
        <StatGrid cols={3} className="my-4">
          <Stat value={SPEED.checkSec} unit="s" label={`between checks of every Apple Store ${x.c.inName}`} />
          <Stat value={SPEED.fastSec} unit="s" label="between checks of a store with a paid alert" tone="accent" />
          <Stat value={`~${SPEED.alertSec}`} unit="s" label="from a confirmed restock to the push being sent" />
        </StatGrid>
        <Keys items={[
          { text: <>The source is Apple&apos;s own in-store pickup availability, the same answer apple.com gives a shopper</> },
          { text: <>An error or a missing answer is <b className="text-ink">never</b> recorded as &quot;sold out&quot;</> },
          { text: <>Measured intervals, not the plan: the <Link href="/service-report">service report</Link></>, step: true },
        ]} />
      </>
    ),
  };
}

/** Checking on apple.com by hand. */
function appleSection(x: Ctx): Section {
  return {
    id: "apple", nav: "On apple.com", h2: `How do I check ${x.name} pickup on apple.com myself?`,
    body: (
      <>
        <p><b>Open Apple&apos;s <a href={x.buy} target="_blank" rel="noopener">{x.name} buy page</a>, choose {x.items.length > 1 ? `the ${x.noun}` : "the model"}, pick pickup and enter your {x.us ? "ZIP code" : "postcode or city"}: Apple lists the nearby stores as available today or currently unavailable for that one version at that one moment</b> (<a href={APPLE_PICKUP} target="_blank" rel="noopener">Apple: Delivery and Pickup</a>).</p>
        <Steps steps={[
          { title: x.items.length > 1 ? `Choose the ${x.noun}` : "Open the buy page", hint: x.q.key === "mac-studio" ? "Apple answers for one configuration at a time. Keep the memory and storage as offered: change either and the Mac is built to order, with no pickup today." : x.items.length > 1 ? "Apple answers for one style and finish at a time; a different finish is a different answer." : "There is one current model, so one answer per store." },
          { title: "Pick pickup, enter where you are", hint: "Apple shows about a dozen stores around that place, not the whole country." },
          { title: "Read each store's line", hint: "Available today can be reserved now; currently unavailable means not at this moment, and says nothing about an hour from now." },
        ]} />
        <p>This page does the same reading for every store at once, every {SPEED.checkSec} seconds, and keeps what Apple&apos;s page does not: when each store last had it.</p>
      </>
    ),
  };
}

/** Alerts: what one covers, what it costs, how to set it. */
function alertSection(x: Ctx, long: boolean): Section {
  return {
    id: "alerts", nav: "Alerts", h2: long ? `How do ${x.name} stock alerts work?` : `Can I get an alert when the ${x.name} is back in stock?`,
    body: (
      <>
        <p><b>{long ? `An alert is one Apple Store and one ${x.name} ${x.noun}: from the moment it is on, that store is checked every ${SPEED.fastSec} seconds and a push is sent about ${SPEED.alertSec} seconds after a restock there is confirmed.` : `Yes. ${PRICE_SENTENCE}`}</b>{long ? <> Alerts start at ${PLANS.plus.priceUsd}/month for {PLANS.plus.limit} alerts; looking at live stock is free.</> : null}</p>
        <Steps steps={[
          { title: x.items.length > 1 ? `Tick the ${x.nouns}` : "Open the alert setup", hint: x.q.key === "mac-studio" ? "M5 Max and M5 Ultra are separate alerts, so you only hear about the one you want." : x.items.length > 1 ? "Each style and finish is its own alert, so you only hear about the one you want." : `The ${x.name} has one model; it is preselected from this page.` },
          { title: "Tick the stores you can reach", hint: "A pickup order is collected in person: two or three reachable stores beat one far away." },
          { title: "Turn notifications on", hint: "On an iPhone: add PickupChecker to the Home Screen first; without any device, the alert arrives by email." },
        ]} />
        {long && (
          <>
            <Table caption="The paid plans: what each one covers" head={["Plan", "Price", `Alerts (store × ${x.q.key === "mac-studio" ? x.noun : "version"})`]} min="18rem">
              {PAID_PLANS.map((k) => (
                <tr key={k} className="border-b border-line">
                  <th scope="row" className={rowTh}>{PLANS[k].name}</th>
                  <td className={td}>${PLANS[k].priceUsd}/month</td>
                  <td className={td}>{PLANS[k].limit}</td>
                </tr>
              ))}
            </Table>
            <Keys items={[
              { text: <>One alert per batch: the push goes out when a store that had none <b className="text-ink">lists it again</b></> },
              { text: <>Then {REMIND_NOTE}</> },
              { text: <>{AAn(x.name)} {x.name} alert counts toward the plan exactly like an iPhone one</> },
              { text: <>PickupChecker cannot reserve for you: you place the pickup order on apple.com yourself</>, no: true },
            ]} />
          </>
        )}
        <p><Link href={x.alert} className="btn btn-primary">Set {aAn(x.name)} {x.name} alert</Link></p>
      </>
    ),
  };
}

/** Every country that sells it. */
function countriesSection(x: Ctx): Section | null {
  if (x.world.length === 0) return null;
  const all = x.world.length === Object.keys(COUNTRIES).length;
  const g = gearOf(x.q.key);
  return {
    id: "countries", nav: "Other countries", h2: `In which countries can I pick up the ${x.name} at an Apple Store?`,
    body: (
      <>
        <p><b>{all
          ? `In all ${x.world.length} countries PickupChecker tracks: Apple sells the ${x.name} in each of them, and every Apple Store there is checked.`
          : `In ${listWords(x.world.map((r) => (r.country.cc === "us" ? "the US" : r.country.cc === "uk" ? "the UK" : r.country.name)), 8)}: Apple sells the ${x.name} in those ${x.world.length} countries only, and every Apple Store in them is checked.`}</b> Prices are Apple&apos;s own in each country (read {x.read}).</p>
        <Table caption={`${x.name} by country: Apple Stores listing it for pickup at the latest check, and Apple's price`} head={["Country", "Stores listing it now", "Stores", x.q.key === "mac-studio" ? "Apple's price (M5 Max / M5 Ultra)" : "Apple's price", "Tax"]} min="30rem">
          {x.world.map((r) => (
            <tr key={r.country.cc} className="border-b border-line">
              <th scope="row" className={rowTh}><Link href={`${prefixOf(r.country.cc)}/stock/${g.slug}`}>{r.country.name}</Link></th>
              <td className={td}>{r.now == null ? "–" : r.now}</td>
              <td className={td}>{r.total}</td>
              <td className={td}>{r.prices.length > 1 ? r.prices.map((v) => formatPrice(r.country, v)).join(" / ") : formatPrice(r.country, r.price)}</td>
              <td className="py-2 pe-3 align-top text-ink-3">{r.country.cc === "us" || r.country.cc === "ca" ? "before sales tax" : r.country.taxNote}</td>
            </tr>
          ))}
        </Table>
      </>
    ),
  };
}

/** Where to buy: the three ways, and which one this site can see. */
function channelsSection(x: Ctx): Section {
  return {
    id: "channels", nav: "Ways to buy", h2: `Where is the ${x.name} sold, and which of those can be checked live?`,
    body: (
      <>
        <p><b>Apple sells the {x.name} at its stores and on apple.com; PickupChecker reads the first of those, in-store pickup, at every Apple Store, and does not track delivery dates or other retailers.</b></p>
        <Table caption={`Ways to buy the ${x.name}, and what this page knows about each`} head={["Where", "What you get", "Tracked here"]} min="26rem">
          <tr className="border-b border-line">
            <th scope="row" className={rowTh}>Apple Store pickup</th>
            <td className="py-2 pe-3 align-top">Reserved on apple.com, collected at the store, often the same day (<a href={APPLE_PICKUP} target="_blank" rel="noopener">Apple: Delivery and Pickup</a>)</td>
            <td className="py-2 pe-3 align-top">Yes: every store, every {SPEED.checkSec} seconds</td>
          </tr>
          <tr className="border-b border-line">
            <th scope="row" className={rowTh}>apple.com delivery</th>
            <td className="py-2 pe-3 align-top">Shipped to you; the date is on <a href={x.buy} target="_blank" rel="noopener">Apple&apos;s buy page</a></td>
            <td className="py-2 pe-3 align-top">No</td>
          </tr>
          <tr className="border-b border-line">
            <th scope="row" className={rowTh}>Other retailers</th>
            <td className="py-2 pe-3 align-top">Their own stock and prices</td>
            <td className="py-2 pe-3 align-top">No</td>
          </tr>
        </Table>
        <Keys items={[
          { text: <>Pickup is the only one of the three that can turn &quot;none&quot; into &quot;today&quot; within minutes, which is why it is the one worth watching</> },
          { text: <>The price is the same at every Apple Store of a country: <b className="text-ink">{x.priced}</b> {x.c.inName}</> },
        ]} />
      </>
    ),
  };
}

/** The finder (US): rank the stores from where the reader is. */
function finderData(x: Ctx): NearMeData {
  return {
    stock: Object.fromEntries(x.snap.now.map((s) => [s.store.storeNumber, s.items.map((i) => versionOf(x.q.key, i))])),
    total: x.items.length,
    alertPattern: alertHref({ model: x.q.key, store: "STORE_NUMBER" }),
    asOf: x.asOf,
    name: x.name,
    short: x.short,
  };
}

function nearSection(x: Ctx): Section {
  return {
    id: "find", nav: "Find the nearest", h2: `How do I find the nearest Apple Store with the ${x.name}?`,
    body: (
      <>
        <p><b>Use the finder at the top of this page: it ranks all {x.total} US Apple Stores by distance from your location or your ZIP, in your browser, and shows which of the ten nearest list the {x.name} at this moment.</b></p>
        <Steps steps={[
          { title: "Use my location, or type a ZIP", hint: "Ranked in your browser; your location never leaves your device." },
          { title: "Read the badge", hint: `"${x.short} in stock" names what the store lists right now; "none right now" means sold out at this moment.` },
          { title: "Alert me on two or three stores", hint: `Those stores are then checked every ${SPEED.fastSec} seconds.` },
        ]} />
        <Keys items={[
          { text: <><b className="text-ink">Distance</b> decides what you can do with stock: a pickup order is collected in person</> },
          { text: <>The nearest store with none today is still the one to watch, not the one three hours away with plenty</>, step: true },
        ]} />
      </>
    ),
  };
}

/** The sell-out figure once there is one; before that the "fewer than 10 timed" sentence is said once, in its own section. */
const brief = (x: Ctx) => (x.rt.sellout ? x.lasts : "");

/** Why every store says "currently unavailable": the question behind most searches for a sold-out product. */
function unavailableSection(x: Ctx): Section {
  return {
    id: "unavailable", nav: "“Unavailable”", h2: `Why does apple.com say the ${x.name} is unavailable at every store?`,
    body: (
      <>
        <p><b>Because Apple shows pickup only while a store has {aAn(x.name)} {x.name} set aside to sell, and most of the time no store near you does.</b> &quot;Currently unavailable&quot; is answered store by store, for one {x.items.length > 1 ? x.noun : "model"} at one moment: a delivery shows up only at the store that received it (<a href={APPLE_PICKUP} target="_blank" rel="noopener">Apple: Delivery and Pickup</a>).</p>
        <Keys items={[
          { text: <>{x.live}</> },
          ...(brief(x) ? [{ text: <>{brief(x)}</> }] : []),
          { text: <>&quot;Unavailable&quot; says nothing about tomorrow: {x.history.charAt(0).toLowerCase()}{x.history.slice(1)}</> },
          { text: <>The way past it is to be told the moment one store lists it: <Link href={x.alert}>an alert on the stores you can reach</Link></>, step: true },
        ]} />
      </>
    ),
  };
}

/** What to do in the minute a listing lasts: reserve it on apple.com before the next buyer does. */
function momentSection(x: Ctx, h2 = `What should I do the moment a store lists the ${x.name}?`): Section {
  const studio = x.q.key === "mac-studio";
  return {
    id: "moment", nav: "When it is listed", h2,
    body: (
      <>
        <p><b>Reserve it on apple.com straight away: the {x.name} is held for you only once the pickup order goes through, and until then the next buyer can take it.</b> {brief(x)}</p>
        <Steps steps={[
          { title: "Open the store's link", hint: x.items.length > 1 ? `The push names the store and the ${x.noun}; the link opens Apple's buy page on that ${x.noun}.` : "The push names the store; the link opens Apple's buy page." },
          { title: "Pick pickup at that store", hint: "Take the earliest time slot it offers; Apple holds the unit for that slot." },
          { title: "Pay at once", hint: "Signed in to your Apple Account with a saved card or Apple Pay, checkout is a few taps." },
        ]} />
        <Keys items={[
          ...(studio ? [{ text: <>Keep the memory and storage as Apple Stores stock them: change either and the Mac Studio is <b className="text-ink">built to order</b>, with no pickup today</>, no: true }] : []),
          { text: <>Gone before you reach checkout? That is the normal case for a short listing, not a fault: the next restock sends the next push</> },
          { text: <>Collect it in your slot with the order confirmation and a photo ID (<a href={APPLE_PICKUP} target="_blank" rel="noopener">Apple: Delivery and Pickup</a>)</> },
        ]} />
      </>
    ),
  };
}

/** "When will it be back?": no one knows the next one; what the record shows instead. */
function forecastSection(x: Ctx, checker: boolean): Section {
  return {
    id: "forecast", nav: checker ? "Can it predict?" : "When it comes back",
    h2: checker ? `Can a stock checker tell when a store will restock the ${x.name}?` : `When will the ${x.name} be back in stock?`,
    body: (
      <>
        <p><b>No one outside Apple knows the next {x.name} restock: Apple publishes no schedule for its stores, and a checker can only report one the moment it happens.</b> What the record can tell is how often it has happened so far: {x.history.charAt(0).toLowerCase()}{x.history.slice(1)}</p>
        <Keys items={[
          { text: <>{x.hasPattern ? x.pattern : `A usual hour is named only from ${PATTERN_MIN} restocks on ${PATTERN_MIN_DAYS} different days; until then this page says so rather than guess`}</>, no: !x.hasPattern },
          { text: <>A store that restocked often may simply sell out often: count is not a promise</> },
          { text: <>{x.page("restock-times") ? <Link href={x.page("restock-times")!}>Every restock by hour, day and store</Link> : "Every restock is kept"}; an alert covers the hours nobody is watching</>, step: true },
        ]} />
      </>
    ),
  };
}

/** The nearest store versus the one that restocks most (near-me). */
function nearestSection(x: Ctx): Section {
  const top = x.rt.topStores[0] ? storeByNumber(x.rt.topStores[0].storeNumber) : undefined;
  return {
    id: "nearest", nav: "Nearest or busiest?", h2: `Is the nearest Apple Store the best one to watch for the ${x.name}?`,
    body: (
      <>
        <p><b>Usually yes: a pickup order is collected in person, so the stores you can reach in your slot are the only ones whose stock you can use.</b> Watching two or three of them beats one far away that restocks more.</p>
        <Keys items={[
          { text: <>{top ? <>The store with the most confirmed restocks so far is {appleName(top)} ({cityLine(top)}); that says it sells out and refills often, not that it is easier</> : <>No store has enough confirmed restocks yet to rank; each store page shows its own history as it builds</>}</> },
          { text: <>A slot is held only for the time Apple shows at checkout: a store an hour away needs that hour free</> },
          { text: <>Tick every store you would really drive to; each one is one alert</>, step: true },
        ]} />
      </>
    ),
  };
}

/** What an AI assistant reading this page can and cannot answer about "near me". */
function aiNearSection(x: Ctx): Section {
  return {
    id: "assistant", nav: "Asking an AI", h2: `Does "${x.short} near me" work when an AI assistant reads this page?`,
    body: (
      <>
        <p><b>Partly: an assistant that reads this page sees which Apple Stores list the {x.name} right now, by state and store, with the time of the check, but not where you are.</b> Give it your city or ZIP, or open the finder above, which ranks the stores from your location inside your browser.</p>
        <Keys items={[
          { text: <>The list on this page is rebuilt on every load: an answer quoting it is as old as the moment the assistant read it ({x.asOf} for this copy)</> },
          { text: <>Each store links to its own page with the same live status and its restock history</> },
          { text: <>An assistant cannot hold a unit or alert you later; an alert on your stores can</>, step: true },
        ]} />
      </>
    ),
  };
}

/** Which store to go to (where-to-buy): reachable, listing it now, and the record so far. */
function whichStoreSection(x: Ctx): Section {
  const listing = x.snap.now.slice(0, 5).map((s) => appleName(s.store));
  return {
    id: "which-store", nav: "Which store", h2: `Which Apple Store should I go to for the ${x.name}?`,
    body: (
      <>
        <p><b>The nearest one that lists it for pickup right now; when none does, the two or three you can reach, watched with an alert.</b> {x.snap.unknown ? x.live : x.count > 0 ? `Right now (${x.asOf}) that includes ${listWords(listing, 5)}${x.count > 5 ? ` and ${x.count - 5} more` : ""}.` : x.live}</p>
        <Keys items={[
          { text: <>Never travel on a listing alone: reserve on apple.com first, then go; a unit is held only once the order is placed</> },
          { text: <>The price is the same at every Apple Store {x.c.inName}: <b className="text-ink">{x.priced}</b></> },
          { text: <>{x.page("near-me") ? <Link href={x.page("near-me")!}>Rank every store from where you are</Link> : "Rank the stores from where you are on the product page"}</>, step: true },
        ]} />
      </>
    ),
  };
}

/** Delivery from apple.com instead of pickup (where-to-buy). */
function deliverySection(x: Ctx): Section {
  return {
    id: "delivery", nav: "Delivery instead", h2: `Can I order the ${x.name} on apple.com for delivery instead?`,
    body: (
      <>
        <p><b>Yes: apple.com also ships the {x.name}, and the date it promises is on <a href={x.buy} target="_blank" rel="noopener">Apple&apos;s buy page</a>; this site does not track it.</b> Pickup is the way to have it the same day, delivery the way to stop watching.</p>
        <Keys items={[
          { text: <>When stores are out, the delivery date usually moves out too; it is Apple&apos;s own estimate, shown before you pay</> },
          { text: <>Choosing delivery and watching pickup is not a conflict: if a store lists it first, an alert says so</> },
          ...(x.q.key === "mac-studio" ? [{ text: <>Any memory or storage beyond the two stocked configurations exists only as a delivery order: it is built after you buy it</> }] : []),
        ]} />
      </>
    ),
  };
}

/** What a listing's length means for checks every few minutes (sell-out times). */
function slowCheckerSection(x: Ctx): Section {
  const sell = x.rt.sellout;
  return {
    id: "slow-checkers", nav: "Slow checkers", h2: `What does this mean for a tracker that checks every few minutes?`,
    body: (
      <>
        <p><b>{sell ? `A tracker that looks every few minutes misses most ${x.name} restocks: half of the timed ones were gone within ${n(sell.medianSec)} seconds.` : `It can miss a restock entirely: a listing shorter than a tracker's interval is never seen, and only the timed listings here say how short ${x.name} ones are.`}</b> A check interval is only as useful as it is short next to the listing it is trying to catch.</p>
        <Keys items={[
          { text: <>{RHYTHM}</> },
          { text: <>The measured intervals, not the plan, are in the <Link href="/service-report">service report</Link></> },
          { text: <>Refreshing apple.com by hand is a check every time you remember to look</>, no: true },
        ]} />
      </>
    ),
  };
}

/** Which versions to set alerts for (which restocks most). */
function whichAlertSection(x: Ctx): Section {
  const studio = x.q.key === "mac-studio";
  return {
    id: "which-alerts", nav: "What to watch", h2: `Which ${x.name} ${x.nouns} should I set alerts for?`,
    body: (
      <>
        <p><b>The ones you would really buy, at the stores you can reach: {studio ? "M5 Max and M5 Ultra are separate alerts, so watch both only if either would do." : "each style and finish is its own alert, so a second finish you would accept doubles your chances."}</b> A {x.noun} that restocks more is not one you are likelier to get; it is one that sells out more.</p>
        <Keys items={[
          { text: <>One alert is one store and one {x.noun}: {PLANS.plus.limit} alerts on Plus cover, for example, {studio ? `both chips at ${Math.floor(PLANS.plus.limit / 2)} stores` : `two finishes at ${Math.floor(PLANS.plus.limit / 2)} stores`}</> },
          { text: <>{PRICE_SENTENCE}</> },
          { text: <Link href={x.alert}>Set the alerts</Link>, step: true },
        ]} />
      </>
    ),
  };
}

/** Before a restock: what to have ready (how to grab). */
function prepSection(x: Ctx): Section {
  return {
    id: "before", nav: "Before the window", h2: `What should I set up before ${aAn(x.name)} ${x.name} restock?`,
    body: (
      <>
        <p><b>Everything that would cost you a minute at checkout: be signed in, have a payment method saved, know the exact {x.items.length > 1 ? x.noun : "model"} and the stores you will pick up from, and have alerts on.</b></p>
        <Steps steps={[
          { title: "Sign in and save a card", hint: "On apple.com, in the browser you will open the alert in, with Apple Pay or a saved card." },
          { title: x.items.length > 1 ? `Decide the ${x.noun}` : "Decide the stores", hint: x.items.length > 1 ? `${x.items.length} ${x.nouns}: each is its own listing, so pick the ones you would accept now.` : "Two or three stores you can reach within the slot Apple offers." },
          { title: "Turn alerts on", hint: "On an iPhone, add PickupChecker to the Home Screen and allow notifications; with no device, alerts come by email." },
        ]} />
        <p><Link href="/install">How to install the app on iPhone, Android or a computer</Link></p>
      </>
    ),
  };
}

/** Where it goes wrong (how to grab). */
function pitfallsSection(x: Ctx): Section {
  const studio = x.q.key === "mac-studio";
  return {
    id: "pitfalls", nav: "Where it goes wrong", h2: `Where does grabbing ${aAn(x.name)} ${x.name} restock usually go wrong?`,
    body: (
      <>
        <p><b>Almost always in the seconds between the alert and the payment: a sign-in, a missing card, the wrong {x.items.length > 1 ? x.noun : "store"}, or a store too far for the slot.</b></p>
        <Keys items={[
          ...(studio ? [{ text: <>Changing the memory or storage turns it into a built-to-order Mac with no pickup today</>, no: true }] : []),
          { text: <>Opening the alert on a device where you are not signed in to apple.com</>, no: true },
          { text: <>Choosing a store you cannot reach in the slot: the order is held, not shipped</>, no: true },
          { text: <>Waiting to decide: the listing ends when the units are bought, not on a timer</>, no: true },
          { text: <>None of these happen twice once the setup above is done</>, step: true },
        ]} />
      </>
    ),
  };
}

/** Anything faster than an alert? (how to grab) */
function fasterSection(x: Ctx): Section {
  return {
    id: "faster", nav: "Anything faster?", h2: `Is there a faster way to get the ${x.name} than an alert?`,
    body: (
      <>
        <p><b>Not at an Apple Store: Apple takes no holds before a store lists it, announces no restock, and keeps no waiting list for pickup.</b> Being told first and reserving in a few taps is the whole race.</p>
        <Keys items={[
          { text: <>Delivery from apple.com is the alternative that needs no speed, at the date Apple quotes</> },
          { text: <>{RHYTHM}</> },
          { text: <>The push is sent about {SPEED.alertSec} seconds after a restock is confirmed; arrival on the phone depends on Apple&apos;s or Google&apos;s push service</> },
        ]} />
      </>
    ),
  };
}

/** Does Apple's own app alert you? (alert app) */
function appleAppSection(x: Ctx): Section {
  return {
    id: "apple-app", nav: "Apple's own app", h2: `Does Apple's own app alert you when the ${x.name} restocks?`,
    body: (
      <>
        <p><b>No, as far as we can find (December 2026): the Apple Store app and apple.com show which stores have the {x.name} for pickup when you look, but neither offers a &quot;notify me&quot; for a store.</b> {brief(x)}</p>
        <Keys items={[
          { text: <>Apple publishes no restock schedule for its stores (<a href={APPLE_PICKUP} target="_blank" rel="noopener">Apple: Delivery and Pickup</a>)</> },
          { text: <>Checking the Apple Store app every few minutes</>, no: true },
          { text: <>A push the moment your store lists it</>, step: true },
        ]} />
      </>
    ),
  };
}

/** How the app works and installs (alert app). */
function appSection(x: Ctx): Section {
  return {
    id: "app", nav: "How the app works", h2: `How does the PickupChecker app work for the ${x.name}?`,
    body: (
      <>
        <p><b>It is a web app you add to your Home Screen, with no App Store download: you pick the {x.items.length > 1 ? x.nouns : "model"} and the Apple Stores, and it sends a push when one of them lists the {x.name} for pickup.</b> {RHYTHM}</p>
        <Table caption="Installing PickupChecker for alerts, by device" head={["Device", "How", "Alerts arrive as"]} min="24rem">
          <tr className="border-b border-line"><th scope="row" className={rowTh}>iPhone, iPad</th><td className="py-2 pe-3 align-top">Safari → Share → Add to Home Screen, then open it and allow notifications</td><td className="py-2 pe-3 align-top">Notifications of the Home Screen app</td></tr>
          <tr className="border-b border-line"><th scope="row" className={rowTh}>Android</th><td className="py-2 pe-3 align-top">Chrome → Install app (or Add to Home screen), allow notifications</td><td className="py-2 pe-3 align-top">Phone notifications</td></tr>
          <tr className="border-b border-line"><th scope="row" className={rowTh}>Computer</th><td className="py-2 pe-3 align-top">Allow notifications in the browser</td><td className="py-2 pe-3 align-top">Browser notifications, and an email too</td></tr>
          <tr className="border-b border-line"><th scope="row" className={rowTh}>No device set up</th><td className="py-2 pe-3 align-top">Nothing to install</td><td className="py-2 pe-3 align-top">Email</td></tr>
        </Table>
        <p><Link href="/install">The install guide, step by step</Link></p>
      </>
    ),
  };
}

/** How fast the push arrives, and what it costs (alert app). */
function speedCostSection(x: Ctx): Section {
  return {
    id: "speed", nav: "Speed and cost", h2: `How fast is the ${x.name} alert, and is it free?`,
    body: (
      <>
        <p><b>The push is sent about {SPEED.alertSec} seconds after a restock is confirmed, from checks every {SPEED.fastSec} seconds of the stores you pick; looking at live stock is free and alerts are part of the paid plans.</b> {PRICE_SENTENCE}</p>
        <StatGrid cols={3} className="my-4">
          <Stat value={SPEED.fastSec} unit="s" label="between checks of a store you set an alert on" tone="accent" />
          <Stat value={`~${SPEED.alertSec}`} unit="s" label="from a confirmed restock to the push being sent" />
          <Stat value={`$${PLANS.plus.priceUsd}`} label={`a month for ${PLANS.plus.limit} alerts (store × ${x.noun})`} size="sm" />
        </StatGrid>
        <Measured>Arrival on the phone depends on Apple&apos;s or Google&apos;s push service and is not measured; the parts that are measured are in the <Link href="/service-report">service report</Link>.</Measured>
      </>
    ),
  };
}

/** Do you need an alert app at all? (alert app) */
function needSection(x: Ctx): Section {
  return {
    id: "need", nav: "Do you need one?", h2: `Do you actually need an alert app for the ${x.name}?`,
    body: (
      <>
        <p><b>Only while no store near you lists it: {x.snap.unknown ? "the live list says whether that is now" : x.count > 0 ? `right now ${x.count} of ${x.stores} do, so you may not need one today` : `right now none of ${x.stores} does`}.</b> {brief(x)}</p>
        <Keys items={[
          { text: <>{x.live}</> },
          { text: <>Bought it? An alert can be switched off or the plan cancelled at any time in the dashboard</> },
          { text: <Link href={x.productHref}>Every store, live, free</Link>, step: true },
        ]} />
      </>
    ),
  };
}

// ---------------------------------------------------------------- per question: lead, tiles, sections, FAQ

interface HowToSpec { name: string; steps: { name: string; text: string }[] }
interface Plan { lead: ReactNode; sections: Section[]; faq: Faq[]; figures: [string, string]; dataset?: { name: string; description: string; variables: string[] }; howTo?: true | HowToSpec }

function plan(x: Ctx): Plan {
  const { q, name } = x;
  const link = (kind: GearQuestionKind, label: string) => { const p = x.page(kind); return p ? `[${label}](${p})` : label; };
  const studio = q.key === "mac-studio";
  const faqAlert: Faq = { q: `Can I get an alert when the ${name} is back in stock?`, a: `Yes. ${PRICE_SENTENCE} One alert is one store and one ${x.noun}; ${link("stock-alerts", `how ${name} alerts work`)} has the details.` };
  const faqReserve: Faq = { q: `Can PickupChecker reserve the ${name} for me?`, a: `No: PickupChecker tells you the moment a store lists it for pickup, and you reserve it yourself on apple.com, where Apple holds it for you at that store ([Apple: Delivery and Pickup](${APPLE_PICKUP})). PickupChecker is independent and not affiliated with Apple.` };
  const faqHow: Faq = { q: `How current is "right now" on this page?`, a: `The numbers were read at ${x.asOf}. ${RHYTHM} ${CONFIRM}` };
  const faqSince: Faq = { q: `Since when has the ${name} been tracked?`, a: `Since ${longDate(x.since)} ${x.c.inName} (${studio ? "the same day in every country" : "the US from December 6, 2026, every other country from December 7"}). Every figure on this page that needs history says how many restocks it rests on, and no usual hour is named below ${PATTERN_MIN} restocks on ${PATTERN_MIN_DAYS} different days.` };
  const slug = gearOf(q.key).slug;
  const faqCountries: Faq = { q: `In which countries is the ${name} tracked?`, a: q.key === "homeview"
    ? `Wherever Apple sells it: the US, Canada, the UK, Australia and Singapore. Each has its own live page: [the US](/stock/apple-homeview), [Canada](/ca/stock/apple-homeview), [the UK](/uk/stock/apple-homeview), [Australia](/au/stock/apple-homeview), [Singapore](/sg/stock/apple-homeview).`
    : `In all ${gearCountries(q.key).length} countries PickupChecker tracks; each country's page is under its prefix, for example [the US](/stock/${slug}), [the UK](/uk/stock/${slug}), [Canada](/ca/stock/${slug}), [Germany](/de/stock/${slug}) and [Japan](/jp/stock/${slug}).` };
  const priceOf = (storage: string) => formatPrice(x.c, x.items.find((i) => i.storage === storage)?.price ?? 0);
  const faqVersions: Faq = { q: q.key === "homeview" ? "Which Apple HomeView versions are tracked?" : studio ? "Which Mac Studio configurations are tracked?" : "Which Apple TV 4K is tracked?", a: q.key === "homeview"
    ? `All six that Apple sells ${x.c.inName}: the tabletop display in Silver, Space Gray, Starlight and Rose Pink, and the wall-mounted one in Silver and Space Gray, ${x.money} each ([apple.com](${x.buy}), read ${x.read}).`
    : studio
      ? `The two that Apple Stores ${x.c.inName} keep in stock, both in silver: ${MAC_STUDIO_CONFIGS[0].key} with an ${MAC_STUDIO_CONFIGS[0].specs} (${priceOf("M5 Max")}), and ${MAC_STUDIO_CONFIGS[1].key} with a ${MAC_STUDIO_CONFIGS[1].specs} (${priceOf("M5 Ultra")}) ([apple.com](${x.buy}), read ${x.read}). ${MAC_STUDIO_BTO}.`
      : `The current one: the 4th generation with 128GB of storage, ${x.money} ${x.c.inName} ([apple.com](${x.buy}), read ${x.read}). Earlier generations are not tracked.` };
  const versions = versionsSection(x);
  const checks = checksSection(x);
  const countries = countriesSection(x);
  const withCountries = (list: Section[]) => (countries ? [...list, countries] : list);

  switch (q.kind) {
    case "restock-times":
      return {
        lead: <><b className="text-ink">{x.history}</b> {x.rt.n > 0 ? x.pattern : `Right now: ${x.live.charAt(0).toLowerCase()}${x.live.slice(1)}`.replace(" right now (", " (")}</>,
        sections: [...timesSections(x), ...(x.items.length > 1 ? [rankSection(x, `Which ${name} ${x.noun} is restocked most?`)] : []), selloutSection(x), unavailableSection(x), checks, momentSection(x), alertSection(x, false)],
        faq: [
          { q: `Is there a fixed ${name} restock schedule?`, a: `No published one: Apple does not announce store restocks. ${x.history} ${x.n > 0 ? x.pattern : ""} What this page shows is what was observed, store by store, never a promise of the next one.`.replace(/\s+/g, " ").trim() },
          faqSince,
          { q: `How is ${aAn(name)} ${name} restock detected?`, a: `${RHYTHM} ${CONFIRM} A version that goes from unavailable to available at a store is one restock of that version at that store.` },
          faqAlert,
          faqCountries,
        ],
        figures: ["apple-store-entrance", "apple-store-pickup-counter"],
        dataset: { name: `${name} restock times at Apple Stores ${x.c.inName}`, description: `Every confirmed ${name} restock at ${x.stores} since ${longDate(x.since)}: by store local hour, by day, by store and by version, from PickupChecker's checks of apple.com in-store pickup every ${SPEED.checkSec} seconds.`, variables: ["store local hour", "local date", "Apple Store", `${name} ${x.items.length > 1 ? x.noun : "version"}`, "confirmed restocks"] },
      };
    case "back-in-stock":
      return {
        lead: <><b className="text-ink">{x.snap.unknown ? x.live : x.count > 0 ? `Yes: ${x.live.charAt(0).toLowerCase()}${x.live.slice(1)}` : `Not at this moment: ${x.live.charAt(0).toLowerCase()}${x.live.slice(1)}`}</b> {x.history}</>,
        sections: withCountries([nowSection(x, `Which Apple Stores have the ${name} back in stock right now?`), latestSection(x), versions, forecastSection(x, false), selloutSection(x), unavailableSection(x), alertSection(x, false), checks]),
        faq: [
          { q: `Is the ${name} back in stock at Apple Stores?`, a: `${x.live} ${x.history} The list on this page is rebuilt on every load.` },
          faqVersions,
          faqHow,
          faqAlert,
          faqReserve,
        ],
        figures: ["apple-store-entrance-busy", "phone-notification"],
        dataset: { name: `${name} back-in-stock status at US Apple Stores, live`, description: `Which of ${x.stores} list the ${name} for in-store pickup at the latest check, per version, and the latest confirmed restocks since ${longDate(x.since)}.`, variables: ["Apple Store", `${name} version`, "listed for pickup now", "last confirmed restock, store local time"] },
      };
    case "stock-checker":
      return {
        lead: <><b className="text-ink">{x.live}</b> The table below is the checker: every {x.us ? "state" : "region"} with an Apple Store, read from apple.com every {SPEED.checkSec} seconds.</>,
        sections: withCountries([nowSection(x, `Which Apple Stores have the ${name} in stock right now?`), versions, appleSection(x), checks, latestSection(x), forecastSection(x, true), unavailableSection(x), alertSection(x, false)]),
        faq: [
          { q: `Is there a stock checker for the ${name}?`, a: `Yes, this page: it shows which of ${x.stores} list the ${name} for pickup right now and is rebuilt on every load. ${RHYTHM}` },
          faqVersions,
          faqHow,
          faqCountries,
          faqAlert,
        ],
        figures: ["apple-store-glass-canopy", "electronics-store-tables"],
        dataset: { name: `${name} pickup stock by US state, live`, description: `For every US state with an Apple Store: the stores listing the ${name} for in-store pickup at the latest check and the versions in stock, plus each other country that sells it, from PickupChecker's checks of apple.com every ${SPEED.checkSec} seconds.`, variables: ["US state", `Apple Stores listing the ${name} for pickup`, `${name} versions in stock`, "country", "Apple's price"] },
      };
    case "stock-alerts":
      return {
        lead: <><b className="text-ink">Pick the {x.noun} and the Apple Stores you can reach: those stores are then checked every {SPEED.fastSec} seconds, and a push is sent about {SPEED.alertSec} seconds after a restock is confirmed.</b> {x.live}</>,
        sections: [alertSection(x, true), checks, nowSection(x, `Is the ${name} in stock anywhere right now?`), momentSection(x, `What should I do the moment ${aAn(name)} ${name} alert arrives?`), versions, selloutSection(x), slowCheckerSection(x)],
        faq: [
          { q: `How fast is ${aAn(name)} ${name} alert?`, a: `A store with a paid alert is checked every ${SPEED.fastSec} seconds, and the push is sent about ${SPEED.alertSec} seconds after the restock is confirmed by a second check. Arrival on the phone depends on Apple's or Google's push service and is not measured; the measured parts are in the [service report](/service-report).` },
          { q: `What does ${aAn(name)} ${name} alert cost?`, a: `${PRICE_SENTENCE} Plus covers ${PLANS.plus.limit} alerts, Pro ${PLANS.pro.limit} ($${PLANS.pro.priceUsd}/month) and Max ${PLANS.max.limit} ($${PLANS.max.priceUsd}/month); one alert is one store and one ${x.noun}. Looking at live stock on this site is free.` },
          { q: "Do I need to install an app?", a: "On an iPhone, add PickupChecker to the Home Screen from Safari and turn notifications on there; on Android and on a computer the browser's own notifications work. With no device set up, the alert is sent by email instead. [The install guide](/install) shows each step." },
          { q: `Will I get more than one push for the same ${name} restock?`, a: `One when the store lists it again, then ${REMIND_NOTE}. A version that sells out and comes back more than two minutes later is a new restock and a new alert.` },
          faqReserve,
        ],
        figures: ["phone-notification", "apple-store-pickup-counter"],
        howTo: true,
      };
    case "near-me":
      return {
        lead: <><b className="text-ink">{x.live}</b> The finder below ranks all {x.total} US Apple Stores by distance from you or your ZIP and shows which of the nearest have it.</>,
        sections: withCountries([nowSection(x, `Which Apple Stores have the ${name} right now?`), nearSection(x), nearestSection(x), versions, aiNearSection(x), alertSection(x, false)]),
        faq: [
          { q: "Can I search by ZIP without sharing my location?", a: "Yes: type a 5-digit ZIP and the stores are ranked from its Census center; the browser only fetches a small file of ZIP centers chosen by the first three digits, and nothing about you is sent or stored. If you do use your location, it stays on your device." },
          { q: `Why does my nearest store show no ${name}?`, a: `${x.live} A store shows it only while Apple lists it for pickup there; ${x.lasts.charAt(0).toLowerCase()}${x.lasts.slice(1)} An alert on that store replaces the refreshing.` },
          faqHow,
          faqCountries,
          faqReserve,
        ],
        figures: ["navigation-app-street", "apple-store-entrance-busy"],
      };
    case "where-to-buy":
      return {
        lead: <><b className="text-ink">{x.snap.unknown ? x.live : x.count > 0 ? `Today, for pickup: ${x.live.charAt(0).toLowerCase()}${x.live.slice(1)}` : `For pickup today, nowhere at this moment: ${x.live.charAt(0).toLowerCase()}${x.live.slice(1)}`}</b> Apple&apos;s price is {x.priced} {x.c.inName}{x.q.key === "homeview" ? " for each of the six versions" : ""}.</>,
        sections: withCountries([channelsSection(x), nowSection(x, `Which Apple Stores have the ${name} for pickup today?`), whichStoreSection(x), versions, deliverySection(x), appleSection(x), alertSection(x, false)]),
        faq: [
          { q: `Where can I buy the ${name} today?`, a: `${x.live} Pickup is reserved on apple.com and collected at the store; delivery from apple.com and other retailers are not tracked here.` },
          { q: `How much is the ${name}?`, a: `${x.priced} ${x.c.inName}${x.q.key === "homeview" ? " for every version, tabletop or wall-mounted" : studio ? ` for the two configurations Apple Stores stock (${MAC_STUDIO_CONFIGS.map((m) => `${m.key}: ${m.short}`).join("; ")})` : " for the 128GB model"}, on [apple.com](${x.buy}) (read ${x.read}); US prices are before sales tax. The country table on this page has Apple's price everywhere it is sold.` },
          faqCountries,
          faqAlert,
          faqReserve,
        ],
        figures: ["apple-store-pickup-counter", "courier-delivery"],
      };
    case "sell-out-times":
      return {
        lead: <><b className="text-ink">{x.lasts}</b> {x.live}</>,
        sections: [selloutSection(x), ...(x.items.length > 1 ? [rankSection(x, `Which ${name} ${x.noun} sells out, and which stays listed?`)] : []), latestSection(x), slowCheckerSection(x), unavailableSection(x), versions, checks, momentSection(x), alertSection(x, false)],
        faq: [
          { q: `Does the ${name} sell out quickly?`, a: `${x.lasts} ${x.live}` },
          { q: "How is a sell-out timed?", a: `From the check that first saw a version listed at a store to the check that first saw it gone. ${RHYTHM} Every time is therefore an upper bound, and a listing shorter than one interval can be missed.` },
          { q: `Why does every Apple Store say the ${name} is unavailable?`, a: `Because a store shows pickup only while it has one set aside to sell, and a listing ends when the units are bought. "Currently unavailable" is answered for one ${x.items.length > 1 ? x.noun : "model"} at one store at one moment, and says nothing about the next hour.` },
          faqSince,
          faqAlert,
        ],
        figures: ["click-and-collect-queue", "apple-store-entrance"],
        dataset: { name: `${name} sell-out times at US Apple Stores`, description: `How long each confirmed ${name} restock stayed listed for in-store pickup at ${x.stores} since ${longDate(x.since)}, timed between checks ${SPEED.checkSec} seconds apart, with the sample size.`, variables: ["seconds from listing to sell-out", "timed restocks", `${name} version`, "stores listing it now"] },
      };
    case "restocks-most": {
      const of = (style: string) => new Set(x.snap.now.filter((s) => s.items.some((i) => i.storage === style)).map((s) => s.store.storeNumber)).size;
      return {
        lead: <><b className="text-ink">{x.history}</b> {studio ? "The table sets the two stocked configurations, M5 Max and M5 Ultra, side by side: confirmed restocks, and how many stores list each one right now." : "The table ranks all six versions by confirmed restocks and shows how many stores list each one right now."}</>,
        sections: [rankSection(x, studio ? `Which ${name} restocks most: M5 Max or M5 Ultra?` : `Which ${name} version restocks most?`), versions, selloutSection(x), latestSection(x), whichAlertSection(x), alertSection(x, false)],
        faq: [
          studio
            ? { q: "Is the Mac Studio with M5 Max or with M5 Ultra easier to find?", a: x.snap.unknown ? x.live : `Right now (${x.asOf}) ${of("M5 Max")} of ${x.stores} ${of("M5 Max") === 1 ? "lists" : "list"} the M5 Max and ${of("M5 Ultra")} ${of("M5 Ultra") === 1 ? "lists" : "list"} the M5 Ultra. That is this moment's count, not a forecast.` }
            : { q: "Is the tabletop or the wall-mounted Apple HomeView easier to find?", a: x.snap.unknown ? x.live : `Right now (${x.asOf}) ${of("Tabletop")} of ${x.stores} list a tabletop version and ${of("Wall-mounted")} list a wall-mounted one. That is this moment's count, not a forecast.` },
          studio
            ? { q: "Does a configuration with more restocks mean better odds?", a: "Not by itself: a configuration restocks often when it keeps selling out. The better sign for a buyer is the number of stores listing it now, and for a sold-out one, an alert at every store you can reach." }
            : { q: "Does a version with more restocks mean better odds?", a: "Not by itself: a version restocks often when it keeps selling out. The better sign for a buyer is the number of stores listing it now, and for a sold-out version, an alert at the stores you can reach." },
          ...(studio ? [faqVersions] : []),
          faqSince,
          faqAlert,
        ],
        figures: ["boxes-stacked", "apple-store-entrance-busy"],
        dataset: studio
          ? { name: `Mac Studio M5 Max and M5 Ultra: restocks and availability at ${x.us ? "US Apple Stores" : `Apple Stores ${x.c.inName}`}`, description: `For each of the two Mac Studio configurations Apple Stores stock: confirmed restocks at ${x.stores} since ${longDate(x.since)} and the stores listing it for pickup at the latest check.`, variables: ["Mac Studio configuration", "confirmed restocks", "stores listing it now", "last seen in stock"] }
          : { name: `Apple HomeView versions: restocks and availability at ${x.us ? "US Apple Stores" : `Apple Stores ${x.c.inName}`}`, description: `For each of the six Apple HomeView versions: confirmed restocks at ${x.stores} since ${longDate(x.since)} and the stores listing it for pickup at the latest check.`, variables: ["Apple HomeView version", "confirmed restocks", "stores listing it now", "last seen in stock"] },
      };
    }
    case "how-to-grab":
      return {
        lead: <><b className="text-ink">Have everything ready before the restock, be told the moment one of your stores lists it, and reserve it on apple.com in the same minute: a listing ends when the units are bought, not on a timer.</b> {x.live}</>,
        sections: [{ ...selloutSection(x), nav: "How much time", h2: `How much time do you have once ${aAn(name)} ${name} is listed?` }, prepSection(x), momentSection(x, `What do I do when the ${name} alert comes?`), pitfallsSection(x), fasterSection(x), nowSection(x, `Which Apple Stores list the ${name} right now?`), alertSection(x, false)],
        faq: [
          { q: `How fast does ${aAn(name)} ${name} restock sell out?`, a: `${x.lasts} A time here runs from the check that first saw it listed to the check that first saw it gone.` },
          { q: `Can I reserve the ${name} before a store restocks?`, a: `No: Apple takes a pickup order only once a store lists it, and keeps no waiting list for pickup. Delivery from [apple.com](${x.buy}) is the alternative, at the date Apple quotes.` },
          ...(studio ? [{ q: "Can I change the memory or storage and still pick it up today?", a: `No. ${MAC_STUDIO_BTO}: only the two stocked configurations (M5 Max and M5 Ultra) can be picked up the same day.` }] : [faqVersions]),
          faqAlert,
          faqReserve,
        ],
        figures: ["phone-card-payment", "apple-store-pickup-counter"],
        howTo: {
          name: `How to grab ${aAn(name)} ${name} restock at an Apple Store`,
          steps: [
            { name: "Prepare checkout", text: `Sign in to apple.com in the browser you will use, with Apple Pay or a saved card, and decide the ${x.items.length > 1 ? x.noun : "stores"} you want.` },
            { name: "Turn alerts on", text: `Set alerts on the ${name} at the Apple Stores you can reach; those stores are checked every ${SPEED.fastSec} seconds.` },
            { name: "Reserve straight away", text: "When the push arrives, open the link, pick pickup at that store, take the earliest slot and pay." },
            { name: "Collect it", text: "Go to the store in your slot with the order confirmation and a photo ID." },
          ],
        },
      };
    case "alert-app":
      return {
        lead: <><b className="text-ink">Yes: PickupChecker is {aAn(name)} {name} restock alert app you add to your Home Screen, with no App Store download; it checks the Apple Stores you pick every {SPEED.fastSec} seconds and sends a push about {SPEED.alertSec} seconds after a restock is confirmed.</b> {x.live}</>,
        sections: [appleAppSection(x), appSection(x), speedCostSection(x), nowSection(x, `Is the ${name} in stock anywhere right now?`), checks, needSection(x), alertSection(x, false)],
        faq: [
          { q: `Does Apple have its own ${name} restock alert?`, a: `Not for pickup as far as we can find (December 2026): the Apple Store app and apple.com show live pickup availability when you check, and Apple publishes no restock schedule ([Apple: Delivery and Pickup](${APPLE_PICKUP})).` },
          { q: "Do I need to download anything?", a: "No: on an iPhone, add PickupChecker to the Home Screen from Safari and turn notifications on there; on Android and on a computer the browser's own notifications work. With no device set up, alerts come by email. [The install guide](/install) shows each step." },
          { q: `Is the ${name} alert app free?`, a: `Looking at live stock is free. ${PRICE_SENTENCE} One alert is one store and one ${x.noun}.` },
          faqHow,
          faqReserve,
        ],
        figures: ["phone-notification", "phone-sofa-shopping"],
        howTo: true,
      };
  }
}

// ---------------------------------------------------------------- the page

export async function GearQuestionPage({ product, kind, country = US }: { product: GearKey; kind: GearQuestionKind; country?: Country }) {
  const q = gearQuestionOf(product, kind)!;
  const c = country;
  const w = words(q, c);
  const parts = catalogFor(product, c.cc).map((i) => i.partNumber);
  const wantWorld = c.cc === "us" && kind !== "stock-alerts" && kind !== "sell-out-times" && kind !== "restocks-most" && kind !== "how-to-grab" && kind !== "alert-app";
  const [rows, rt, feed, facts, world] = await Promise.all([
    modelStock(product, c.cc),
    productRestockTimes(product, c.cc, gearSince(c.cc, product)),
    restockFeed({ parts, country: c.cc, limit: FEED_LIMIT, kind: "restock" }),
    getFacts(c.cc),
    wantWorld || kind === "restock-times" ? gearWorld(product) : Promise.resolve([] as GearCountryNow[]),
  ]);
  const snap = gearSnapshotFrom(product, c.cc, rows);
  const asOf = tokenValue("asOf", facts) ?? "";
  const x = build(q, c, snap, rt, feed, wantWorld ? world : [], asOf);
  const p = plan(x);
  const g = gearOf(product);
  const others = gearQuestionsOf(product).filter((o) => o.slug !== q.slug && gearQuestionExists(o, c.cc));
  const elsewhere = kind === "restock-times" ? world.filter((r) => r.country.cc !== c.cc) : [];
  // The same question narrowed down (lib/content/gearTimesPlaces.ts): each region and two-plus-store city has its own
  // restock-times page, and so has each style and finish of a product with more than one version.
  const timesPlaces = kind === "restock-times" ? gearTimesPlaces(gearTimesModel(product), c.cc) : { regions: [], cities: [] };
  const timesVersions = kind === "restock-times" || kind === "restocks-most"
    ? gearTimesVersions(product, c.cc).map((s) => ({ href: gearTimesPath(s, c.cc), label: (treeOf(c.cc).productBySlug(s.productSlug)?.name ?? s.productSlug).replace(`${g.name} `, "") }))
    : [];
  const sources: Source[] = [
    { label: `Apple: ${g.name} buy page (${product === "mac-studio" ? x.nouns : "versions"} and prices, read ${x.read})`, url: x.buy },
    { label: "Apple: Delivery and Pickup (how in-store pickup works)", url: APPLE_PICKUP },
    { label: "Wikipedia: Inventory (what \"in stock\" means for a retailer)", url: WIKI_INVENTORY },
  ];
  const description = DESCRIPTIONS[kind](w.name, w.stores, product);
  const url = `${SITE}${x.path}`;
  const ld: Record<string, unknown>[] = [
    { "@context": "https://schema.org", "@type": "WebPage", "@id": url, url, name: w.title, description, isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": `${SITE}/#organization` }, dateModified: facts.at },
    ...(p.dataset ? [{
      "@context": "https://schema.org", "@type": "Dataset", "@id": `${url}#dataset`, name: p.dataset.name, description: p.dataset.description, url,
      creator: { "@id": `${SITE}/#organization` }, isAccessibleForFree: true, temporalCoverage: `${x.since}/..`, spatialCoverage: `Apple Stores ${c.inName}`,
      variableMeasured: p.dataset.variables,
      measurementTechnique: `apple.com in-store pickup availability read every ${SPEED.checkSec} seconds (every ${SPEED.fastSec} for stores with alerts); two agreeing checks required; first sightings excluded`,
      ...(rt.unknown || x.n === 0 ? {} : { size: `${n(x.n)} confirmed restocks` }),
    }] : []),
    ...(p.howTo && p.howTo !== true ? [{
      "@context": "https://schema.org", "@type": "HowTo", name: p.howTo.name,
      step: p.howTo.steps.map((st, i) => ({ "@type": "HowToStep", position: i + 1, name: st.name, text: st.text })),
    }] : []),
    ...(p.howTo === true ? [{
      "@context": "https://schema.org", "@type": "HowTo", name: `How to get an alert when the ${g.name} is back in stock at an Apple Store`,
      step: [
        { "@type": "HowToStep", position: 1, name: "Choose what to watch", text: `Open the alert setup and tick the ${g.name} ${x.items.length > 1 ? x.nouns : "model"} you want.` },
        { "@type": "HowToStep", position: 2, name: "Choose the stores", text: `Tick the Apple Stores you can reach for a pickup; each store and ${product === "mac-studio" ? x.noun : "version"} is one alert.` },
        { "@type": "HowToStep", position: 3, name: "Turn notifications on", text: "Sign in with your email, choose a plan, and turn notifications on; on an iPhone, add PickupChecker to the Home Screen first." },
      ],
    }] : []),
    ...(!snap.unknown && x.count > 0 && x.count <= 100 ? [itemListJsonLd(`Apple Stores ${c.inName} with the ${g.name} in stock for pickup right now (${asOf})`, snap.now.map((s) => s.store))] : []),
  ];
  const readAt = new Date(facts.at).getTime();
  const restocks24 = feed.filter((r) => readAt - new Date(r.at).getTime() < 86_400_000).length;

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8">
      <JsonLd data={ld} />
      <Breadcrumbs items={[...(w.us ? [] : [{ href: prefixOf(c.cc), label: c.short ?? c.name }]), { href: x.productHref, label: g.name }, { label: q.label }]} />
      <h1 className="display mt-2 text-3xl sm:text-5xl">{w.h1}</h1>
      <p className="mt-4 text-lg text-ink-2">{p.lead}</p>
      <p className="mt-2 text-sm text-ink-3">Updated {asOf} · tracked since {longDate(x.since)} · {RHYTHM.charAt(0).toLowerCase()}{RHYTHM.slice(1)}</p>
      <StatGrid cols={3} className="mt-6">
        <Stat value={snap.unknown ? "–" : x.count} label={`of ${w.stores.replace(/^the /, "")} list it for pickup (${asOf})`} tone={x.count > 0 ? "accent" : "plain"} live={!snap.unknown} />
        <Stat value={rt.unknown ? "–" : n(x.n)} label={`confirmed restocks since ${longDate(x.since)}${restocks24 > 0 && restocks24 < 12 ? `, ${restocks24} in the last 24 hours` : ""}`} />
        <Stat value={x.money} label={`Apple's price ${c.inName}${product === "homeview" ? ", every version" : product === "mac-studio" ? ": M5 Max to M5 Ultra" : ""}`} size="sm" />
      </StatGrid>
      {kind === "near-me" && <div className="mt-6"><NearMeFinder data={finderData(x)} /></div>}
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href={x.alert} className="btn btn-primary">Alert me when a store restocks</Link>
        <Link href={x.productHref} className="btn btn-ghost">Every store, live</Link>
      </div>
      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2 text-sm">
        {p.sections.map((s) => <a key={s.id} href={`#${s.id}`} className="chip px-3 py-1.5 text-xs">{s.nav}</a>)}
      </nav>

      <div className="pane prose-site mt-8 p-6 sm:p-8">
        {p.sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2>{s.h2}</h2>
            {s.body}
            {i === 0 && <Figure id={p.figures[0]} />}
            {i === 2 && <Figure id={p.figures[1]} />}
          </section>
        ))}
        {timesPlaces.regions.length + timesPlaces.cities.length > 0 && (
          <section id="by-place" className="scroll-mt-24">
            <h2>When is the {g.name} restocked in each {w.us ? "state" : "region"} and city?</h2>
            <p><b>Each {w.us ? "state" : "region"} and each city with two or more Apple Stores has its own page: the same tables, counted over its own stores alone.</b></p>
            <ChipLinks items={[...timesPlaces.regions.map((p) => ({ href: p.path, label: p.region })), ...timesPlaces.cities.map((p) => ({ href: p.path, label: p.city! }))]} />
          </section>
        )}
        {timesVersions.length > 0 && (
          <section id="by-version" className="scroll-mt-24">
            <h2>When is each {g.name} {x.noun} restocked?</h2>
            <p><b>{product === "mac-studio" ? "Each of the two chips" : "Each style and each finish"} has its own restock-times page {c.inName}, counted over that {x.noun} alone.</b></p>
            <ChipLinks items={timesVersions} />
          </section>
        )}
        {elsewhere.length > 0 && (
          <section id="elsewhere" className="scroll-mt-24">
            <h2>When is the {g.name} restocked in other countries?</h2>
            <p><b>Each country that sells the {g.name} has this same page for its own Apple Stores, in that country&apos;s local time.</b></p>
            <ChipLinks items={elsewhere.map((r) => ({ href: gearQuestionPath(q, r.country.cc), label: r.country.name }))} />
          </section>
        )}
        <section id="more" className="scroll-mt-24">
          <h2>What else is there about the {g.name}?</h2>
          <ChipLinks items={[
            ...others.map((o) => ({ href: gearQuestionPath(o, c.cc), label: o.label })),
            // Abroad only the restock-times page has a country version; the alert and where-to-buy pages cover every country.
            ...(w.us ? [] : gearQuestionsOf(product).filter((o) => o.kind === "stock-alerts" || o.kind === "where-to-buy").map((o) => ({ href: gearQuestionPath(o), label: o.label }))),
            { href: x.productHref, label: `${g.name} live stock` },
            ...GEAR.filter((o) => o.key !== product && catalogFor(o.key, c.cc).length > 0).map((o) => ({ href: `${prefixOf(c.cc)}/stock/${o.slug}`, label: `${o.name} live stock` })),
            { href: `${prefixOf(c.cc)}/stores`, label: "Apple Stores by place" },
          ]} />
          <p className="text-sm text-ink-3">You are welcome to quote these numbers with a link to this page; PickupChecker is independent and not affiliated with Apple, and reads the same pickup availability anyone can see on apple.com, just far more often.</p>
        </section>
      </div>
      <div className="mt-10"><RichFaq items={p.faq} facts={facts} title="Questions" /></div>
      <section className="mt-8 text-sm" aria-labelledby="src-h">
        <h2 id="src-h" className="text-lg font-semibold">Sources</h2>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-ink-2">
          <li>PickupChecker live tracker: every {g.name} {x.noun} at {w.stores}, checked every {SPEED.checkSec} seconds (every {SPEED.fastSec} for stores with alerts) since {longDate(x.since)}; numbers on this page as of {asOf}.</li>
          {sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">{s.label}</a></li>)}
        </ol>
      </section>
    </div>
  );
}
