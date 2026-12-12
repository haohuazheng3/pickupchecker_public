/**
 * The Apple HomeView on the French Canadian pages (2026-12-07): its style and finish read in French, as Apple's
 * apple.com/ca/fr page names them, everywhere a configuration is spelled out (chips, tables, banner titles).
 */
import { describe, expect, it } from "vitest";
import { chipWords, colorLabel, configLabel, oneFinish, productLabel, storageLabel } from "@/lib/i18n/places";
import { configText, restockTitle } from "@/lib/push/payload";
import { aAn } from "@/lib/seo/enrich";
import { LANGS } from "@/lib/i18n/locales";
import { phoneName } from "@/components/alerts/PhoneMatrix";
import { itemFor, storesOf } from "@/lib/apple/catalog";

describe("HomeView labels in French", () => {
  it("names the styles and the finishes", () => {
    expect(storageLabel("Wall-mounted", "fr-CA")).toBe("Montage mural");
    expect(storageLabel("Tabletop", "fr-CA")).toBe("De table");
    expect(colorLabel("Space Gray", "fr-CA")).toBe("Gris cosmique");
    expect(colorLabel("Starlight", "fr")).toBe("Comète");
    expect(configLabel({ storage: "Tabletop", color: "Rose Pink" }, "fr-CA")).toBe("De table Rose");
  });

  it("leaves capacities and English alone", () => {
    expect(storageLabel("256GB", "fr-CA")).toBe("256GB");
    expect(configLabel({ storage: "Wall-mounted", color: "Space Gray" }, "en")).toBe("Wall-mounted Space Gray");
    expect(configLabel({ storage: "256GB", color: "Night Sky" }, "fr")).toBe("256GB Ciel nocturne");
  });

  it("titles a banner in the reader's language", () => {
    expect(configText({ model: "Apple HomeView", storage: "Wall-mounted", color: "Silver" }, "fr-CA")).toBe("Apple HomeView Montage mural Argent");
  });

  it("renames a whole product name the way the H1 does (breadcrumb)", () => {
    expect(productLabel("Apple HomeView Wall-mounted Space Gray", "fr-CA")).toBe("Apple HomeView Montage mural Gris cosmique");
    expect(productLabel("Apple HomeView Tabletop", "fr-CA")).toBe("Apple HomeView De table");
    expect(productLabel("iPhone Duo 256GB Night Sky", "fr")).toBe("iPhone Duo 256GB Ciel nocturne");
    expect(productLabel("Apple HomeView Wall-mounted Space Gray", "en")).toBe("Apple HomeView Wall-mounted Space Gray");
    expect(productLabel("Apple TV 4K", "fr-CA")).toBe("Apple TV 4K");
  });
});

/* 2026-12-12: the Mac Studio comes in one finish, so a version is named by its chip alone, everywhere. */
describe("Mac Studio labels", () => {
  const max = itemFor("MHL64LL/A")!, ultra = itemFor("MHL74LL/A")!;
  it("names a version by its chip, in a table, an alert rule, a banner and an email", () => {
    expect(configLabel(max, "en")).toBe("M5 Max");
    expect(configLabel(ultra, "ja")).toBe("M5 Ultra");
    // A rule carries the model's key, a catalogue item its name: both read the same.
    expect(configLabel({ model: "mac-studio", storage: "M5 Ultra", color: "Silver" }, "en")).toBe("M5 Ultra");
    expect(oneFinish("mac-studio")).toBe(true);
    expect(oneFinish("homeview")).toBe(false);
    expect(oneFinish(undefined)).toBe(false);
    expect(phoneName({ model: "mac-studio", storage: "M5 Max", color: "Silver" })).toBe("Mac Studio M5 Max");
    expect(phoneName({ model: "duo", storage: "256GB", color: "Night Sky" })).toBe("iPhone Duo 256GB Night Sky");
    expect(configText(max)).toBe("Mac Studio M5 Max");
    expect(configText(ultra, "fr")).toBe("Mac Studio M5 Ultra");
    // The other products and the phones read as they did.
    expect(configText({ model: "iPhone Duo", storage: "256GB", color: "Night Sky" })).toBe("iPhone Duo 256GB Night Sky");
    expect(configText({ model: "Apple TV 4K", storage: "128GB", color: "Black" })).toBe("Apple TV 4K 128GB Black");
  });
  it("a banner for both chips at one store names each", () => {
    const store = storesOf("us")[0];
    const line = (item: typeof max) => ({ item, store, quote: null }) as never;
    expect(restockTitle([line(max)])).toBe("Mac Studio M5 Max");
    expect(restockTitle([line(max), line(ultra)])).toBe("Mac Studio M5 Max + Mac Studio M5 Ultra");
  });
  it("every language has the word for the chip row and the heading over the grid", () => {
    expect(chipWords("en")).toEqual({ row: "Chip", grid: "By chip" });
    for (const lang of LANGS) {
      const w = chipWords(lang);
      expect(w?.row, lang).toBeTruthy();
      expect(w?.grid, lang).toBeTruthy();
    }
    // The product's name is Apple's in every language.
    for (const lang of LANGS) expect(productLabel("Mac Studio M5 Ultra", lang), lang).toBe("Mac Studio M5 Ultra");
  });
  it("takes the article by the sound of the first word", () => {
    expect(aAn("Mac Studio")).toBe("a");
    expect(aAn("Apple HomeView")).toBe("an");
    expect(aAn("Apple TV 4K")).toBe("an");
    expect(aAn("M5 Max")).toBe("an");
    expect(aAn("Tabletop Silver")).toBe("a");
    expect(aAn("iPhone Duo")).toBe("an");
    expect(aAn("128GB")).toBe("a");
  });
});
