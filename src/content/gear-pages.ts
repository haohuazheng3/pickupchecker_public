/**
 * Copy for the pages of the other tracked products (Apple HomeView, Apple TV 4K): the US tree only, so English
 * only. Product facts are Apple's own pages as read on 2026-12-06 (apple.com/shop/buy-home/apple-homeview and
 * apple.com/shop/buy-tv/apple-tv-4k); the checking rhythm is the poller's (stock/sweep.ts buildGearTasks: every
 * store about once a minute, a store a paid alert points at on the 5-second fast lane).
 */
import type { GearKey } from "@/lib/apple/catalog-core";

/** One line under "Checked … ago" on every page of these products. */
export const GEAR_CHECKS = "Every store is checked about once a minute; a store on a paid alert, every 5 seconds.";

export interface GearCopy {
  /** What Apple sells, in one sentence. */
  lineup: string;
  /** "By style and finish": the heading over the configuration grid. */
  gridTitle: string;
  faq: { q: string; a: string }[];
}

export const GEAR_COPY: Record<GearKey, GearCopy> = {
  homeview: {
    lineup: "Apple sells it as a tabletop display in four finishes (Silver, Space Gray, Starlight, Rose Pink) and a wall-mounted one in two (Silver, Space Gray), $299 each.",
    gridTitle: "By style and finish",
    faq: [
      { q: "Which Apple HomeView versions are tracked?", a: "All six that Apple sells in the US: the tabletop display in Silver, Space Gray, Starlight and Rose Pink, and the wall-mounted one in Silver and Space Gray, $299 each." },
      { q: "How often is Apple HomeView stock checked?", a: "Every US Apple Store about once a minute. A store that a paid alert points at is checked every 5 seconds, the same as for an iPhone alert." },
      { q: "Can I get an alert when an Apple HomeView is back in stock?", a: "Yes. Pick the version and your stores in the alert setup on this page, and a push goes out seconds after one of them lists it again. Alerts are part of the paid plans; an Apple HomeView alert counts toward your plan like an iPhone one." },
    ],
  },
  "apple-tv-4k": {
    lineup: "The current Apple TV 4K (4th generation) comes in one configuration: 128GB, $299.",
    gridTitle: "Configurations",
    faq: [
      { q: "Which Apple TV 4K is tracked?", a: "The current one: the 4th generation with 128GB of storage, $299 (Apple part MLFF4LL/A). Earlier generations are not tracked." },
      { q: "How often is Apple TV 4K stock checked?", a: "Every US Apple Store about once a minute. A store that a paid alert points at is checked every 5 seconds, the same as for an iPhone alert." },
      { q: "Can I get an alert when the Apple TV 4K is back in stock?", a: "Yes. Pick your stores in the alert setup on this page, and a push goes out seconds after one of them lists it again. Alerts are part of the paid plans; an Apple TV 4K alert counts toward your plan like an iPhone one." },
    ],
  },
};

/** The answer sentence under the H1 of a national page: what is in stock now, what is sold, how often it is checked. */
export function gearIntro(key: GearKey, name: string, inStock: number, stores: number): string {
  const now = inStock === 0
    ? `No US Apple Store lists the ${name} for pickup right now.`
    : `${inStock} of ${stores} US Apple Stores list the ${name} for pickup right now.`;
  return `${now} ${GEAR_COPY[key].lineup} ${GEAR_CHECKS}`;
}

/** The chip rows of a product page: a display has a style and a finish, not a storage and a colour. */
export const GEAR_FACETS = { storage: "Style", color: "Finish" };

/** Under "How fast it sells out": what a listing time is, at this lane's spacing. */
export const GEAR_LISTING_TIME = "A listing time is how long Apple's pickup page showed the configuration as available, bounded by two of our checks, which for these products are about a minute apart; it is not how many were sold or how fast you must be.";

/**
 * The alert setup's speed line once a HomeView or an Apple TV is among the choices: the phones' line adds "every
 * store every 15 s", which is not these products' rhythm. What it keeps is true of both.
 */
export const gearSpeedLine = (fastSec: number, pushSec: number) => `Your stores are checked every ${fastSec} s, with a push about ${pushSec} s after a restock is confirmed.`;
