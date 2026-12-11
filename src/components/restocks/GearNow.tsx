/**
 * "{Apple TV 4K} {in this place} right now": the conclusion block of a page of the other tracked products (Apple
 * HomeView, Apple TV 4K). The iPhone Duo's block (DuoNow.tsx) opens the Duo's model pages; this one opens every page
 * of these products — the model, each style, each configuration — at every level (country, state, city, store), so
 * that an answer engine that lands on "Apple HomeView Tabletop Silver in Ohio" finds, in the page's first lines, the
 * answer for exactly that: in stock or not and as of when, how many restocks since tracking began and on how many
 * days, the usual hours (only from 5 restocks on 3 days), how long a listing lasts (only from 10 timed listings),
 * the last restocks with their lifetimes, and how all of it is measured.
 *
 * Same order and formats as DuoNow; the sentences that name the product come from `modules.gearNow` (the product is a
 * parameter), everything else from `modules.duoNow`. Numbers: lib/content/gearPlaceNow.ts.
 */
import type { ReactNode } from "react";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { PART_INDEX, itemFor, storeByNumber, storePath, storeTimeZone, type Store } from "@/lib/apple/catalog";
import { COUNTRIES, type CountryCode } from "@/lib/apple/countries";
import type { GearNow as GearNowData } from "@/lib/content/gearPlaceNow";
import { serviceStats, type ServiceStats } from "@/lib/content/serviceStats";
import { PATTERN_MIN, PATTERN_MIN_DAYS } from "@/lib/content/siteFacts";
import { t, pageLocale } from "@/lib/i18n/server";
import type { Dict } from "@/lib/i18n/dict";
import { appleStoreLabel, configLabel } from "@/lib/i18n/places";
import type { Lang } from "@/lib/i18n/locales";
import { Stat, StatGrid } from "@/components/ui/Viz";
import { MEASURED_HREF, MEDIAN_MIN, N, about, dateIn, evidenceLine, howCountedText, lifetime, pctIn, stampIn, textOf, ymdIn, type Fact } from "./DuoNow";

export interface GearNowProps {
  d: GearNowData;
  /** The product as the page names it, in the page's language: "Apple TV 4K", "Apple HomeView Tabletop Silver". */
  product: string;
  /** The place phrase with its preposition: "in Ohio", "in the UK", "at Apple Easton Town Center". */
  label: string;
  /** The bare name: "Ohio", "Apple Easton Town Center". */
  name: string;
  /** One store (a store page): sentences count versions, not stores. */
  one?: boolean;
  stores: Store[];
  country?: CountryCode;
  /** Where a store's name links to: the product's own page at that store (default: the store's page). */
  storeHref?: (s: Store) => string;
  /** The product's restock-times page for the place, when it has one. */
  restockTimesHref?: string | null;
  alertHref?: string;
  /** The page already shows the verdict under its H1 (GearVerdict): the block opens with the evidence line. */
  verdictAbove?: boolean;
  /** Key facts the page adds after the block's own (the price where the page is). */
  extra?: ReactNode[];
  /** false where the page emits its own WebPage and Dataset (the restock-times pages): the block then adds none. */
  ld?: boolean;
}

type Core = Pick<GearNowProps, "d" | "product" | "label" | "name" | "one" | "stores" | "country" | "storeHref">;

/** A version as a sentence names it: its style and finish; the product itself where the page covers one version. */
function versionLabel(partNumber: string, o: { product: string; single: boolean; country: CountryCode; lang: Lang }): string {
  if (o.single) return o.product;
  const i = itemFor(partNumber, o.country) ?? PART_INDEX.get(partNumber);
  return i ? configLabel(i, o.lang) : partNumber;
}

/* ---------------------------------------------------------------- pure parts (exported for tests) */

/**
 * Pure: the Key facts, in the order an answer engine should quote them — restocks confirmed since tracking began (n,
 * since, on how many days) → the share in the busiest two local hours (only with a pattern; otherwise why there is no
 * usual hour yet) → the median listing time with its sample (only from MEDIAN_MIN timed listings) → the most restocked
 * version (only where the page covers more than one) → restocks today → the page's own additions. Each sentence names
 * the place and the product and carries its own window, so any one of them can be quoted alone.
 */
export function gearKeyFacts(d: GearNowData, o: { product: string; label: string; one: boolean; lang: Lang; D: Dict; country: CountryCode; extra?: ReactNode[] }): Fact[] {
  const { product, label, one, lang } = o;
  const w = o.D.modules.gearNow;
  const dw = o.D.modules.duoNow;
  const F = o.D.views.restockTimes.fmt;
  const since = dateIn(d.since, lang);
  const out: ReactNode[] = [];
  if (d.unknown) out.push(dw.unknown);
  else if (d.n === 0) out.push(w.neverYet({ name: product, label, since }));
  else {
    out.push(w.fN({ n: d.n, days: d.days, label, stores: d.storesTotal, one, since, name: product }));
    if (d.pattern && d.peakHour != null) {
      out.push(w.fShare({ pct: pctIn(d.window.share, lang), n: d.n, label, since, range: F.range(d.window.from, d.window.to), zone: dw.zone(d.zones.length === 1 ? d.zones[0] : null), busiest: F.range(d.peakHour, d.peakHour + 1), busiestN: d.peakCount, name: product }));
    } else {
      out.push(w.fTooFew({ n: d.n, days: Math.max(1, d.days), label, min: PATTERN_MIN, minDays: PATTERN_MIN_DAYS, name: product }));
    }
    if (d.medianSec != null && d.medianN >= MEDIAN_MIN) out.push(w.fMedian({ median: about(d.medianSec, lang, dw), n: d.medianN, label, since, name: product }));
    if (d.topPart && d.topPart.restocks > 0) out.push(w.fTop({ config: versionLabel(d.topPart.partNumber, { product, single: false, country: o.country, lang }), k: d.topPart.restocks, n: d.n, pct: pctIn(d.topPart.share, lang), label, since, name: product }));
    out.push(w.fToday({ n: d.today, label, date: dateIn(ymdIn(d.at, COUNTRIES[o.country].timeZone), lang), name: product }));
  }
  for (const x of o.extra ?? []) out.push(x);
  return out.map((node) => ({ node, text: textOf(node) }));
}

/** The verdict sentence's pieces (shared by the block and by GearVerdict, which pages put straight under their H1). */
function verdictOf({ d, product, label, name, one = false, stores, country = "us", storeHref }: Core, lang: Lang, D: Dict) {
  const w = D.modules.gearNow;
  const dw = D.modules.duoNow;
  const c = COUNTRIES[country];
  const single = d.configsTotal <= 1;
  const byNumber = new Map(stores.map((s) => [s.storeNumber, s]));
  const storeOf = (n: string) => byNumber.get(n) ?? storeByNumber(n);
  const href = storeHref ?? storePath;
  const storeLink = (n: string): ReactNode => { const s = storeOf(n); return s ? <Link href={href(s)} className="font-medium text-ink underline-offset-2 hover:underline">{appleStoreLabel(s, lang)}</Link> : n; };
  const cfg = (p: string) => versionLabel(p, { product, single, country, lang });
  // One zone: stamps in it; a country across zones: its reference zone (the store's own zone for store-level times).
  const tz = d.zones.length === 1 ? d.zones[0] : c.timeZone;
  // The latest store check, never the page's own time: a page generated a second ago can rest on an older answer.
  const nowStamp = stampIn(d.checkedAt ?? d.at, tz, lang);

  let verdict: ReactNode;
  if (d.inStock.length === 0) verdict = one ? w.notNowOne({ stamp: nowStamp, store: name, name: product, total: d.configsTotal }) : w.notNow({ stamp: nowStamp, n: d.storesTotal, label, name: product });
  else if (one) {
    const list = d.inStock[0].parts.slice(0, 8).map((p, i) => <span key={p}>{i ? ", " : ""}{cfg(p)}</span>);
    verdict = w.inStockOne({ stamp: nowStamp, k: d.inStock[0].configs, total: d.configsTotal, store: name, name: product, list });
  } else {
    const shown = d.inStock.slice(0, 5);
    const list = <>{shown.map((x, i) => <span key={x.storeNumber}>{i ? ", " : ""}{w.storeItem(storeLink(x.storeNumber), x.configs, d.configsTotal)}</span>)}{d.inStock.length > shown.length ? ` +${d.inStock.length - shown.length}` : ""}</>;
    verdict = w.inStock({ stamp: nowStamp, k: d.inStock.length, n: d.storesTotal, label, name: product, list });
  }
  const last = d.last;
  const lastStore = last ? storeOf(last.storeNumber) : undefined;
  // With no restock on record the Key facts open with "no confirmed restock since …", so the verdict does not repeat it.
  const lastLine = last
    ? dw.lastIn({ config: cfg(last.partNumber), store: one ? null : storeLink(last.storeNumber), when: stampIn(last.at, lastStore ? storeTimeZone(lastStore) : tz, lang), lasted: lifetime(last, dw) })
    : null;
  const sentence = <>{verdict}{lastLine ? <> {lastLine}</> : null}</>;
  return { c, single, storeOf, storeLink, cfg, tz, nowStamp, verdict, sentence };
}

/* ---------------------------------------------------------------- components */

/** The verdict alone, for the line straight under a page's H1; the page then renders GearNow with `verdictAbove`. */
export function GearVerdict(props: Core & { className?: string }) {
  return <p className={props.className ?? "mt-3 max-w-3xl text-lg leading-relaxed text-ink-2"} data-verdict>{verdictOf(props, pageLocale().lang, t()).sentence}</p>;
}

/** The block, with the measured check intervals it quotes read here (cached an hour; null-safe). */
export async function GearNow(props: GearNowProps) {
  const stats = await serviceStats();
  return <GearNowView {...props} stats={stats} />;
}

export function GearNowView({ d, product, label, name, one = false, stores, country = "us", storeHref, restockTimesHref, alertHref, verdictAbove = false, extra, ld: withLd = true, stats }: GearNowProps & { stats: ServiceStats | null }) {
  const lang = pageLocale().lang;
  const D = t();
  const w = D.modules.gearNow;
  const dw = D.modules.duoNow;
  const F = D.views.restockTimes.fmt;
  const { single, storeOf, storeLink, cfg, tz, nowStamp, verdict, sentence } = verdictOf({ d, product, label, name, one, stores, country, storeHref }, lang, D);
  const evidence = evidenceLine(d, { one, name, w: dw, stampNode: d.checkedAt ? <time dateTime={d.checkedAt}>{nowStamp}</time> : null });
  const facts = gearKeyFacts(d, { product, label, one, lang, D, country, extra });
  const howCounted = howCountedText(stats, country, dw, lang);

  /* Tiles: the same numbers at a glance (none while the pattern read failed or before the first restock) */
  const since = dateIn(d.since, lang);
  const range = F.range(d.window.from, d.window.to);
  const busiest = d.peakHour != null ? F.range(d.peakHour, d.peakHour + 1) : null;
  const tiles: ReactNode[] = [];
  if (!d.unknown && d.n > 0) {
    if (d.pattern && busiest) {
      tiles.push(<Stat key="share" value={pctIn(d.window.share, lang)} label={dw.tShare(range)} tone="accent" />);
      tiles.push(<Stat key="busy" value={<span className="text-2xl sm:text-3xl">{busiest}</span>} label={dw.tBusiest(d.peakCount)} size="sm" />);
    }
    if (d.medianSec != null && d.medianN >= MEDIAN_MIN) tiles.push(<Stat key="half" value={d.medianSec < 100 ? N(Math.round(d.medianSec), lang) : N(Math.round(d.medianSec / 60), lang)} unit={d.medianSec < 100 ? "s" : "min"} label={dw.tHalf} tone="warn" />);
    tiles.push(<Stat key="n" value={N(d.n, lang)} label={dw.tSince(since)} />);
    if (tiles.length < 4) tiles.push(<Stat key="today" value={N(d.today, lang)} label={dw.tToday} tone="muted" />);
  }

  const linkCls = "font-medium text-ink underline-offset-2 hover:underline";
  const title = w.eyebrow(product, label);
  // The page's freshness for crawlers and answer engines: dateModified = the latest store check, with the dataset the
  // block summarises (its description is the Key facts, its technique the method).
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    dateModified: d.checkedAt ?? d.at,
    mainEntity: {
      "@type": "Dataset",
      name: title,
      description: facts.length > 0 ? facts.map((f) => f.text).join(" ") : textOf(verdict),
      measurementTechnique: dw.technique,
      temporalCoverage: `${d.since}/${d.at.slice(0, 10)}`,
      creator: { "@type": "Organization", name: "PickupChecker", url: "https://pickupchecker.com" },
      isAccessibleForFree: true,
      variableMeasured: ["in-store pickup availability", "confirmed restocks", "seconds listed before sell-out"],
    },
  };
  return (
    <>
      {withLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
      <section className="pane p-5 sm:p-6" aria-label={title} data-block="gear-now">
        <p className="eyebrow">{title}</p>
        {!verdictAbove && <p className="mt-2 max-w-3xl text-lg leading-relaxed text-ink-2">{sentence}</p>}
        <p className="mt-2 max-w-3xl text-sm text-ink-3">{evidence}</p>
        {facts.length > 0 && (
          <div className="pane-2 mt-4 max-w-3xl p-4">
            <h2 id="key-facts" className="text-xs font-semibold uppercase tracking-wide text-ink-3">{w.factsTitle(product, label)}</h2>
            <ul className="mt-2 space-y-1.5 text-sm leading-snug text-ink-2">
              {facts.map((f) => (
                <li key={f.text} className="flex gap-2"><span aria-hidden className="mt-[0.5em] size-1.5 shrink-0 rounded-full bg-accent" /><span className="min-w-0">{f.node}</span></li>
              ))}
            </ul>
            {restockTimesHref && <p className="mt-2 text-sm"><Link href={restockTimesHref} className={linkCls}>{dw.hourByHour}</Link></p>}
          </div>
        )}
        {tiles.length > 0 && <StatGrid cols={tiles.length === 4 ? 4 : 3} className="mt-4">{tiles}</StatGrid>}
        <p className="mt-3 max-w-3xl text-xs leading-relaxed text-ink-3" data-method>
          {howCounted} <Link href={MEASURED_HREF} className="font-medium underline underline-offset-2 hover:text-ink">{dw.howLink}</Link>
        </p>
        {d.lastThree.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold">{w.lastThree(d.lastThree.length, product, label)}</h3>
            <ol className="mt-2 grid gap-2 sm:grid-cols-3">
              {d.lastThree.map((r) => {
                const s = storeOf(r.storeNumber);
                const life = lifetime(r, dw);
                // One version on the page: the store says it all; one store: the version does.
                const what = single ? (one || !s ? product : storeLink(r.storeNumber)) : <>{cfg(r.partNumber)}{!one && s ? <> · {storeLink(r.storeNumber)}</> : null}</>;
                return (
                  <li key={`${r.storeNumber}-${r.partNumber}-${r.at}`} className="rounded-[var(--radius-2)] border border-line bg-[var(--fill-1)] p-3 text-sm">
                    <div className="font-semibold tabular-nums text-ink"><time dateTime={r.at}>{stampIn(r.at, s ? storeTimeZone(s) : tz, lang)}</time></div>
                    <div className="mt-0.5 text-ink-2">{what}</div>
                    {life && <div className="mt-0.5 text-xs text-ink-3">{life}</div>}
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        {alertHref && (
          <p className="mt-3 text-sm text-ink-2"><Link href={alertHref} className={linkCls}>{dw.alertMe(label)} →</Link></p>
        )}
      </section>
    </>
  );
}
