/**
 * "Mac Studio" in the native-language pages. Every earlier product name began with "iPhone" or "Apple", so French
 * and Italian wrote l' and d' as literals, German treated every product as neuter and Mexican Spanish as masculine.
 * A Mac begins with a consonant, is masculine in German ("der Mac Studio") and feminine in Mexico ("la Mac Studio").
 * These pin the sentences a Mac Studio page says, and that an earlier name still reads as it did.
 */
import { describe, expect, it } from "vitest";
import { dict, productWords } from "@/lib/i18n/dict";
import { notifyText } from "@/lib/i18n/notify";
import { le, Le, du, de as deFr } from "@/lib/i18n/dict/fr/util";
import { ilProdotto, IlProdotto, delProdotto, sulProdotto } from "@/lib/i18n/dict/it/util";
import { derDas, denDas, erEs, ihnEs, gearName } from "@/lib/i18n/dict/de/util";
import { el, del, al } from "@/lib/i18n/dict/es-mx/words";
import { da, nin, yi } from "@/lib/i18n/dict/tr/words";

const MAC = "Mac Studio";
const MAX = "Mac Studio M5 Max";

describe("French: le / du / de before a product's name", () => {
  it("elides before a vowel and not before a Mac", () => {
    expect([le("Apple TV 4K"), Le("iPhone Duo"), du("Apple HomeView"), deFr("Apple TV 4K")]).toEqual(["l’Apple TV 4K", "L’iPhone Duo", "de l’Apple HomeView", "d’Apple TV 4K"]);
    expect([le(MAC), Le(MAC), du(MAX), deFr(MAC)]).toEqual(["le Mac Studio", "Le Mac Studio", "du Mac Studio M5 Max", "de Mac Studio"]);
  });
  it("the restock-times page asks about le Mac Studio", () => {
    const T = dict("fr").modules.gearTimes;
    // French typography puts a no-break space before "?"; compare the words.
    const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
    expect(plain(T.h1(MAX, "en France"))).toBe("Quand est-ce que le Mac Studio M5 Max revient en stock en France ?");
    expect(plain(T.h1("Apple TV 4K", "en France"))).toBe("Quand est-ce que l’Apple TV 4K revient en stock en France ?");
  });
});

describe("Italian: the article before a product's name", () => {
  it("l' before a vowel, il before a Mac", () => {
    expect([ilProdotto("Apple TV 4K"), IlProdotto("iPhone Duo"), delProdotto("Apple HomeView"), sulProdotto("iPhone Duo")]).toEqual(["l'Apple TV 4K", "L'iPhone Duo", "dell'Apple HomeView", "sull'iPhone Duo"]);
    expect([ilProdotto(MAC), IlProdotto(MAC), delProdotto(MAX), sulProdotto(MAC)]).toEqual(["il Mac Studio", "Il Mac Studio", "del Mac Studio M5 Max", "sul Mac Studio"]);
  });
});

describe("German: a Mac is masculine", () => {
  it("article and pronoun follow the name", () => {
    expect([derDas("iPhone Duo"), denDas("Apple TV 4K"), erEs("Apple HomeView"), ihnEs("iPhone Duo")]).toEqual(["das iPhone Duo", "das Apple TV 4K", "es", "es"]);
    expect([derDas(MAC), denDas(MAX), erEs(MAC), ihnEs(MAC)]).toEqual(["der Mac Studio", "den Mac Studio M5 Max", "er", "ihn"]);
    expect([gearName.akk("Apple TV 4K"), gearName.von("Apple TV 4K"), gearName.akk(MAC), gearName.von(MAC), gearName.zu(MAC)]).toEqual(["Apple TV 4K", "von Apple TV 4K", "den Mac Studio", "des Mac Studio", "zum Mac Studio"]);
  });
  it("the restock-times page asks about der Mac Studio", () => {
    expect(dict("de").modules.gearTimes.h1(MAC, "in Bayern")).toBe("Wann ist der Mac Studio in Bayern wieder verfügbar?");
  });
  it("a product page's lines that say \"it\" say er / ihn of a Mac, in Germany, Austria and Switzerland", () => {
    for (const lang of ["de", "de-CH"] as const) {
      const D = dict(lang);
      const V = productWords(D, lang, MAX);
      expect([V.noStoreHasIt, V.noStoreHereHasIt, V.whenRestocks, V.howFast]).toEqual(["Gerade hat ihn kein Store.", "Gerade hat ihn hier kein Store.", "Wann er wiederkommt", "Wie schnell er ausverkauft ist"]);
      // Every other line is the dictionary's own, and so is every line of an earlier product.
      expect(V.latestChanges).toBe(D.views.product.latestChanges);
      for (const name of ["iPhone Duo", "Apple TV 4K", "Apple HomeView Wall-mounted Silver"]) expect(productWords(D, lang, name)).toBe(D.views.product);
    }
  });
});

describe("Spanish: el Mac Studio in Spain, la Mac Studio in Mexico", () => {
  it("Mexico's article follows the name", () => {
    expect([el("iPhone Duo"), del("Apple TV 4K"), al("iPhone Duo")]).toEqual(["el iPhone Duo", "del Apple TV 4K", "al iPhone Duo"]);
    expect([el(MAC), del(MAX), al(MAC)]).toEqual(["la Mac Studio", "de la Mac Studio M5 Max", "a la Mac Studio"]);
  });
  it("the restock-times pages", () => {
    expect(dict("es-MX").modules.gearTimes.h1(MAC, "en Ciudad de México")).toBe("¿Cuándo se resurte la Mac Studio en Ciudad de México?");
    expect(dict("es").modules.gearTimes.h1(MAC, "en Madrid")).toBe("¿Cuándo se repone el Mac Studio en Madrid?");
  });
  it("Mexico's product page says la of a Mac and lo of everything else", () => {
    const D = dict("es-MX");
    const V = productWords(D, "es-MX", MAC);
    expect([V.storesWithItNow, V.noStoreHasIt, V.noStoreHereHasIt]).toEqual(["Tiendas que la tienen ahora", "Ninguna tienda la tiene en este momento.", "Ninguna tienda de aquí la tiene en este momento."]);
    expect(productWords(D, "es-MX", "Apple TV 4K")).toBe(D.views.product);
    expect(productWords(dict("es"), "es", MAC)).toBe(dict("es").views.product);
  });
  it("Mexico's push says reservarla of a Mac", () => {
    const T = notifyText("es-MX");
    expect(T.pushBody("Apple Antara · Ciudad de México", null, MAC)).toBe("Apple Antara · Ciudad de México. Toca para reservarla en apple.com.");
    expect(T.pushBody("Apple Antara · Ciudad de México", null, "iPhone Duo")).toBe("Apple Antara · Ciudad de México. Toca para reservarlo en apple.com.");
    expect(T.pushBody("Apple Antara · Ciudad de México", null)).toBe("Apple Antara · Ciudad de México. Toca para reservarlo en apple.com.");
    // No other language's push body changes with the product.
    expect(notifyText("es").pushBody("Apple Sol · Madrid", null, MAC)).toBe(notifyText("es").pushBody("Apple Sol · Madrid", null));
    expect(notifyText("en").pushBody("Apple SoHo · New York, NY", null, MAC)).toBe("Apple SoHo · New York, NY. Tap to reserve on apple.com.");
  });
});

describe("Turkish: case endings on a Mac's name", () => {
  it("follow the last vowel as it is said", () => {
    expect([nin(MAC), yi(MAC), da(MAX), nin("Mac Studio M5 Ultra")]).toEqual(["Mac Studio'nun", "Mac Studio'yu", "Mac Studio M5 Max'te", "Mac Studio M5 Ultra'nın"]);
  });
});

describe("every language's Mac Studio sentences name the version by its chip", () => {
  it("no page says a storage size or \"Silver\" of a Mac Studio in its restock-times heading", () => {
    for (const lang of ["en", "ja", "ko", "zh-TW", "zh-HK", "de", "de-CH", "fr", "fr-CA", "it", "es", "es-MX", "nl", "sv", "ar", "tr"] as const) {
      const h1 = dict(lang).modules.gearTimes.h1(MAX, "X");
      expect(h1, lang).toContain("Mac Studio M5 Max");
      expect(h1, lang).not.toMatch(/undefined|l['’]Mac|d['’]Mac|dell'Mac|das Mac|del Mac Studio M5 Max en X\?$/);
    }
  });
});
