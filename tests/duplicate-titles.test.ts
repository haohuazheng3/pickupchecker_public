import { describe, expect, it } from "vitest";
import { ALL_CODES, COUNTRIES, INTL_CODES, type CountryCode } from "@/lib/apple/countries";
import { restockPlacePages } from "@/lib/content/restockPlaces";
import { restockTimesTitle } from "@/components/pages/RestockTimesPage";
import { regionTag, tagPlace } from "@/lib/seo/placeTitles";
import { dict } from "@/lib/i18n/dict";
import { localesOf } from "@/lib/i18n/locales";
import { cityLabel, regionLabel } from "@/lib/i18n/places";
import type { RestockTimesPlace } from "@/lib/i18n/dict/en/views";
import { restockPlaces } from "@/components/pages/PlaceRestockTimesPage";
import { readFileSync } from "node:fs";

/**
 * 2026-11-21, site audit (owner: 「改」): seven groups of pages had the same <title>. Six were a region and a city of
 * the same name (the province of Rome and Rome, Madrid, Abu Dhabi; English and native versions); one was the German
 * "which configuration restocks most" page, whose title dropped the country for Germany, Austria and Switzerland.
 */
const place = (cc: CountryCode, p: { level: "region" | "city"; region: string; city?: string }, lang: Parameters<typeof dict>[0]): RestockTimesPlace => {
  const name = p.level === "city" ? cityLabel(cc, p.city!, lang) : regionLabel(cc, p.region, lang);
  return { kind: p.level, name, inName: `in ${name}`, storesHref: "", parentHref: null };
};

describe("no two pages share a title", () => {
  it("restock-times pages of a country: every region and city page has its own title, in every language version", () => {
    let tagged = 0;
    for (const cc of INTL_CODES) {
      const pages = restockPlacePages(cc);
      for (const loc of localesOf(cc)) {
        const titles = new Map<string, string>();
        titles.set(restockTimesTitle(COUNTRIES[cc], loc.lang), `/${loc.id}`);
        for (const p of [...pages.regions, ...pages.cities]) {
          const tag = p.level === "region" ? regionTag(cc, p.region, loc.lang) : null;
          if (tag) tagged++;
          const title = restockTimesTitle(COUNTRIES[cc], loc.lang, place(cc, p, loc.lang), tag);
          expect(titles.has(title), `${loc.id}: "${title}" is the title of ${titles.get(title)} and ${p.path}`).toBe(false);
          titles.set(title, p.path);
        }
      }
    }
    // Rome, Madrid and Abu Dhabi, each in English and in its own language.
    expect(tagged).toBe(6);
  });

  it("names the region's kind after its name, in the page's language, and leaves cities and other regions alone", () => {
    expect(regionTag("it", "Rome", "en")).toBe("province");
    expect(regionTag("it", "Rome", "it")).toBe("provincia");
    expect(regionTag("es", "Madrid", "es")).toBe("provincia");
    expect(regionTag("ae", "Abu Dhabi", "en")).toBe("emirate");
    expect(regionTag("ae", "Abu Dhabi", "ar")).toBe("إمارة");
    expect(regionTag("uk", "Greater London", "en")).toBeNull();
    expect(regionTag("us", "Texas", "en")).toBeNull();
    const rome: RestockTimesPlace = { kind: "region", name: "Rome", inName: "in Rome", storesHref: "", parentHref: null };
    expect(restockTimesTitle(COUNTRIES.it, "en", rome, "province")).toBe("When Does Apple Restock the iPhone Duo in Rome (province)?");
    expect(restockTimesTitle(COUNTRIES.it, "en", { ...rome, kind: "city" })).toBe("When Does Apple Restock the iPhone Duo in Rome?");
    expect(restockTimesTitle(COUNTRIES.it, "it", { ...rome, name: "Roma" }, "provincia")).toContain("Roma (provincia)");
    expect(tagPlace("no such name here", "Rome", "province")).toBe("no such name here");
    expect(tagPlace("in Rome? Rome again", "Rome", null)).toBe("in Rome? Rome again");
    expect(tagPlace("in Rome? Rome again", "Rome", "province")).toBe("in Rome (province)? Rome again");
    // The H1 gets the same bracket (the page component), nothing else does.
    const src = readFileSync("src/components/pages/RestockTimesPage.tsx", "utf8");
    expect(src).toContain("tagPlace(h1Text, place.name, tagOf(cc, scope, lang))");
  });

  it("the US: every state and city restock-times page is said by its own name (New York City, Washington State)", () => {
    const { states, cities } = restockPlaces();
    const names = [...states, ...cities].map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain("New York City");
    expect(names).toContain("Washington State");
  });

  it("German 'which configuration restocks most': Germany, Austria and Switzerland each name the country", () => {
    const t = (cc: CountryCode, lang: "de" | "de-CH") => dict(lang).decide.configs.title(COUNTRIES[cc]);
    expect(t("de", "de")).toBe("Welches iPhone Duo kommt in Deutschland am häufigsten?");
    expect(t("at", "de")).toBe("Welches iPhone Duo kommt in Österreich am häufigsten?");
    expect(t("ch", "de-CH")).toBe("Welches iPhone Duo kommt in der Schweiz am häufigsten?");
    // Every language: the configs title differs between the countries that read it.
    for (const cc of ALL_CODES) {
      for (const loc of localesOf(cc)) {
        const mine = dict(loc.lang).decide.configs.title(COUNTRIES[cc]);
        for (const other of ALL_CODES) {
          if (other === cc || !localesOf(other).some((l) => l.lang === loc.lang)) continue;
          expect(dict(loc.lang).decide.configs.title(COUNTRIES[other]), `${loc.lang}: ${cc} vs ${other}`).not.toBe(mine);
        }
      }
    }
  });
});
