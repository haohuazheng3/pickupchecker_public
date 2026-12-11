/**
 * "{Apple TV 4K} {in this place} right now": the numbers of the conclusion block a page of the other tracked products
 * opens with (components/restocks/GearNow.tsx). The iPhone Duo's block (duoNow.ts) exists on its model pages only;
 * this one is computed for exactly what the page is about — the model, one style or one configuration — at every
 * level (country, state, city, store), so that each product × place page carries its own answer in its first lines.
 *
 * Pure. Built from what the page already loaded: the store lines (live stock and when each store last answered), the
 * product's restock times in the place since its tracking began (gearRestockTimes.ts) and the sell-out rows. The
 * result has the shape of the Duo's (`DuoNow`), so the two blocks share their formats and their method line.
 */
import { storeTimeZone, type Store } from "../apple/catalog";
import type { StoreLine } from "../seo/productData";
import type { Sellouts } from "../stock/sellouts";
import { FRESH_SEC, type DuoNow, type DuoRestockLine } from "./duoNow";
import { busiestWindow, hourShare, type RestockTimes } from "./restockTimes";

export type GearNow = DuoNow;

/** A median listing time is stated from this many timed listings (restockTimes.selloutFrom has the same floor). */
export const MEDIAN_MIN_LISTINGS = 10;

export interface GearNowInput {
  stores: Store[];
  /** One line per store of the place, for the page's product (productData.storeLines). */
  lines: StoreLine[];
  /** The part numbers the page is about (one for a configuration page). */
  parts: string[];
  /** Restock times of those parts in the place (gearRestockTimes). */
  times: RestockTimes;
  /** The page's sell-out rows (already scoped to the parts and the stores). */
  sell: Sellouts;
  now?: Date;
}

export function gearNowFrom(i: GearNowInput): GearNow {
  const now = i.now ?? new Date();
  const numbers = new Set(i.stores.map((s) => s.storeNumber));
  const own = new Set(i.parts);
  let checkedAt: string | null = null;
  let fresh = 0;
  const inStock: GearNow["inStock"] = [];
  for (const l of i.lines) {
    if (!numbers.has(l.store.storeNumber)) continue;
    const t = l.lastCheckedAt ? Date.parse(l.lastCheckedAt) : NaN;
    if (Number.isFinite(t)) {
      if (now.getTime() - t <= FRESH_SEC * 1000) fresh++;
      const iso = new Date(t).toISOString();
      if (!checkedAt || iso > checkedAt) checkedAt = iso;
    }
    const parts = l.available.map((c) => c.partNumber).filter((p) => own.has(p));
    if (parts.length > 0) inStock.push({ storeNumber: l.store.storeNumber, configs: parts.length, parts });
  }
  inStock.sort((a, b) => b.configs - a.configs || a.storeNumber.localeCompare(b.storeNumber));

  // The sell-out rows (30 days, newest first) carry each restock's lifetime; the latest restock on record comes from
  // the restock-times read, which reaches back to the first tracked day.
  const lines: DuoRestockLine[] = i.sell.recent
    .filter((r) => numbers.has(r.storeNumber) && own.has(r.partNumber))
    .map((r) => ({ at: new Date(r.at).toISOString(), storeNumber: r.storeNumber, partNumber: r.partNumber, lowSec: r.lowSec, highSec: r.highSec, exact: r.exact, listedSec: r.listedSec }))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const lastThree = lines.slice(0, 3);
  const t = i.times;
  let last: DuoRestockLine | null = lastThree[0] ?? null;
  if (t.latest && (!last || t.latest.at > last.at)) last = { at: t.latest.at, storeNumber: t.latest.storeNumber, partNumber: t.latest.partNumber, lowSec: null, highSec: null, exact: false, listedSec: null };

  // A median from the whole record when it has enough timed listings, else from the 30-day rows when they do.
  const sum = i.sell.summary;
  const median = t.sellout
    ? { sec: t.sellout.medianSec, n: t.sellout.n }
    : sum.medianSec != null && sum.n >= MEDIAN_MIN_LISTINGS ? { sec: sum.medianSec, n: sum.n } : null;
  const peakHour = t.peakHour;
  // "The most restocked version" is a statement only where the page covers more than one.
  const top = i.parts.length > 1 ? t.byPart.find((p) => own.has(p.partNumber) && p.restocks > 0) ?? null : null;
  return {
    at: now.toISOString(),
    checkedAt,
    storesTotal: i.stores.length,
    inStock,
    configsTotal: i.parts.length,
    others: { pro: 0, max: 0 },
    last,
    lastThree,
    n: t.n,
    since: t.since,
    days: t.days,
    pattern: peakHour != null,
    peakHour,
    peakCount: peakHour != null ? t.byHour[peakHour] ?? 0 : 0,
    window: busiestWindow(t.byHour),
    share911: hourShare(t.byHour, 9, 11),
    medianSec: median?.sec ?? null,
    medianN: median?.n ?? 0,
    topPart: top ? { partNumber: top.partNumber, restocks: top.restocks, share: t.n > 0 ? top.restocks / t.n : 0 } : null,
    fresh,
    stale: i.stores.length - fresh,
    today: t.today?.restocks ?? 0,
    alerts: null,
    zones: [...new Set(i.stores.map((s) => storeTimeZone(s)))],
    unknown: Boolean(t.unknown),
  };
}
