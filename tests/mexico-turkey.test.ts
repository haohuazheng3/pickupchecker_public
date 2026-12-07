import { describe, expect, it } from "vitest";
import { ALL_CODES, COUNTRIES, INTL_CODES, formatPrice, pickupEndpoint } from "@/lib/apple/countries";
import { INTL_COVERAGE, catalogOf, partNumbersOf, storesOf, storePath, storeTimeZone, placeTarget } from "@/lib/apple/catalog";
import { buildIntlTasks } from "@/lib/stock/sweep";
import { publicRouteCheck } from "@/lib/seo/routes";
import { LANGS, baseLang, localesOf, localeFromSegment, localizePath, nativeLocaleFor } from "@/lib/i18n/locales";
import { ago, clock, hour, num, pct, price, secs, longDay, monthDay } from "@/lib/i18n/format";
import { cityLabel, colorLabel, countryLabel } from "@/lib/i18n/places";
import { notifyText } from "@/lib/i18n/notify";
import { da, dan, nin, ulkede, ulkenin, ya, yi } from "@/lib/i18n/dict/tr/words";
import { OTHER_COUNTRIES, OTHER_COUNTRIES_BESIDES_US } from "@/lib/i18n/counts";
import { CHANNELS } from "@/lib/content/channels";
import { TAX_SOURCES, includedRate } from "@/content/country-tax";
import { trackingSince } from "@/lib/content/restockTimes";
import { sinceLabel } from "@/components/pages/shared";
import { homeFaq } from "@/lib/seo/countryCopy";
import { dict } from "@/lib/i18n/dict";
import { alertQuote } from "@/lib/push/payload";
import { fullAddress, telHrefFor } from "@/lib/seo/enrich";
import { modelIntro } from "@/lib/seo/countryCopy";
import { readFileSync } from "node:fs";

/**
 * 2026-11-21 (owner: 「加墨西哥，并且做好跟其他国家一样的所有页面」「再加一个土耳其」): Mexico (2 stores, Mexico City) and
 * Turkey (3 stores, Istanbul) joined the 18 other countries. Apple's pickup API answers for both the same way
 * (probed that day: /mx and /tr, `location=` returns every store of the country), each sells the three models in
 * 40 configurations with its own part numbers (E/A, TU/A), and tracking began that day, not on November 2.
 */
describe("Mexico and Turkey", () => {
  it("are countries with their own stores, part numbers, prices and endpoint", () => {
    expect(INTL_CODES).toContain("mx");
    expect(INTL_CODES).toContain("tr");
    expect(storesOf("mx").map((s) => s.storeNumber).sort()).toEqual(["R708", "R740"]);
    expect(storesOf("tr").map((s) => s.storeNumber).sort()).toEqual(["R583", "R588", "R724"]);
    for (const cc of ["mx", "tr"] as const) {
      expect(catalogOf(cc)).toHaveLength(40);
      expect(catalogOf(cc).filter((x) => x.model === "iPhone Duo")).toHaveLength(8);
      expect(pickupEndpoint(COUNTRIES[cc])).toBe(`https://www.apple.com/${cc}/shop/retail/pickup-message`);
    }
    expect(partNumbersOf("mx").every((p) => p.endsWith("E/A"))).toBe(true);
    expect(partNumbersOf("tr").every((p) => p.endsWith("TU/A"))).toBe(true);
    expect(storesOf("mx").every((s) => storeTimeZone(s) === "America/Mexico_City")).toBe(true);
    expect(storesOf("tr").every((s) => storeTimeZone(s) === "Europe/Istanbul")).toBe(true);
  });

  it("write pesos and lira so nobody reads them as US dollars", () => {
    expect(formatPrice(COUNTRIES.mx, 47999)).toBe("MX$47,999");
    expect(formatPrice(COUNTRIES.tr, 229999)).toBe("₺229,999");
    // The Spanish pages of Mexico: pesos as Mexico writes them, not Spain's "47.999 MXN".
    expect(price("es", COUNTRIES.mx, 47999)).toBe("$47,999");
    expect(price("es-MX", COUNTRIES.mx, 47999)).toBe("$47,999");
    // Spain's own prices are untouched.
    expect(price("es", COUNTRIES.es, 2339)).toMatch(/^2\.339\s€$/);
    expect(includedRate(COUNTRIES.mx)).toBe(16);
    expect(includedRate(COUNTRIES.tr)).toBe(20);
    expect(TAX_SOURCES.mx.url).toMatch(/^https:\/\/wwwmat\.sat\.gob\.mx\//);
    expect(TAX_SOURCES.tr.url).toMatch(/gib\.gov\.tr/);
  });

  it("fold region and city into the store index: one city holds every store of the country", () => {
    for (const cc of ["mx", "tr"] as const) {
      expect(publicRouteCheck(`/${cc}`)).toBeNull();
      expect(publicRouteCheck(`/${cc}/stores`)).toBeNull();
      expect(placeTarget(cc)?.stores).toHaveLength(storesOf(cc).length);
      for (const s of storesOf(cc)) expect(publicRouteCheck(storePath(s))).toBeNull();
    }
    expect(storePath(storesOf("mx").find((s) => s.storeNumber === "R740")!)).toBe("/mx/stores/mexico-city/mexico-city/antara");
    expect(storePath(storesOf("tr").find((s) => s.storeNumber === "R724")!)).toBe("/tr/stores/istanbul/istanbul/bagdatcaddesi");
    expect(publicRouteCheck("/mx/stores/mexico-city")).toEqual({ redirect: "/mx/stores" });
    expect(publicRouteCheck("/tr/stores/istanbul/istanbul")).toEqual({ redirect: "/tr/stores" });
    expect(publicRouteCheck("/mx/stock/iphone-duo")).toBeNull();
    expect(publicRouteCheck("/tr/stock/iphone-duo")).toBeNull();
  });

  it("Mexico reads in Mexican Spanish (/es-mx) and Turkey in Turkish (/tr-tr), each with its own dictionary", () => {
    expect(localesOf("mx").map((l) => l.id)).toEqual(["mx", "es-mx"]);
    expect(localesOf("tr").map((l) => l.id)).toEqual(["tr", "tr-tr"]);
    expect(localeFromSegment("es-mx")).toMatchObject({ lang: "es-MX", cc: "mx", tag: "es-MX", native: true });
    expect(localeFromSegment("tr-tr")).toMatchObject({ lang: "tr", cc: "tr", tag: "tr-TR", native: true });
    // A reader of either Spanish gets the other country's Spanish pages; Spain keeps its own version.
    expect(nativeLocaleFor("mx", "es")?.id).toBe("es-mx");
    expect(nativeLocaleFor("es", "es-MX")?.id).toBe("es-es");
    expect(localizePath("/mx/stores", "es-MX")).toBe("/es-mx/stores");
    expect(localizePath("/es/stores", "es")).toBe("/es-es/stores");
    expect(localizePath("/tr/stores", "tr")).toBe("/tr-tr/stores");
    expect(baseLang("es-MX")).toBe("es");
    expect(cityLabel("mx", "Mexico City", "es-MX")).toBe("Ciudad de México");
    expect(cityLabel("tr", "Istanbul", "tr")).toBe("İstanbul");
    expect(countryLabel("mx", "es-MX")).toBe("México");
    expect(countryLabel("tr", "tr")).toBe("Türkiye");
    expect(countryLabel("us", "tr")).toBe("ABD");
    // Apple's own colour names on apple.com/mx and apple.com/tr.
    expect(colorLabel("Star White", "es-MX")).toBe("Blanco estrella");
    expect(colorLabel("Night Sky", "tr")).toBe("Gece Rengi");
    // The dictionaries are their own, not Spain's or the English one.
    expect(dict("es-MX")).not.toBe(dict("es"));
    expect(dict("tr")).not.toBe(dict("en"));
    expect(notifyText("es-MX")).not.toBe(notifyText("es"));
    expect(notifyText("tr").email.reserve).toBe("Ayırtın");
    // Apple's Mexican and Turkish APIs answer in Spanish and Turkish: readers of those languages get the quote.
    const mx = { store: storesOf("mx")[0], quote: "Disponible Hoy" };
    expect(alertQuote(mx, "es-MX")).toBe("Disponible Hoy");
    expect(alertQuote(mx, "en")).toBeNull();
    expect(alertQuote({ store: storesOf("tr")[0], quote: "Mevcut (Bugün)" }, "tr")).toBe("Mevcut (Bugün)");
  });

  it("Mexican Spanish writes figures the Mexican way and Turkish the Turkish way", () => {
    expect(num("es-MX", 1234)).toBe("1,234");
    expect(num("es", 1234)).toBe("1.234");
    expect(price("es-MX", COUNTRIES.mx, 47999)).toBe("$47,999");
    expect(hour("es-MX", 9)).toBe("9:00 a.m.");
    expect(hour("es-MX", 13)).toBe("1:00 p.m.");
    expect(hour("es", 9)).toBe("9:00");
    expect(num("tr", 1234)).toBe("1.234");
    expect(pct("tr", 59)).toBe("%59");
    expect(price("tr", COUNTRIES.tr, 229999)).toBe("₺229.999");
    expect(hour("tr", 9)).toBe("09:00");
    expect(longDay("tr", "2026-11-21")).toBe("21 Kasım 2026");
    expect(clock("tr", "2026-11-21T06:31:00Z", "Europe/Istanbul")).toBe("09:31");
    expect(secs("tr", 75)).toBe("1 dk");
    expect(ago("tr", new Date(Date.now() - 5 * 60_000))).toBe("5 dk önce");
  });

  it("Turkish case suffixes follow the last vowel and sound of the name", () => {
    expect(da("İstanbul")).toBe("İstanbul'da");
    expect(da("Türkiye")).toBe("Türkiye'de");
    expect(nin("Türkiye")).toBe("Türkiye'nin");
    expect(da("Apple Bağdat Caddesi")).toBe("Apple Bağdat Caddesi'nde");
    expect(nin("Apple Zorlu Center")).toBe("Apple Zorlu Center'ın");
    expect(da("iPhone 18 Pro Max")).toBe("iPhone 18 Pro Max'te");
    expect(ya("Apple Akasya")).toBe("Apple Akasya'ya");
    expect(dan("Paris")).toBe("Paris'ten");
    expect(yi("iPhone Duo")).toBe("iPhone Duo'yu");
    expect(ulkede("us")).toBe("ABD'de");
    expect(ulkede("uk")).toBe("Birleşik Krallık'ta");
    expect(ulkenin("se")).toBe("İsveç'in");
  });

  it("every dictionary counts the other countries from the country list and names every country code", () => {
    for (const lang of LANGS) {
      const caption = dict(lang).decide.api.endpointsCaption;
      for (const cc of ALL_CODES) expect(caption, `${lang} endpointsCaption lacks ${cc}`).toMatch(new RegExp(`(^|[^a-z])${cc}([^a-z]|$)`));
    }
    // No dictionary writes the old literal counts ("18 other countries", "the US and 17 others") any more.
    for (const dir of ["en", "de", "fr", "it", "es", "es-mx", "nl", "sv", "ja", "ko", "zh-tw", "zh-hk", "ar", "tr"]) {
      const src = readFileSync(`src/lib/i18n/dict/${dir}/decide.tsx`, "utf8");
      expect(src, dir).toContain('from "@/lib/i18n/counts"');
      expect(src, dir).not.toMatch(/x\.us \? ["`][^"`]*\b1[78]\b/);
    }
    expect(OTHER_COUNTRIES).toBe(INTL_CODES.length);
    expect(OTHER_COUNTRIES_BESIDES_US).toBe(INTL_CODES.length - 1);
  });

  it("say tracking began on November 21, not on November 2", () => {
    expect(trackingSince("mx")).toBe("2026-11-21");
    expect(trackingSince("tr")).toBe("2026-11-21");
    expect(trackingSince("uk")).toBe("2026-11-02");
    expect(trackingSince("us")).toBe("2026-10-29");
    expect(sinceLabel(COUNTRIES.mx, "en", "November 2, 2026")).toBe("November 21, 2026");
    expect(sinceLabel(COUNTRIES.mx, "es-MX", "2 de noviembre de 2026")).toBe("21 de noviembre de 2026");
    expect(sinceLabel(COUNTRIES.tr, "tr", "2 Kasım 2026")).toBe("21 Kasım 2026");
    // The 18 earlier countries keep the dictionary's own text.
    expect(sinceLabel(COUNTRIES.uk, "en", "November 2, 2026")).toBe("November 2, 2026");
    expect(longDay("en", "2026-11-21")).toBe("November 21, 2026");
    expect(monthDay("es", "2026-11-21")).toBe("21 de noviembre");
    const brief = { n: 0, stores: 0, storesTotal: 2, peakHour: null, path: "/mx/iphone-duo-restock-times" } as Parameters<typeof homeFaq>[1];
    expect(JSON.stringify(homeFaq("mx", brief))).not.toContain("November 2.");
    expect(JSON.stringify(dict("es-MX").place.homeFaq("mx", brief))).toContain("21 de noviembre");
    expect(JSON.stringify(dict("tr").place.homeFaq("tr", { ...brief, storesTotal: 3, path: "/tr/iphone-duo-restock-times" }))).toContain("21 Kasım");
    expect(JSON.stringify(dict("es").place.homeFaq("es", brief))).toContain("el 2 de noviembre");
  });

  it("are polled from one anchor each, both batches of 20 parts", () => {
    expect(INTL_COVERAGE.mx).toEqual([{ anchorStore: "R740", anchorName: "Antara", location: "11520", covers: ["R708", "R740"] }]);
    expect(INTL_COVERAGE.tr?.[0].covers).toEqual(["R583", "R588", "R724"]);
    for (const cc of ["mx", "tr"] as const) {
      const tasks = buildIntlTasks([cc], { gear: false });
      expect(tasks).toHaveLength(2);
      expect(tasks.every((t) => t.country === cc && !t.store)).toBe(true);
      expect(tasks.flatMap((t) => t.parts).sort()).toEqual([...partNumbersOf(cc)].sort());
    }
  });

  it("have sourced buying channels and dialable store phones", () => {
    for (const cc of ["mx", "tr"] as const) {
      expect(CHANNELS[cc].returnDays).toBe(14);
      expect(CHANNELS[cc].sources.some((s) => s.url === `https://www.apple.com/${cc}/shop/help/returns_refund`)).toBe(true);
    }
    expect(telHrefFor("55 4739 3890", "mx")).toBe("tel:+525547393890");
    expect(telHrefFor("(0212) 708 37 00", "tr")).toBe("tel:+902127083700");
  });
});

/**
 * Found by the 2026-11-21 audit of every page type against the database (owner: 「检查…所有的页面是否数据库信息轮询信息都
 * 展示在上去…尽可能检查是否还有其他bug」). The numbers all matched; these were wrong words around them.
 */
describe("audit fixes, 2026-11-21", () => {
  it("a store's address line is written in the page's language (native pages said '10719 Berlin, Germany')", () => {
    const berlin = storesOf("de").find((s) => s.slug === "kurfuerstendamm")!;
    expect(fullAddress(berlin, "de")).toMatch(/10719 Berlin, Deutschland$/);
    expect(fullAddress(berlin)).toMatch(/10719 Berlin, Germany$/);
    const antara = storesOf("mx").find((s) => s.storeNumber === "R740")!;
    expect(fullAddress(antara, "es-MX")).toMatch(/11520 Ciudad de México, México$/);
    expect(fullAddress(storesOf("tr")[0], "tr")).toMatch(/İstanbul, Türkiye$/);
    // The component hands the page's language over (it called fullAddress(store): English on every page).
    expect(readFileSync("src/components/stores/StoreInfo.tsx", "utf8")).toContain("fullAddress(store, pageLocale().lang)");
  });
  it("a one-store country's model page reads as English (was 'None of the one Apple Store in Belgium lists')", () => {
    expect(modelIntro("be", "duo", 0)).toMatch(/^The one Apple Store in Belgium \*\*does not list\*\* the iPhone Duo for pickup now/);
    expect(modelIntro("at", "duo", 1)).toMatch(/^The one Apple Store in Austria \*\*lists\*\* the iPhone Duo for pickup now/);
    expect(modelIntro("mx", "duo", 0)).toMatch(/^\*\*None\*\* of the 2 Apple Stores in Mexico lists the iPhone Duo/);
    expect(modelIntro("tr", "duo", 3)).toMatch(/^\*\*3 of 3\*\* Apple Stores in Turkey list the iPhone Duo/);
  });
  it("region nouns are capitalised by the page language (Turkish 'il' is 'İl', not 'Il')", () => {
    for (const f of ["src/components/alerts/StorePicker.tsx", "src/components/map/StockMap.tsx"]) {
      const src = readFileSync(f, "utf8");
      expect(src).toContain("regionNoun[0].toLocaleUpperCase(LANG_TAG[lang])");
      expect(src).not.toContain("regionNoun[0].toUpperCase()");
    }
    expect("il".toLocaleUpperCase("tr-TR")).toBe("İl".slice(0, 1) + "L");
  });
});
