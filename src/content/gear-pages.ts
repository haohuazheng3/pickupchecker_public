/**
 * Copy for the pages of the other tracked products (Apple HomeView, Apple TV 4K, Mac Studio) in English: the US
 * tree and every country's English tree. Product facts are Apple's own buy pages as read on 2026-12-06
 * (apple.com/{cc}/shop/buy-home/apple-homeview and …/buy-tv/apple-tv-4k) and, for the Mac Studio, on 2026-12-11
 * (…/buy-mac/mac-studio): Apple TV 4K and Mac Studio are sold in all 21 tracked countries, Apple HomeView in the
 * US, Canada, the UK, Australia and Singapore. The checking rhythm is the phones' (stock/sweep.ts: every store
 * every round, a store a paid alert points at on the 5-second fast lane).
 * A native-language page takes its words from the dictionaries and leaves these out (ProductPage).
 */
import type { GearKey } from "@/lib/apple/catalog-core";
import { SPEED } from "@/lib/plans";
import { SALES_TAX, withTax } from "./sales-tax";
import { CA_PROVINCE_TAX, withProvinceTax } from "./country-tax";

/** One line under "Checked … ago" on every English page of these products. */
export const GEAR_CHECKS = `Every store is checked every ${SPEED.checkSec} seconds; a store on a paid alert, every ${SPEED.fastSec} seconds.`;

/** The countries whose Apple Stores sell the Apple HomeView (apple.com, 2026-12-06); the page of any other country does not exist. */
export const HOMEVIEW_COUNTRIES = "the US, Canada, the UK, Australia and Singapore";

export interface GearCopy {
  /** What Apple sells, in one sentence. */
  lineup: string;
  /** "By style and finish": the heading over the configuration grid. */
  gridTitle: string;
  faq: { q: string; a: string }[];
}

/**
 * Where the page is about: "in the UK" and the list price there ("£299"). A product whose versions cost different
 * amounts (the Mac Studio's two chips) also gets the price of each, by the catalogue's `storage` ("M5 Max" → "£2,499").
 */
export interface GearWhere { inName: string; price: string; tiers?: Record<string, string> }

const US_WHERE: GearWhere = { inName: "in the US", price: "$299" };

/**
 * The two Mac Studio configurations an Apple Store keeps in stock, as Apple's buy page lists them (2026-12-11; the
 * same two in every country). `key` is the catalogue's `storage`.
 */
export const MAC_STUDIO_CONFIGS = [
  { key: "M5 Max", specs: "18-core CPU, 32-core GPU, 36GB of memory and 512GB of storage", short: "18-core CPU, 32-core GPU, 36GB memory, 512GB storage" },
  { key: "M5 Ultra", specs: "30-core CPU, 64-core GPU, 96GB of memory and 1TB of storage", short: "30-core CPU, 64-core GPU, 96GB memory, 1TB storage" },
] as const;
/** The Mac Studio's US prices (pages that have no country at hand). */
const US_STUDIO: Record<string, string> = { "M5 Max": "$2,499", "M5 Ultra": "$5,499" };
/** The countries whose Apple Stores sell the Mac Studio: every one tracked. */
export const MAC_STUDIO_COUNTRIES = 21;
/** Why two configurations and not every one Apple sells. */
export const MAC_STUDIO_BTO = "Any other memory or storage is built to order after you buy, so no store has one on its shelf and there is nothing to check";

export function gearCopy(key: GearKey, w: GearWhere = US_WHERE): GearCopy {
  const rhythm = `Every Apple Store ${w.inName} every ${SPEED.checkSec} seconds, in the same round as the iPhones. A store that a paid alert points at is checked every ${SPEED.fastSec} seconds.`;
  if (key === "homeview") return {
    lineup: `Apple sells it as a tabletop display in four finishes (Silver, Space Gray, Starlight, Rose Pink) and a wall-mounted one in two (Silver, Space Gray), ${w.price} each.`,
    gridTitle: "By style and finish",
    faq: [
      { q: "Which Apple HomeView versions are tracked?", a: `All six that Apple sells ${w.inName}: the tabletop display in Silver, Space Gray, Starlight and Rose Pink, and the wall-mounted one in Silver and Space Gray, ${w.price} each.` },
      { q: "How often is Apple HomeView stock checked?", a: rhythm },
      { q: "Can I get an alert when an Apple HomeView is back in stock?", a: "Yes. Pick the version and your stores in the alert setup on this page, and a push goes out seconds after one of them lists it again. Alerts are part of the paid plans; an Apple HomeView alert counts toward your plan like an iPhone one." },
      { q: "In which countries can I pick up an Apple HomeView at an Apple Store?", a: `Apple sells it in ${HOMEVIEW_COUNTRIES} (apple.com, checked 2026-12-06). PickupChecker tracks every Apple Store in those five countries.` },
    ],
  };
  if (key === "mac-studio") {
    const tiers = w.tiers ?? US_STUDIO;
    const [max, ultra] = MAC_STUDIO_CONFIGS;
    return {
      lineup: `Apple Stores stock two configurations, both in silver: ${max.key} (${max.short}) at ${tiers[max.key]} and ${ultra.key} (${ultra.short}) at ${tiers[ultra.key]}. ${MAC_STUDIO_BTO}.`,
      gridTitle: "By chip",
      faq: [
        { q: "Which Mac Studio configurations are tracked?", a: `The two that Apple Stores ${w.inName} keep in stock, both in silver: ${max.key} with an ${max.specs} (${tiers[max.key]}), and ${ultra.key} with a ${ultra.specs} (${tiers[ultra.key]}). ${MAC_STUDIO_BTO}.` },
        { q: "How often is Mac Studio stock checked?", a: rhythm },
        { q: "Can I get an alert when a Mac Studio is back in stock?", a: "Yes. Pick the chip and your stores in the alert setup on this page, and a push goes out seconds after one of them lists it again. Alerts are part of the paid plans; a Mac Studio alert counts toward your plan like an iPhone one." },
        { q: "Can I walk into an Apple Store and buy a Mac Studio the same day?", a: `Only one of the two stocked configurations, and only at a store that lists it for pickup at that moment: the list on this page is that answer, store by store. A configuration with more memory or storage is made after you order it, so it comes days or weeks later whichever store you choose.` },
        { q: "In which countries is the Mac Studio tracked?", a: `All ${MAC_STUDIO_COUNTRIES} that PickupChecker covers. Apple sells the same two stocked configurations in each of them (apple.com, checked 2026-12-11), under the country's own part number and price.` },
      ],
    };
  }
  return {
    lineup: `The current Apple TV 4K (4th generation) comes in one configuration: 128GB, ${w.price}.`,
    gridTitle: "Configurations",
    faq: [
      { q: "Which Apple TV 4K is tracked?", a: `The current one: the 4th generation with 128GB of storage, ${w.price} ${w.inName}. Earlier generations are not tracked.` },
      { q: "How often is Apple TV 4K stock checked?", a: rhythm },
      { q: "Can I get an alert when the Apple TV 4K is back in stock?", a: "Yes. Pick your stores in the alert setup on this page, and a push goes out seconds after one of them lists it again. Alerts are part of the paid plans; an Apple TV 4K alert counts toward your plan like an iPhone one." },
    ],
  };
}

/** The US copy (the pages that have no country at hand). */
export const GEAR_COPY: Record<GearKey, GearCopy> = { homeview: gearCopy("homeview"), "apple-tv-4k": gearCopy("apple-tv-4k"), "mac-studio": gearCopy("mac-studio") };

/** The answer sentence under the H1 of a national page: what is in stock now, what is sold, how often it is checked. */
export function gearIntro(key: GearKey, name: string, inStock: number, stores: number, w: GearWhere = US_WHERE): string {
  const now = inStock === 0
    ? `No Apple Store ${w.inName} lists the ${name} for pickup right now.`
    : `${inStock} of ${stores} Apple Stores ${w.inName} list the ${name} for pickup right now.`;
  return `${now} ${gearCopy(key, w).lineup} ${GEAR_CHECKS}`;
}

/** The chip rows of a product page: a display has a style and a finish, not a storage and a colour. */
export const GEAR_FACETS = { storage: "Style", color: "Finish" };
/** The same two words on the French pages of Canada (the one native-language tree of a country that sells the HomeView). */
export const GEAR_FACETS_FR = { storage: "Modèle", color: "Finition" };
/** The Mac Studio's first choice is its chip (its one finish has no row). */
export const MAC_STUDIO_FACETS = { storage: "Chip", color: "Finish" };

/** Under "How fast it sells out": what a listing time is. */
export const GEAR_LISTING_TIME = `A listing time is how long Apple's pickup page showed the configuration as available, bounded by two of our checks (${SPEED.checkSec} seconds apart, ${SPEED.fastSec} at a store on a paid alert); it is not how many were sold or how fast you must be.`;

/**
 * What the product costs with the place's tax, for a page of a US state or a Canadian province and anything inside it
 * (English pages; the two countries whose Apple prices are before tax). `fmt` prints an amount in the country's
 * currency. Rates: sales-tax.ts (Tax Foundation, January 1, 2026) and country-tax.ts (Canada Revenue Agency); null
 * where the region has no rate on file.
 */
export function gearTaxFact(name: string, cc: string, region: string | undefined, price: number, fmt: (amount: number) => string, tiers: { label: string; price: number }[] = []): string | null {
  if (!region) return null;
  // A page of several prices (the Mac Studio's two chips): one sentence with each amount, named.
  if (tiers.length > 1) {
    const each = (amount: (price: number) => number | null) => {
      const parts = tiers.map((t) => { const v = amount(t.price); return v == null ? null : `${fmt(v)} (${t.label})`; });
      return parts.some((p) => p == null) ? null : `${parts.slice(0, -1).join(", ")} or ${parts[parts.length - 1]}`;
    };
    if (cc === "us") {
      const t = SALES_TAX[region];
      if (!t) return null;
      const list = each((p) => (t.combined === 0 ? p : withTax(p, region)?.total ?? null));
      if (!list) return null;
      return t.combined === 0
        ? `${region} has no sales tax: the ${name} costs ${list} at pickup there, the same as on apple.com.`
        : `With ${region}'s average combined sales tax of ${t.combined}% (state plus local), the ${name} comes to about ${list} at pickup; the exact rate is the one where the store is.`;
    }
    if (cc === "ca") {
      const t = CA_PROVINCE_TAX[region];
      const list = each((p) => withProvinceTax(p, region)?.total ?? null);
      if (!t || !list) return null;
      return `With ${region}'s ${t.label} of ${t.total}%, the ${name} comes to about ${list} at pickup.`;
    }
    return null;
  }
  if (cc === "us") {
    const t = SALES_TAX[region];
    const w = withTax(price, region);
    if (!t || !w) return null;
    return t.combined === 0
      ? `${region} has no sales tax: the ${name} costs ${fmt(price)} at pickup there, the same as on apple.com.`
      : `With ${region}'s average combined sales tax of ${t.combined}% (state plus local), the ${name} comes to about ${fmt(w.total)} at pickup; the exact rate is the one where the store is.`;
  }
  if (cc === "ca") {
    const t = CA_PROVINCE_TAX[region];
    const w = withProvinceTax(price, region);
    if (!t || !w) return null;
    return `With ${region}'s ${t.label} of ${t.total}%, the ${name} comes to about ${fmt(w.total)} at pickup.`;
  }
  return null;
}
