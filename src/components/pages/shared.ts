/** Small pieces every country's page template shares. */
import { MODELS, placeTarget, storesIndexPath } from "@/lib/apple/catalog";
import { ALL_CODES, COUNTRIES, prefixOf, type Country, type CountryCode } from "@/lib/apple/countries";
import { longDay } from "@/lib/i18n/format";
import { NATIVE_LOCALES, englishPath, localeFromSegment, localesOf, pathInLocale, type Lang, type Locale } from "@/lib/i18n/locales";

/** When other countries' stores began to be tracked (the sources line of their pages). */
export const INTL_TRACKING_LABEL = "November 2, 2026";
/**
 * The "live data since" date of a country's pages: the dictionary's own wording for the countries tracked from
 * 2026-11-02 (their pages keep the text they had), the country's own first day for one that joined later
 * (Mexico and Turkey, 2026-11-21).
 */
export function sinceLabel(c: Country, lang: Lang, fromDict: string): string {
  return c.trackingSince === "2026-11-02" ? fromDict : longDay(lang, c.trackingSince);
}

export type EquivalentPage = "home" | "stores" | "restock-times" | "configs" | "api" | { model: string };

/**
 * The decision pages (seo.md §16) exist in every country and language, under one slug each. Two of the original four
 * were retired on 2026-11-08 (owner: off-topic, no traffic in 30 days): "iphone-duo-shortage" and
 * "iphone-duo-apple-vs-carriers-vs-retailers" now 308 to the country's restock-times page (seo/routes.ts RETIRED_*).
 */
export const DECIDE_SLUGS: Record<"configs" | "api", string> = {
  configs: "which-iphone-duo-restocks-most",
  api: "iphone-duo-stock-api",
};

/** The path of one page type in a country, or null where that country has no such page (Austria's store index is its store). */
export function equivalentPath(cc: CountryCode, page: EquivalentPage): string | null {
  if (page === "home") return prefixOf(cc) || "/";
  if (page === "stores") return placeTarget(cc)?.indexable ? storesIndexPath(cc) : null;
  if (page === "restock-times") return `${prefixOf(cc)}/iphone-duo-restock-times`;
  if (page === "configs" || page === "api") return `${prefixOf(cc)}/${DECIDE_SLUGS[page]}`;
  return MODELS.some((m) => m.slug === page.model) ? `${prefixOf(cc)}/stock/${page.model}` : null;
}

/**
 * hreflang between the countries' equivalent pages (home, store index, the three model pages, the restock-times page;
 * seo.md §12). English pages keep exactly the cluster they always had — en-US ↔ en-CA ↔ en-GB …, x-default = the US
 * page — so pages that already earn search and AI traffic are not touched (站长 2026-11-03). The native versions
 * (docs/i18n.md §6) form their own cluster: ja-JP ↔ de-DE ↔ fr-CA …
 */
export function hreflangFor(page: EquivalentPage, loc?: Locale): Record<string, string> {
  const out: Record<string, string> = {};
  if (loc?.native) {
    for (const l of NATIVE_LOCALES) {
      const p = equivalentPath(l.cc, page);
      if (p) out[l.tag] = pathInLocale(p, l);
    }
    return out;
  }
  for (const cc of ALL_CODES) {
    const p = equivalentPath(cc, page);
    if (p) out[COUNTRIES[cc].hreflang] = p;
  }
  out["x-default"] = equivalentPath("us", page)!;
  return out;
}

/**
 * hreflang for a page that exists in one country only (a store, region, city, product, map or log page). English
 * pages carry none, as before. A native page names its country's other native versions (Switzerland's German and
 * French, Belgium's French and Dutch) when there is more than one; otherwise none.
 */
export function versionsOf(path: string): Record<string, string> {
  const seg = path.split(/[?#]/)[0].split("/")[1];
  const loc = localeFromSegment(seg);
  if (!loc?.native) return {};
  const natives = localesOf(loc.cc).filter((l) => l.native);
  if (natives.length < 2) return {};
  const en = englishPath(path);
  return Object.fromEntries(natives.map((l) => [l.tag, pathInLocale(en, l)]));
}

/** canonical (this version's own URL) + hreflang (versionsOf) for a page given in its English form. */
export function alternatesIn(path: string, loc: Locale, languages?: Record<string, string>): { canonical: string; languages?: Record<string, string> } {
  const own = pathInLocale(path, loc);
  const langs = languages ?? versionsOf(own);
  return Object.keys(langs).length ? { canonical: own, languages: langs } : { canonical: own };
}
