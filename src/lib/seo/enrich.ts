/**
 * Pure helpers that turn the static dataset (stores.json, catalog.json) and the per-place statistics
 * into the rich content of the SEO pages: normalised opening hours, "open now" labels in the store's
 * zone, nearest stores across state lines, narrative paragraphs, FAQs, JSON-LD and page titles.
 * Everything here is deterministic and unit-tested (tests/seo-enrich.test.ts); nothing touches the DB.
 */
import { STORES, MODELS, DEFAULT_MODEL, STORAGE_ORDER, catalogFor, modelByKey, stateCodeOf, distanceMiles, storePath, storesOf, type Store, type ModelKey, type ProductKey, type CatalogItem, appleName } from "../apple/catalog";
import { COUNTRIES, prefixOf, type CountryCode } from "../apple/countries";
import { localizePath, type Lang } from "../i18n/locales";
import { dict } from "../i18n/dict";
import { num, plural as pluralIn, unit, secs, hour as hourIn, weekdays, list as listIn, distance as distanceIn, price as priceIn, fitTitleW, type Forms } from "../i18n/format";
import { addressLabel, appleStoreLabel, cityLabel, colorLabel, countryLabel, storageLabel } from "../i18n/places";

/* ------------------------------------------------------------------ language helpers (docs/i18n.md §7) */

/** A number as these sentences print it: English raw ("1234", as always), other languages grouped. */
const N = (lang: Lang, n: number): string => (lang === "en" ? String(n) : num(lang, n));
/** A count with its noun from plural forms ("#" = the number): English exactly as `plural()` prints it. */
export function countIn(lang: Lang, n: number, forms: Forms): string {
  if (lang === "en") return (n === 1 ? forms.one ?? forms.other : forms.other).replace(/#/g, String(n));
  return pluralIn(lang, n, forms);
}
/** Short weekday name for Mon=0 … Sun=6. */
const shortDay = (lang: Lang, i: number): string => (lang === "en" ? DAY_SHORT[i] : weekdays(lang, "short")[(i + 1) % 7]);
/** "Apple The Summit" / "Apple 銀座". */
const storeName = (s: Pick<Store, "name"> & Partial<Pick<Store, "storeNumber">>, lang: Lang): string => (lang === "en" || !s.storeNumber ? appleName(s) : appleStoreLabel({ storeNumber: s.storeNumber, name: s.name }, lang));

/* ------------------------------------------------------------------ opening hours */

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export interface DayHours { day: (typeof DAY_NAMES)[number]; short: (typeof DAY_SHORT)[number]; opens: string | null; closes: string | null }

/** "10:00:00" → "10:00"; null stays null. Tolerates "10:00" and "9:00:00". */
export function fmtClock(t: string | null | undefined): string | null {
  if (!t) return null;
  const m = t.match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : t;
}

/** Hours blocks from apple.com (1–3 blocks, days in any order, `opens: null` = closed) → Mon→Sun, always 7 entries. */
export function normalizeHours(hours: Store["hours"] | undefined): DayHours[] {
  const byDay = new Map<string, { opens: string | null; closes: string | null }>();
  for (const block of hours ?? []) for (const d of block.days ?? []) byDay.set(d, { opens: block.opens && block.closes ? fmtClock(block.opens) : null, closes: block.opens && block.closes ? fmtClock(block.closes) : null });
  return DAY_NAMES.map((day, i) => ({ day, short: DAY_SHORT[i], opens: byDay.get(day)?.opens ?? null, closes: byDay.get(day)?.closes ?? null }));
}

export function hoursText(d: Pick<DayHours, "opens" | "closes">, lang: Lang = "en"): string {
  return d.opens && d.closes ? `${d.opens}–${d.closes}` : dict(lang).content.hours.closed;
}

/** Consecutive days with identical hours collapse: [{ label: "Mon–Sat", hours: "10:00–21:00" }, { label: "Sun", hours: "11:00–18:00" }]. */
export function hoursGroups(week: DayHours[], lang: Lang = "en"): { label: string; hours: string; days: number[] }[] {
  const out: { label: string; hours: string; days: number[] }[] = [];
  week.forEach((d, i) => {
    const h = hoursText(d, lang);
    const last = out[out.length - 1];
    if (last && last.hours === h && last.days[last.days.length - 1] === i - 1) last.days.push(i);
    else out.push({ label: "", hours: h, days: [i] });
  });
  for (const g of out) g.label = g.days.length === 1 ? shortDay(lang, g.days[0]) : `${shortDay(lang, g.days[0])}–${shortDay(lang, g.days[g.days.length - 1])}`;
  return out;
}

/** "Mon–Sat 10:00–21:00 · Sun 11:00–18:00" */
export function compressHours(week: DayHours[], lang: Lang = "en"): string {
  const d = dict(lang).content.hours;
  const groups = hoursGroups(week, lang);
  if (groups.length === 1 && groups[0].days.length === 7) return groups[0].hours === d.closed ? d.closed : d.everyDay(groups[0].hours);
  return groups.map((g) => `${g.label} ${g.hours}`).join(" · ");
}

/** Wall-clock in an IANA zone: Mon=0 … Sun=6, minutes since midnight and the YYYY-MM-DD date key. */
export function zoneClock(now: Date, tz: string): { dayIndex: number; minutes: number; dateKey: string } {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hourCycle: "h23", hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", hourCycle: "h23", hour: "2-digit", minute: "2-digit", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  }
  const get = (t: Intl.DateTimeFormatPart["type"]) => parts.find((p) => p.type === t)?.value ?? "";
  const dayIndex = Math.max(0, (DAY_SHORT as readonly string[]).indexOf(get("weekday")));
  const hour = Number(get("hour")) % 24;
  return { dayIndex, minutes: hour * 60 + Number(get("minute")), dateKey: `${get("year")}-${get("month")}-${get("day")}` };
}

export function dateKeyInZone(now: Date, tz: string): string {
  return zoneClock(now, tz).dateKey;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export type OpenStatus = "open" | "before" | "after" | "closed";

/** Today's hours and an "Open now / Opens at / Closed today" label, in the store's own zone. */
export function todayLabel(week: DayHours[], tz: string, now = new Date(), lang: Lang = "en"): { dayIndex: number; today: DayHours; status: OpenStatus; label: string } {
  const t = dict(lang).content.hours;
  const { dayIndex, minutes } = zoneClock(now, tz);
  const today = week[dayIndex];
  const nextOpen = () => {
    for (let k = 1; k <= 7; k++) {
      const i = (dayIndex + k) % 7;
      const d = week[i];
      if (d.opens) return t.dayAt(k === 1 ? t.tomorrow : shortDay(lang, i), d.opens);
    }
    return null;
  };
  if (!today.opens || !today.closes) {
    const n = nextOpen();
    return { dayIndex, today, status: "closed", label: n ? t.closedTodayOpens(n) : t.closedToday };
  }
  if (minutes < toMinutes(today.opens)) return { dayIndex, today, status: "before", label: t.opensAt(today.opens) };
  if (minutes < toMinutes(today.closes)) return { dayIndex, today, status: "open", label: t.openNow(today.closes) };
  const n = nextOpen();
  return { dayIndex, today, status: "after", label: n ? t.closedNowOpens(n) : t.closedNow };
}

/** schema.org openingHoursSpecification (closed days omitted; schema.org day names, never translated). */
export function openingHoursSpec(week: DayHours[]) {
  return hoursGroups(week)
    .filter((g) => g.hours !== "Closed")
    .map((g) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: g.days.map((i) => DAY_NAMES[i]), opens: week[g.days[0]].opens, closes: week[g.days[0]].closes }));
}

/* ------------------------------------------------------------------ store links & geography */

export function directionsUrl(store: Pick<Store, "lat" | "lng" | "name">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`;
}

/** "(205) 909-2570" → "tel:+12059092570"; anything without 10 digits → null. */
export function telHref(phone: string | undefined): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `tel:+${digits}`;
  return null;
}

/** Country calling codes (Canada shares +1 and the US format). */
const CALLING: Partial<Record<CountryCode, string>> = { uk: "44", au: "61", de: "49", fr: "33", it: "39", es: "34", jp: "81", kr: "82", hk: "852", sg: "65", ae: "971", ch: "41", nl: "31", se: "46", tw: "886", at: "43", be: "32", mx: "52", tr: "90" };

/** A store's phone as a tel: link in international form: "01224 287 900" in the UK → "tel:+441224287900". */
export function telHrefFor(phone: string | undefined, cc: CountryCode = "us"): string | null {
  const code = CALLING[cc];
  if (!code) return telHref(phone);
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 6) return null;
  if (digits.startsWith(code) && digits.length > 9) return `tel:+${digits}`;
  // The trunk 0 goes, except in Italy, where it is part of the number.
  if (cc !== "it" && digits.startsWith("0")) digits = digits.slice(1);
  return `tel:+${code}${digits}`;
}

/** Where the postcode goes before the city ("10719 Berlin"), as those countries write addresses. */
const POSTCODE_FIRST = new Set<CountryCode>(["de", "fr", "it", "es", "ch", "nl", "se", "at", "be", "mx", "tr"]);

/** One line: "1 Main St, Austin, TX 78701" in the US; "235 Regent Street, London W1B 2EL, UK" / "Kurfürstendamm 26, 10719 Berlin, Germany" elsewhere. */
export function fullAddress(store: Store, lang: Lang = "en"): string {
  const cc = store.country ?? "us";
  // Japan, Korea, Taiwan, Hong Kong in their own language: Apple's own address line (large to small, 〒 first in Japan).
  const own = lang === "en" ? undefined : addressLabel(store, lang);
  if (own) return own;
  if (cc === "us") return `${(store.street ?? "").trim()}, ${store.city}, ${stateCodeOf(store)} ${store.postalCode ?? ""}`.replace(/\s+/g, " ").trim();
  const c = COUNTRIES[cc];
  const pc = (store.postalCode ?? "").trim();
  // Other languages: the city and the country in the reader's words ("10719 Berlin, Deutschland", "東京 …, 日本").
  const city = cityLabel(cc, store.city, lang);
  const town = pc ? (POSTCODE_FIRST.has(cc) ? `${pc} ${city}` : `${city} ${pc}`) : city;
  const tail = store.city === c.name || store.city === c.short ? "" : `, ${lang === "en" ? c.short : countryLabel(cc, lang)}`;
  return `${(store.street ?? "").trim()}, ${town}${tail}`.replace(/\s+/g, " ").trim();
}

/**
 * Wizard deep link: one alert is one store × one model × one storage × one color. Another country's pages link
 * to their own home (/uk?…#notify), whose alert setup lists that country's stores.
 */
export function alertHref(o: { model?: ProductKey; storage?: string; color?: string; store?: string; state?: string; city?: string; country?: CountryCode } = {}): string {
  const q = new URLSearchParams();
  q.set("model", o.model ?? DEFAULT_MODEL);
  if (o.storage) q.set("storage", o.storage);
  if (o.color) q.set("color", o.color);
  if (o.store) q.set("store", o.store);
  if (o.state) q.set("state", o.state);
  if (o.city) q.set("city", o.city);
  return `${prefixOf(o.country ?? "us") || "/"}?${q.toString()}#notify`;
}

export type StoreWithDistance = Store & { distance: number };

function withDistance(from: Pick<Store, "lat" | "lng">, list: Store[]): StoreWithDistance[] {
  return list.map((s) => ({ ...s, distance: distanceMiles(from.lat, from.lng, s.lat, s.lng) })).sort((a, b) => a.distance - b.distance);
}

/** The stores a neighbourhood search may return: the same country only (a US page never lists a Canadian store). */
const pool = (cc: CountryCode | undefined): Store[] => (!cc || cc === "us" ? STORES : storesOf(cc));

/** Nearest stores in a different state (never empty: Alaska gets Washington), same country as `from`. */
export function nearestOutsideState(from: Pick<Store, "lat" | "lng" | "state"> & { country?: CountryCode }, limit = 4): StoreWithDistance[] {
  return withDistance(from, pool(from.country).filter((s) => s.state !== from.state)).slice(0, limit);
}

/** Nearest other stores in the same state, optionally outside the same city. */
export function nearestInState(from: Store, limit = 6, opts: { excludeCity?: boolean } = {}): StoreWithDistance[] {
  return withDistance(from, pool(from.country).filter((s) => s.state === from.state && s.storeNumber !== from.storeNumber && (!opts.excludeCity || s.city !== from.city))).slice(0, limit);
}

/** Nearest stores to a point, any state of the country (default the US), excluding a set. */
export function nearestTo(from: Pick<Store, "lat" | "lng">, exclude: Set<string>, limit = 6, cc: CountryCode = "us"): StoreWithDistance[] {
  return withDistance(from, pool(cc).filter((s) => !exclude.has(s.storeNumber))).slice(0, limit);
}

export function centroid(stores: Pick<Store, "lat" | "lng">[]): { lat: number; lng: number } {
  const n = Math.max(1, stores.length);
  return { lat: stores.reduce((a, s) => a + s.lat, 0) / n, lng: stores.reduce((a, s) => a + s.lng, 0) / n };
}

/* ------------------------------------------------------------------ small formatters */

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** The article a product or version name takes: "an Apple HomeView", "an M5 Max" (a letter read by its name), "a Mac Studio", "a Tabletop Silver". */
export function aAn(next: string): "a" | "an" {
  return /^(?:[aeiou]|[fhlmnrsx]\d)/i.test(next.trim()) ? "an" : "a";
}

export function fmtDuration(ms: number, lang: Lang = "en"): string {
  if (lang !== "en") return durationIn(lang, ms);
  const s = Math.round(ms / 1000);
  if (s < 60) return "under a minute";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  const d = Math.floor(h / 24);
  return h % 24 ? `${d} d ${h % 24} h` : `${d} d`;
}

/** fmtDuration in another language: the same rounding, the language's units ("2 Std. 15 Min.", "2時間15分"). */
function durationIn(lang: Lang, ms: number): string {
  const d = dict(lang).content.duration;
  const s = Math.round(ms / 1000);
  if (s < 60) return d.underAMinute;
  const m = Math.floor(s / 60);
  if (m < 60) return unit(lang, m, "m");
  const h = Math.floor(m / 60);
  // secs() writes whole hours and minutes as "2 h 15 min" in the language (its own joiner).
  if (h < 24) return secs(lang, m * 60);
  const days = Math.floor(h / 24);
  return h % 24 ? d.pair(unit(lang, days, "d"), unit(lang, h % 24, "h")) : unit(lang, days, "d");
}

/** US dollars, as the US pages print them ("$1,999"); other countries: `price()` from i18n/format. */
export function fmtPrice(n: number): string {
  return `$${n.toLocaleString("en-US")}`;
}

/** "a, b and c" — beyond `max` items: "a, b, c and 4 more". */
export function listWords(items: string[], max = 6, lang: Lang = "en"): string {
  if (lang !== "en") return listIn(lang, items, max, (n) => dict(lang).content.listMore(num(lang, n)));
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length <= max) return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  return `${items.slice(0, max).join(", ")} and ${items.length - max} more`;
}

export function configName(item: CatalogItem, lang: Lang = "en"): string {
  return `${item.model} ${storageLabel(item.storage, lang)} ${colorLabel(item.color, lang)}`;
}

export function sortConfigs<T extends { storage: string; color: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => STORAGE_ORDER.indexOf(a.storage) - STORAGE_ORDER.indexOf(b.storage) || a.color.localeCompare(b.color));
}

/* ------------------------------------------------------------------ narrative */

/** The cached statistics a narrative needs (shape of PlaceStats in stock/queries.ts, minus the series). */
export interface NarrativeStats { day: number; week: number; month: number; soldouts: number; medianMs: number | null; days: number }

export interface NarrativeInput {
  kind: "state" | "city" | "store" | "model";
  /** "Alabama", "Birmingham", "Apple The Summit", "iPhone Duo" */
  place: string;
  stores: number;
  /** State pages: the city names (for "Birmingham and Huntsville"). */
  cities?: string[];
  /** State/city/model: stores with at least one configuration available, per model. Store: configurations available, per model. */
  stockNow: Record<ModelKey, number>;
  /** Store pages: configurations tracked per model (8 / 16 / 16). */
  configs?: Record<ModelKey, number>;
  stats: NarrativeStats;
}

/** Two sentences of real numbers that read well at zero: stock now, then restocks / sell-outs / how long stock lasts. The "latest restock" clause is rendered separately (it ticks). */
export function narrative(i: NarrativeInput): string {
  const n = i.stats.days;
  const st = i.stats;
  const s: string[] = [];
  const where = i.kind === "store" ? `at ${i.place}` : i.kind === "model" ? `for the ${i.place}` : `in ${i.place}`;
  if (i.kind === "model") {
    const m = modelByKey(MODELS.find((x) => x.name === i.place)?.key ?? DEFAULT_MODEL) ?? MODELS[0];
    const now = i.stockNow[m.key] ?? 0;
    s.push(now === 0 ? `No US Apple Store lists the ${i.place} for pickup right now.` : `${now} of ${i.stores} US Apple Stores ${now === 1 ? "lists" : "list"} the ${i.place} for pickup right now.`);
  } else if (i.kind === "store") {
    const bits = MODELS.map((m) => `${i.stockNow[m.key] ?? 0} of ${i.configs?.[m.key] ?? 0} ${m.name}`);
    s.push(`Right now ${i.place} lists ${bits[0]} configurations, ${listWords(bits.slice(1))} for pickup.`);
  } else if (i.stores === 1) {
    const have = MODELS.filter((m) => (i.stockNow[m.key] ?? 0) > 0).map((m) => `the ${m.name}`);
    const lack = MODELS.filter((m) => (i.stockNow[m.key] ?? 0) === 0).map((m) => `the ${m.name}`);
    s.push(have.length === 0 ? `Right now the one Apple Store in ${i.place} lists none of ${listWords(MODELS.map((m) => `the ${m.name}`)).replace(" and ", " or ")} for pickup.` : `Right now the one Apple Store in ${i.place} lists ${listWords(have)} for pickup${lack.length ? `, but not ${listWords(lack)}` : ""}.`);
  } else {
    const bits = MODELS.map((m, k) => `the ${m.name}${k === 0 ? " is listed for pickup" : ""} at ${i.stockNow[m.key] ?? 0}${k === 0 ? ` of the ${plural(i.stores, "Apple Store")} in ${i.place}` : ""}`);
    s.push(`Right now ${listWords(bits)}.`);
  }
  const lasts = st.medianMs == null ? "too few sell-outs yet to say how long stock lasts" : `restocked configurations stay available about ${fmtDuration(st.medianMs)}`;
  if (st.month === 0) s.push(`No restock logged ${where} in the last ${n} days${st.soldouts ? ` (${plural(st.soldouts, "sell-out")})` : ""}; ${lasts}.`);
  else s.push(`${plural(st.month, "restock")} and ${plural(st.soldouts, "sell-out")} ${where} in the last ${n} days; ${lasts}.`);
  return s.join(" ");
}

/** "3 PM" for an hour-of-day bucket ("15時", "15 Uhr" in other languages). */
export function fmtHour(h: number, lang: Lang = "en"): string {
  if (lang !== "en") return hourIn(lang, h);
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`;
}

/** Peak local hour and weekday from the restock histograms; null below 5 events (too thin to call a pattern). */
/**
 * The usual hour from 5 restocks on 3 different days; the busiest weekday only once they span 14 days (null before).
 * Ten restocks in one burst are one day's event, and a week of data names whatever day it started on.
 */
export function peakOf(stats: { byHour: number[]; byWeekday: number[]; total: number; dates?: number; spanDays?: number }, lang: Lang = "en"): { hour: string; day: string | null; total: number } | null {
  if (stats.total < 5 || (stats.dates ?? Infinity) < 3) return null;
  const days = lang === "en" ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] : weekdays(lang);
  const h = stats.byHour.indexOf(Math.max(...stats.byHour));
  const d = stats.byWeekday.indexOf(Math.max(...stats.byWeekday));
  return { hour: fmtHour(Math.max(0, h), lang), day: (stats.spanDays ?? Infinity) >= 14 ? days[Math.max(0, d)] : null, total: stats.total };
}

/* ------------------------------------------------------------------ explainer & FAQ */

export interface FaqItem { q: string; a: string }

/** English; `alertRule(lang)` for a page's language (the dictionary's content.alertRule). */
export const ALERT_RULE = "One alert = one store, one model, one storage size, one color; a push (or email) goes out within seconds of apple.com flipping to available.";
export function alertRule(lang: Lang = "en"): string {
  return lang === "en" ? ALERT_RULE : dict(lang).content.alertRule;
}

/** "In-store pickup at Apple {place}": three short, place-interpolated paragraphs. */
export function explainer(kind: "state" | "city" | "store" | "model", place: string, lang: Lang = "en"): string[] {
  return dict(lang).content.explainer(kind, place);
}

export interface FaqContext {
  kind: "state" | "city" | "store" | "model";
  place: string;
  stores: Store[];
  stockNow: Record<ModelKey, number>;
  /** Stores with Duo stock now (state/city), for the "which stores" answer. */
  duoStores?: Store[];
  stats: NarrativeStats;
  /** Peak hour label and weekday from RestockStats, when there are ≥5 events. */
  peak?: { hour: string; day: string | null; total: number } | null;
  nearest?: StoreWithDistance[];
  hours?: string;
  todayText?: string;
  /** Model pages: price range and option lists. */
  prices?: { low: number; high: number; storages: string[]; colors: string[] };
  /** Questions to leave out, by key (callers used to filter on the English question text). */
  omit?: FaqKey[];
}

/** One question per key: model pages stock · price · restock · lasts · reserve; store pages stock · hours · restock · lasts · nearest; places stock · count · restock · lasts · nearest. */
export type FaqKey = "stock" | "price" | "restock" | "lasts" | "reserve" | "hours" | "count" | "nearest";

/** "Austin, TX (12 mi)" in the US; "Toronto (19 km)" elsewhere (the page already names the country). */
export function nearLine(x: StoreWithDistance, lang: Lang = "en"): string {
  const cc = x.country ?? "us";
  if (lang === "en") {
    if (cc === "us") return `${x.city}, ${stateCodeOf(x)} (${Math.round(x.distance)} mi)`;
    return `${x.city} (${distText(x.distance, cc)})`;
  }
  return dict(lang).content.nearLine(cc === "us" ? `${x.city}, ${stateCodeOf(x)}` : cityLabel(cc, x.city, lang), distText(x.distance, cc, lang));
}

/** Straight-line distance in the country's unit: "12 mi" (US, UK) or "19 km"; other languages always km ("19 km"). */
export function distText(miles: number, cc: CountryCode = "us", lang: Lang = "en"): string {
  if (lang !== "en") return distanceIn(lang, cc, miles);
  return COUNTRIES[cc].unit === "mi" ? `${Math.round(miles)} mi` : `${Math.round(miles * 1.609344)} km`;
}

/** Up to 5 data-driven questions per page type; every answer is one sentence. */
export function faq(c: FaqContext, lang: Lang = "en"): FaqItem[] {
  const d = dict(lang).content.faq;
  const duo = modelByKey(DEFAULT_MODEL)!;
  const n = N(lang, c.stats.days);
  const out: (FaqItem & { key: FaqKey })[] = [];
  const push = (key: FaqKey, q: string, a: string) => out.push({ key, q, a });
  const where = d.where(c.kind, c.place);
  const restockA = d.restockA({ count: c.stats.month === 0 ? null : countIn(lang, c.stats.month, d.nRestocks), where, days: n, week: N(lang, c.stats.week), peak: c.peak ? { hour: c.peak.hour, day: c.peak.day } : null });
  const lastsA = c.stats.medianMs == null ? d.lastsNone(where) : d.lasts(n, fmtDuration(c.stats.medianMs, lang));
  const nearestA = (list: StoreWithDistance[]) => d.nearestA(listWords(list.slice(0, 3).map((x) => d.storeIn(storeName(x, lang), nearLine(x, lang))), 6, lang));
  const done = () => out.filter((q) => !c.omit?.includes(q.key)).map(({ q, a }) => ({ q, a }));
  if (c.kind === "model") {
    const now = c.stockNow[MODELS.find((m) => m.name === c.place)?.key ?? "duo"] ?? 0;
    push("stock", d.modelStockQ(c.place), now === 0 ? d.modelStockNone(c.place) : d.modelStockSome(countIn(lang, now, d.nUsStores)));
    if (c.prices) {
      const money = (v: number) => (lang === "en" ? fmtPrice(v) : priceIn(lang, COUNTRIES.us, v));
      push("price", d.priceQ(c.place), d.priceA(money(c.prices.low), money(c.prices.high), c.prices.storages.join(", "), listWords(c.prices.colors.map((x) => colorLabel(x, lang)), 6, lang)));
    }
    push("restock", d.modelRestockQ(c.place), restockA);
    push("lasts", d.modelLastsQ(c.place), lastsA);
    push("reserve", d.reserveQ(c.place), d.reserveA);
    return done();
  }
  if (c.kind === "store") {
    const s = c.stores[0];
    const others = c.stockNow["18-pro"] + c.stockNow["18-pro-max"];
    push("stock", d.storeStockQ(c.place, duo.name), c.stockNow.duo > 0 ? d.storeStockYes(countIn(lang, c.stockNow.duo, d.nConfigs)) : d.storeStockNo(others > 0 ? { pro: N(lang, c.stockNow["18-pro"]), proMax: N(lang, c.stockNow["18-pro-max"]) } : null));
    push("hours", d.hoursQ(c.place), d.hoursA({ hours: c.hours ?? null, today: c.todayText ?? null, address: fullAddress(s, lang), phone: s.phone ?? null }));
    push("restock", d.storeRestockQ(c.place), restockA);
    push("lasts", d.storeLastsQ(c.place), lastsA);
    if (c.nearest?.length) push("nearest", d.storeNearestQ(c.place), nearestA(c.nearest));
    return done();
  }
  const label = c.place;
  const duoNow = c.duoStores ?? [];
  push("stock", d.placeStockQ(label, duo.name), duoNow.length === 0 ? d.placeStockNone(label, duo.name) : d.placeStockSome(countIn(lang, duoNow.length, d.nStores), listWords(duoNow.map((x) => storeName(x, lang)), 6, lang)));
  const count = countIn(lang, c.stores.length, d.nAppleStores);
  push("count", d.countQ(label), c.stores.length > 1
    ? d.countMany(count, listWords(c.stores.slice(0, 3).map((x) => (c.kind === "state" ? d.storeIn(storeName(x, lang), cityLabel(x.country ?? "us", x.city, lang)) : storeName(x, lang))), 3, lang))
    : d.countOne(count, lang === "en" || !c.stores[0] ? `Apple ${c.stores[0]?.name ?? ""}` : storeName(c.stores[0], lang)));
  push("restock", d.placeRestockQ(label), restockA);
  push("lasts", d.placeLastsQ(label), lastsA);
  if (c.nearest?.length) push("nearest", d.placeNearestQ(label), nearestA(c.nearest));
  return done();
}

/* ------------------------------------------------------------------ JSON-LD */

const BASE = "https://pickupchecker.com";

export function faqJsonLd(items: FaqItem[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) };
}

/** `lang`: store names in the language and store URLs in its version of the country's pages. */
export function itemListJsonLd(name: string, stores: Store[], lang: Lang = "en") {
  return { "@context": "https://schema.org", "@type": "ItemList", name, numberOfItems: stores.length, itemListElement: stores.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: `${storeName(s, lang)}`, url: `${BASE}${localizePath(storePath(s), lang)}` })) };
}

export function storeJsonLd(s: Store, week: DayHours[], lang: Lang = "en") {
  return {
    "@context": "https://schema.org", "@type": "Store", name: `${storeName(s, lang)}`, url: `${BASE}${localizePath(storePath(s), lang)}`, sameAs: s.url, brand: { "@type": "Brand", name: "Apple" },
    address: { "@type": "PostalAddress", streetAddress: (s.street ?? "").trim(), addressLocality: cityLabel(s.country ?? "us", s.city, lang), addressRegion: s.state, postalCode: s.postalCode, addressCountry: s.iso ?? "US" },
    geo: { "@type": "GeoCoordinates", latitude: s.lat, longitude: s.lng }, telephone: s.phone, image: s.image,
    hasMap: directionsUrl(s), openingHoursSpecification: openingHoursSpec(week),
  };
}

export function productJsonLd(model: ModelKey, inStockStores: number) {
  const m = modelByKey(model)!;
  const items = catalogFor(model);
  const prices = items.map((i) => i.price);
  return {
    "@context": "https://schema.org", "@type": "Product", name: m.name, brand: { "@type": "Brand", name: "Apple" }, url: `${BASE}/stock/${m.slug}`,
    description: `${m.name} in-store pickup availability at every US Apple Store, checked every 15 seconds (5 with an alert).`,
    offers: { "@type": "AggregateOffer", priceCurrency: "USD", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: items.length, availability: inStockStores > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", seller: { "@type": "Organization", name: "Apple" } },
  };
}

/* ------------------------------------------------------------------ titles & descriptions (≤ 60 chars before the " · PickupChecker" template) */

export function fitTitle(variants: string[], max = 60): string {
  for (const v of variants) if (v.length <= max) return v;
  const last = variants[variants.length - 1] ?? "";
  return last.length <= max ? last : `${last.slice(0, max - 1).trimEnd()}…`;
}

/** fitTitle in English (characters), width-aware (CJK counts double) in other languages. */
const fitIn = (lang: Lang, variants: string[], max = 60): string => (lang === "en" ? fitTitle(variants, max) : fitTitleW(variants, max));

export function stateTitle(name: string, duoNow: number, stores: number, lang: Lang = "en"): string {
  return fitIn(lang, dict(lang).content.titles.state(name, N(lang, duoNow), N(lang, stores)));
}

export function cityTitle(city: string, code: string, duoNow: number, stores: number, lang: Lang = "en"): string {
  return fitIn(lang, dict(lang).content.titles.city(city, code, N(lang, duoNow), N(lang, stores)));
}

/**
 * Store page <title> and H1: "Apple {name}" first (the query people type), then the promise. `region` is
 * added in parentheses when this store is the only one in its city or state, so "apple store {city}" or
 * "apple store {state}" finds it too.
 */
export function storeTitle(s: Pick<Store, "name" | "city"> & Partial<Pick<Store, "storeNumber">>, _code?: string, _duoConfigs?: number, region?: string, lang: Lang = "en"): string {
  const name = storeName(s, lang);
  const shown = region && !s.name.toLowerCase().includes(region.toLowerCase()) && (lang === "en" || !name.toLowerCase().includes(region.toLowerCase())) ? region : null;
  return fitIn(lang, dict(lang).content.titles.store(name, shown));
}

export function modelTitle(name: string, storesNow: number, lang: Lang = "en"): string {
  return fitIn(lang, dict(lang).content.titles.model(name, N(lang, storesNow)));
}
