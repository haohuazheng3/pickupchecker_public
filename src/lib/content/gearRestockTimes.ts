/**
 * Restock times of one of the other tracked products (Apple HomeView, Apple TV 4K) for exactly what a page is about:
 * the whole model, one style or one configuration (`parts`), in a whole country or in one place of it (a state, a
 * city, a store). The iPhone Duo has the same read in restockTimes.ts (`duoRestockTimes`, `duoRestockTimesAt`); this
 * one adds the part filter, so that a page about the Apple HomeView Tabletop Silver in Ohio counts that version in
 * Ohio and nothing else, and leaves out other trackers' launch-week reports (none exist for these products).
 *
 * The same numbers feed the conclusion block of a product page (/stock/{product}/{place}) and the place's
 * restock-times page ({product}-restock-times/{place}); both ask with the same arguments and share the cache entry.
 * Counted from the day the product's stores were first checked (`sinceDay`, gear-questions.ts gearSince). Cached five
 * minutes; JSON-safe.
 */
import { unstable_cache } from "next/cache";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db, hasDatabase, schema } from "../db";
import { partNumbersFor, storeByNumber, type ProductKey, type Store } from "../apple/catalog";
import type { CountryCode } from "../apple/countries";
import { countryScope } from "../stock/queries";
import { recordError, errorMessage } from "../errors";
import { emptyRestockTimes, restockTimesFrom, type RestockScope, type RestockTimes, type SlotRow } from "./restockTimes";

/** Pure: the model's numbers narrowed to the page's parts (the per-version rows list only what the page is about). */
export function gearTimesFrom(cc: CountryCode, model: ProductKey, parts: string[], rows: SlotRow[], pairSecs: number[], now: Date, scope: RestockScope | undefined, sinceDay: string): RestockTimes {
  const own = new Set(parts);
  const out = restockTimesFrom(cc, rows.filter((r) => own.has(r.partNumber)), pairSecs, [], now, scope, sinceDay, model);
  out.byPart = out.byPart.filter((p) => own.has(p.partNumber));
  return out;
}

const cached = unstable_cache(
  // `storeNumbers` null = the whole country; a sorted list = one place of it. `parts` sorted: what the page is about.
  async (cc: CountryCode, storeNumbers: string[] | null, model: ProductKey, sinceDay: string, parts: string[]): Promise<RestockTimes> => {
    const since = new Date(`${sinceDay}T00:00:00Z`);
    const scope = countryScope(cc, storeNumbers, parts);
    const place: RestockScope | undefined = storeNumbers ? { stores: storeNumbers.map((n) => storeByNumber(n)).filter((s): s is Store => Boolean(s)) } : undefined;
    const ev = schema.availabilityEvents;
    const scopeConds = [...(scope.stores ? [inArray(ev.storeNumber, scope.stores)] : []), ...(scope.parts ? [inArray(ev.partNumber, scope.parts)] : [])];
    const where = and(eq(ev.firstSeen, false), gte(ev.at, since), ...scopeConds);
    const slotExpr = sql<string>`date_bin('30 minutes', ${ev.at}, timestamp with time zone '2026-01-01 00:00:00+00')`;
    const d = db();
    const [slots, pairs] = await Promise.all([
      d.select({ storeNumber: ev.storeNumber, partNumber: ev.partNumber, slot: slotExpr, n: sql<number>`count(*)::int`, last: sql<string>`max(${ev.at})` })
        .from(ev)
        .where(and(where, eq(ev.kind, "restock")))
        .groupBy(ev.storeNumber, ev.partNumber, slotExpr),
      (async () => {
        const inner = d
          .select({ kind: ev.kind, secs: sql<number>`extract(epoch from (lead(${ev.at}) over (partition by ${ev.storeNumber}, ${ev.partNumber} order by ${ev.at}) - ${ev.at}))`.as("secs"), nextKind: sql<string>`lead(${ev.kind}) over (partition by ${ev.storeNumber}, ${ev.partNumber} order by ${ev.at})`.as("next_kind") })
          .from(ev)
          .where(where)
          .as("t");
        return d.select({ secs: inner.secs }).from(inner).where(and(eq(inner.kind, "restock"), eq(inner.nextKind, "soldout")));
      })(),
    ]);
    const iso = (v: string | Date) => new Date(v).toISOString();
    return gearTimesFrom(
      cc, model, parts,
      slots.map((r) => ({ storeNumber: r.storeNumber, partNumber: r.partNumber, slot: iso(r.slot), n: Number(r.n), last: iso(r.last) })),
      pairs.map((p) => Number(p.secs)).filter((x) => Number.isFinite(x) && x >= 0),
      new Date(), place, sinceDay,
    );
  },
  ["gear-restock-times-v1"],
  { revalidate: 300 },
);

/**
 * `stores` null: the whole country; otherwise the place's stores. `parts` defaults to every version of the model the
 * country sells. Placeholders flagged `unknown` when the database cannot be read; an empty result (not unknown) when
 * the country does not sell the product.
 */
export async function gearRestockTimes(model: ProductKey, cc: CountryCode, sinceDay: string, stores: Store[] | null = null, parts?: string[]): Promise<RestockTimes> {
  const all = partNumbersFor(model, [], [], cc);
  const own = (parts ?? all).filter((p) => all.includes(p)).sort();
  const scope = stores ? { stores } : undefined;
  const empty = () => { const e = emptyRestockTimes(cc, new Date(), scope, sinceDay); return e; };
  if (!hasDatabase() || own.length === 0 || (stores && stores.length === 0)) return empty();
  try {
    return await cached(cc, stores ? stores.map((s) => s.storeNumber).sort() : null, model, sinceDay, own);
  } catch (e) {
    await recordError("web", `${model} restock times ${cc} ${stores ? `${stores.length} stores` : "country"} ${own.length} parts: ${errorMessage(e)}`).catch(() => undefined);
    return { ...empty(), unknown: true };
  }
}
