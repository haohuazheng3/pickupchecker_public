/**
 * The question pages of the other tracked products (Apple HomeView, Apple TV 4K, Mac Studio): the same set of
 * questions the iPhone Duo has a page for (its two guides included), one page per product and question, all drawn by one template
 * (components/pages/GearQuestionPage.tsx) from the product's own live rows. English only.
 *
 * The restock-times page and "which version restocks most" also exist per country that sells the product
 * (/{cc}/{slug}, the English tree), as the Duo's two do; the others are US pages. "Which version restocks most" needs
 * more than one version, so the Apple HomeView (six) and the Mac Studio (two chips) have it and the Apple TV 4K does
 * not. The restock-times pages of places, of single versions and of the countries' own languages are a second
 * family: lib/content/gearTimesPlaces.ts.
 */
import { GEAR, type GearKey } from "@/lib/apple/catalog-core";

export type GearQuestionKind = "restock-times" | "back-in-stock" | "stock-checker" | "stock-alerts" | "near-me" | "where-to-buy" | "sell-out-times" | "restocks-most" | "how-to-grab" | "alert-app";

export interface GearQuestion {
  key: GearKey;
  kind: GearQuestionKind;
  /** The path segment: "apple-homeview-restock-times". */
  slug: string;
  /** <title>, without the site name (≤ 60 characters). */
  title: string;
  /** The question the page answers, as its H1. */
  h1: string;
  /** The link text other pages use for it. */
  label: string;
}

/** What "which version restocks most" is called per product: the title's tail names the versions it compares. */
export const RESTOCKS_MOST_TAIL: Partial<Record<GearKey, string>> = { homeview: "All 6 Versions", "mac-studio": "M5 Max vs M5 Ultra" };

/** "a Mac Studio", "an Apple TV 4K". */
const art = (n: string) => (/^[aeiou]/i.test(n) ? "an" : "a");

const KINDS: { kind: GearQuestionKind; slug: (base: string) => string; title: (n: string, key: GearKey) => string; h1: (n: string, key: GearKey) => string; label: (n: string) => string; only?: GearKey[] }[] = [
  { kind: "restock-times", slug: (b) => `${b}-restock-times`, title: (n) => `When Does Apple Restock the ${n}? Hour by Hour`, h1: (n) => `When does Apple restock the ${n}?`, label: (n) => `When Apple restocks the ${n}` },
  { kind: "back-in-stock", slug: (b) => `${b}-back-in-stock`, title: (n) => `Is the ${n} Back in Stock? Apple Stores, Live`, h1: (n) => `Is the ${n} back in stock right now?`, label: (n) => `Is the ${n} back in stock?` },
  { kind: "stock-checker", slug: (b) => `${b}-stock-checker`, title: (n) => `${n} Stock Checker: Every Apple Store, Live`, h1: (n) => `${n} stock checker: which Apple Stores have it right now?`, label: (n) => `${n} stock checker` },
  { kind: "stock-alerts", slug: (b) => `${b}-stock-alerts`, title: (n) => `${n} Stock Alerts: A Push When a Store Restocks`, h1: (n) => `How do I get an alert when the ${n} is back in stock?`, label: (n) => `${n} stock alerts` },
  { kind: "near-me", slug: (b) => `${b}-near-me`, title: (n) => `${n} in Stock Near Me: Apple Stores With It Now`, h1: (n) => `Which Apple Stores have the ${n} in stock near me right now?`, label: (n) => `${n} near me` },
  { kind: "where-to-buy", slug: (b) => `where-to-buy-${b}`, title: (n) => `Where to Buy the ${n} Today: Stores With Stock`, h1: (n) => `Where can I buy the ${n} today?`, label: (n) => `Where to buy the ${n}` },
  { kind: "sell-out-times", slug: (b) => `${b}-sell-out-times`, title: (n) => `How Fast Does the ${n} Sell Out? Timed`, h1: (n) => `How fast does the ${n} sell out at Apple Stores?`, label: (n) => `How fast the ${n} sells out` },
  {
    kind: "restocks-most", slug: (b) => `which-${b}-restocks-most`,
    title: (n, key) => `Which ${n} Restocks Most? ${RESTOCKS_MOST_TAIL[key]}`,
    h1: (n, key) => (key === "mac-studio" ? `Which ${n} restocks most and stays in stock longest: M5 Max or M5 Ultra?` : `Which ${n} version restocks most and stays in stock longest?`),
    label: (n) => `Which ${n} restocks most`, only: ["homeview", "mac-studio"],
  },
  // The Duo's two guides, for each product (2026-12-12, owner: "补齐全部"): what to set up before a restock and what to
  // do in the minute it lasts, and whether an app can tell you (the Duo's /how-to-grab-an-iphone-duo-restock and
  // /iphone-duo-restock-alert-app). US pages, like every question here but restock times and "which restocks most".
  { kind: "how-to-grab", slug: (b) => `how-to-grab-${art(b)}-${b}-restock`, title: (n) => `How to Grab ${art(n)} ${n} Restock Before It Sells Out`, h1: (n) => `How do I grab ${art(n)} ${n} restock before it sells out?`, label: (n) => `How to grab ${art(n)} ${n} restock` },
  { kind: "alert-app", slug: (b) => `${b}-restock-alert-app`, title: (n) => `${n} Restock Alert App: A Push When a Store Has It`, h1: (n) => `Is there an app that alerts me when the ${n} is back in stock?`, label: (n) => `${n} restock alert app` },
];

export const GEAR_QUESTIONS: GearQuestion[] = GEAR.flatMap((g) =>
  KINDS.filter((k) => !k.only || k.only.includes(g.key)).map((k) => ({ key: g.key, kind: k.kind, slug: k.slug(g.slug), title: k.title(g.name, g.key), h1: k.h1(g.name, g.key), label: k.label(g.name) })),
);

/** Top-level slugs (seo/routes.ts TOP_LEVEL, the sitemap, llms.txt). */
export const GEAR_QUESTION_SLUGS: string[] = GEAR_QUESTIONS.map((q) => q.slug);

/** The ones that also exist under a country prefix: /{cc}/apple-tv-4k-restock-times, /{cc}/which-apple-homeview-restocks-most. */
export const GEAR_COUNTRY_QUESTION_SLUGS: string[] = GEAR_QUESTIONS.filter((q) => q.kind === "restock-times" || q.kind === "restocks-most").map((q) => q.slug);

export function gearQuestion(slug: string): GearQuestion | undefined {
  return GEAR_QUESTIONS.find((q) => q.slug === slug);
}

export function gearQuestionOf(key: GearKey, kind: GearQuestionKind): GearQuestion | undefined {
  return GEAR_QUESTIONS.find((q) => q.key === key && q.kind === kind);
}

/** A product's question pages, in the order they are linked. */
export function gearQuestionsOf(key: GearKey): GearQuestion[] {
  return GEAR_QUESTIONS.filter((q) => q.key === key);
}

/**
 * The first day each product's stores were checked (UTC): the Apple HomeView and the Apple TV 4K in the US on
 * 2026-12-06 and in every other country on 2026-12-07; the Mac Studio in every country on 2026-12-12.
 */
export const GEAR_SINCE_US = "2026-12-06";
export const GEAR_SINCE_INTL = "2026-12-07";
export const MAC_STUDIO_SINCE = "2026-12-12";
export function gearSince(cc: string, key?: string): string {
  if (key === "mac-studio") return MAC_STUDIO_SINCE;
  return cc === "us" ? GEAR_SINCE_US : GEAR_SINCE_INTL;
}
