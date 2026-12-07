/**
 * The Apple HomeView on the French Canadian pages (2026-12-07): its style and finish read in French, as Apple's
 * apple.com/ca/fr page names them, everywhere a configuration is spelled out (chips, tables, banner titles).
 */
import { describe, expect, it } from "vitest";
import { colorLabel, configLabel, productLabel, storageLabel } from "@/lib/i18n/places";
import { configText } from "@/lib/push/payload";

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
