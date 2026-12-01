/**
 * A region that shares its name with one of the country's city pages — the province of Rome and Rome, the province
 * of Madrid and Madrid, the emirate of Abu Dhabi and Abu Dhabi — had the same <title> and H1 as that city's
 * restock-times page (site audit, 2026-11-21: six duplicate groups with the native versions). The region page now
 * says what it is: its region noun in the page's language, in brackets right after the name ("in Rome (province)?",
 * "a Roma (provincia)?", "en Madrid (provincia)?"). Brackets, not a rewritten name: every dictionary builds its
 * grammar ("a Roma", "en Madrid") from the bare name, so only the finished title and H1 are touched. City pages,
 * URLs, canonicals, hreflang, descriptions and link texts stay as they were. Pure and database-free.
 */
import { COUNTRIES, type CountryCode } from "../apple/countries";
import { restockPlacePages } from "../content/restockPlaces";
import { CDICTS } from "../i18n/cdict/all";
import type { Lang } from "../i18n/locales";
import { cityLabel, regionLabel } from "../i18n/places";

/** The region noun to show after a region's name, or null when no city page of the country is called the same. */
export function regionTag(cc: CountryCode, region: string, lang: Lang): string | null {
  if (cc === "us") return null;
  const name = regionLabel(cc, region, lang);
  const clash = restockPlacePages(cc).cities.some((c) => cityLabel(cc, c.city!, lang) === name);
  if (!clash) return null;
  return lang === "en" ? COUNTRIES[cc].regionNoun ?? "area" : CDICTS[lang].alerts.picker.regionNoun[cc];
}

/** `text` with "(tag)" after the first mention of `name`; unchanged without a tag or a mention. */
export function tagPlace(text: string, name: string, tag: string | null): string {
  if (!tag) return text;
  const i = text.indexOf(name);
  return i < 0 ? text : `${text.slice(0, i + name.length)} (${tag})${text.slice(i + name.length)}`;
}
