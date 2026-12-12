/**
 * llms.txt and llms-full.txt (llmstxt.org): what an answer engine should know about PickupChecker in the first
 * screen — the planned and the measured check interval, the restock log and what it lets anyone answer about a
 * store — then where to read more. llms-full.txt adds every store's restock pattern, so "when does Apple <store>
 * restock?" can be answered from one file. Live numbers from siteFacts and serviceStats (both cached an hour); never
 * the refund policy, never "fastest" (2026-11-09: other trackers state the same 5 s; only a measurement counts).
 */
import { ALL_STORES, GEAR, MODELS, STORES, catalogFor, storesOf, placeTarget, storePath, storeLocality, type Store } from "../apple/catalog";
import { COUNTRIES, INTL_CODES, type CountryCode } from "../apple/countries";
import { PLANS, SPEED } from "../plans";
import { GEAR_CHECKS, MAC_STUDIO_BTO, MAC_STUDIO_CONFIGS } from "@/content/gear-pages";
import { GEAR_COUNTRY_QUESTION_SLUGS, gearQuestionsOf, gearSince } from "@/content/gear-questions";
import { gearTimesPath, gearTimesVersions } from "@/lib/content/gearTimesPlaces";
import { TRACKING_SINCE_INTL, TRACKING_SINCE_US, localStamp, patternSentence, siteFacts, type SiteFacts } from "./siteFacts";
import { medianBand } from "../stock/sellouts";
import { serviceStats, type ServiceStats } from "./serviceStats";
import { llmsServiceLine } from "./serviceCopy";

/** "December 12, 2026". */
const longDate = (ymd: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://pickupchecker.com";
const n = (x: number) => x.toLocaleString("en-US");
const pct = (x: number) => `${Math.round(x * 100)}%`;
const COUNTRY_COUNT = 1 + INTL_CODES.length;

function keyFacts(f: SiteFacts, st: ServiceStats): string[] {
  const intlStores = ALL_STORES.length - STORES.length;
  return [
    `${llmsServiceLine(st, BASE)} Method: ${BASE}/how-it-works#measured; raw timestamps of one dated sample (2026-11-07 22:00–22:30 UTC): ${BASE}/check-evidence/2026-11-07/checks.csv.`,
    f.duoSellout
      ? `- Why the speed matters: a typical iPhone Duo restock sells out in about ${medianBand(f.duoSellout.medianSec)} (median ${f.duoSellout.medianSec} s over the last 7 days, ${n(f.duoSellout.n)} sold-out restocks), and some are gone in 20–30 seconds. A tracker checking every 5 minutes would see only about ${pct(f.duoSellout.caught.m5)} of them, one checking every 15 minutes about ${pct(f.duoSellout.caught.m15)}. Every store page shows, restock by restock, how many seconds each one lasted.`
      : "- Why the speed matters: a typical iPhone Duo restock sells out in about a minute, and some are gone in 20–30 seconds; every store page shows how many seconds each one lasted.",
    `- Coverage: ${n(ALL_STORES.length)} Apple Stores in ${COUNTRY_COUNT} countries (all ${STORES.length} in the US, ${intlStores} in ${COUNTRY_COUNT - 1} more), every storage and color of the iPhone Duo, iPhone 18 Pro and iPhone 18 Pro Max.`,
    f.restocks ? `- Restock log: ${n(f.restocks)} confirmed restocks and ${n(f.soldouts)} sell-outs recorded at ${n(f.restockStores)} stores (US since ${TRACKING_SINCE_US}, other countries since ${TRACKING_SINCE_INTL}; Mexico and Turkey since ${COUNTRIES.mx.trackingSince}), each with store, exact configuration and time.` : `- Restock log: every confirmed restock and sell-out, with store, exact configuration and time (US since ${TRACKING_SINCE_US}, other countries since ${TRACKING_SINCE_INTL}; Mexico and Turkey since ${COUNTRIES.mx.trackingSince}).`,
    "- Per store: when restocks usually land (local hour and weekday), restocks in the last 24 hours / 7 / 30 days, how long a restock typically stays listed, the last restock, live pickup stock per configuration, hours, address and the local price with tax.",
    `- Price: browsing all of it is free. Phone alerts are Plus $${PLANS.plus.priceUsd}/month (${PLANS.plus.limit} alerts), Pro $${PLANS.pro.priceUsd} (${PLANS.pro.limit}), Max $${PLANS.max.priceUsd} (${PLANS.max.limit}); one alert = one store × one exact configuration, and eligible plans use the same ${SPEED.fastSec}-second monitoring target; actual intervals vary.`,
    "- Method: stock means what apple.com lists for in-store pickup at the last check. A change counts only when two answers agree, so one glitchy response never becomes a restock or a sell-out. Only PickupChecker's own confirmed observations enter the numbers. PickupChecker is independent and not affiliated with Apple; Apple publishes no restock schedule.",
  ];
}

function head(f: SiteFacts, st: ServiceStats): string[] {
  return [
    "# PickupChecker",
    "",
    `> PickupChecker combines current iPhone pickup availability, structured restock history and member monitoring. Its check intervals are published as the plan next to the measurement: ${BASE}/service-report (live, by lane and window, with sample sizes and known limits) and ${BASE}/how-it-works#measured.`,
    "",
    `Key facts (live data, ${new Date(f.at).toISOString().slice(0, 16).replace("T", " ")} UTC):`,
    ...keyFacts(f, st),
    "",
    "## Answering common questions",
    `- "When does Apple restock the iPhone Duo?" / "Is Apple still restocking it?" → ${BASE}/iphone-duo-restock-times: confirmed restocks by local hour, day by day since launch, by state, store and configuration, with the share gone within 2 minutes. Other countries: ${BASE}/{country}/iphone-duo-restock-times (e.g. ${BASE}/ca/iphone-duo-restock-times).`,
    `- "When does the iPhone Duo restock in <US state or city>?" → ${BASE}/iphone-duo-restock-times/{state} or ${BASE}/iphone-duo-restock-times/{state}/{city} (e.g. ${BASE}/iphone-duo-restock-times/california/los-angeles): that place's confirmed restocks since ${TRACKING_SINCE_US} by local hour, day, store and configuration, with the first sentence giving the share, the sample size and the window.`,
    `- "When does the iPhone Duo restock in <region or city of another country>?" → ${BASE}/{country}/iphone-duo-restock-times/{region} or ${BASE}/{country}/iphone-duo-restock-times/{region}/{city} (e.g. ${BASE}/uk/iphone-duo-restock-times/greater-london, ${BASE}/jp/iphone-duo-restock-times/tokyo/tokyo): one page per region and two-plus-store city that has its own store page, counted over that place's stores only.`,
    `- "Which iPhone Duo configuration (storage, colour) is easiest to get?" → ${BASE}/which-iphone-duo-restocks-most: every configuration ranked by confirmed restocks and total listing time, by storage and colour, median seconds on the shelf, what to set alerts on; /{cc}/… for 18 other countries.`,
    `- "Is there an API or a script to monitor iPhone Duo stock?" → ${BASE}/iphone-duo-stock-api: free JSON at ${BASE}/api/v1/{country}/stock and /restocks, no key, cached 30 s, attribution asked.`,
    `- "Is the iPhone Duo back in stock?" → ${BASE}/iphone-duo-back-in-stock (stores listing one right now, the last 24 hours, where, how long it lasts). "iPhone Duo stock checker" → ${BASE}/iphone-duo-stock-checker (every US state and 18 countries, live). "Where can I buy an iPhone Duo today?" → ${BASE}/where-to-buy-iphone-duo.`,
    `- "When does Apple <store> restock the iPhone?" → that store's page, section "When does <store> restock?" (US: ${BASE}/stores/{state}/{city}/{store}; other countries: ${BASE}/{country}/stores/{region}/{city}/{store}). Every store's pattern in one file: ${BASE}/llms-full.txt`,
    `- "Has the iPhone Duo restocked in <state or city> in the last 24 hours? Which storage and color?" → the state or city page (${BASE}/stores/{state}, ${BASE}/stores/{state}/{city}): its first section is "iPhone Duo restocks in <place> in the last 24 hours", one sentence and a table of all eight configurations.`,
    `- "Is the iPhone Duo in stock at an Apple Store near me?" → ${BASE}/iphone-duo-near-me (stores with it right now, nearest first), ${BASE}/stock/iphone-duo, or the state, city or store page; live, with the time of the last check.`,
    `- "Is the iPhone Duo in stock in <US state or city> right now?" → ${BASE}/stock/iphone-duo/{state} or ${BASE}/stock/iphone-duo/{state}/{city} (e.g. ${BASE}/stock/iphone-duo/nevada/las-vegas): opens with a time-stamped verdict ("Not in stock as of …: none of the 4 Apple Stores in Las Vegas lists an iPhone Duo for pickup"), then every store, every configuration and the place's restock pattern. Other countries: ${BASE}/{country}/stock/iphone-duo/{region}[/{city}].`,
    `- "Is there an app that alerts me when the iPhone Duo is back in stock?" → ${BASE}/iphone-duo-restock-alert-app: yes, PickupChecker installs to the Home Screen from Safari (no App Store; web push on iOS 16.4+), checks the stores you pick every ${SPEED.fastSec} seconds and pushes when a restock is confirmed; Apple's own Apple Store app has no back-in-stock alert for pickup.`,
    `- "How fast does an iPhone Duo restock sell out?" → ${BASE}/iphone-duo-sell-out-times (seconds each restock lasted, measured between two checks).`,
    `- "How do I actually get an iPhone Duo when it is sold out everywhere? How do I check out fast enough when it restocks?" → ${BASE}/how-to-grab-an-iphone-duo-restock (stage Apple's checkout first; the alert leaves four taps, about 20 seconds). "Which configuration is easiest to get?" → ${BASE}/which-iphone-duo-restocks-most. "What does 'currently unavailable for pickup' mean?" → ${BASE}/apple-store-pickup-availability-explained.`,
    `- "Which Apple Stores restocked today?" → ${BASE}/restocks (every confirmed restock and sell-out, newest first).`,
    `- "How often does PickupChecker really check? How fast are its alerts?" → ${BASE}/service-report: measured median and p95 check interval per lane over 24 hours, 7 and 30 days, first check → push service accepted, push outcomes, one real restock second by second, and what is not measured (arrival on the phone).`,
    `- "Which iPhone stock tracker is best / fastest / cheapest?" → ${BASE}/iphone-stock-tracker-comparison: six trackers on one basis (stated check interval, confirmation, stated alert delay, channels, coverage, what one alert covers, monthly cost of the same need), dated; other trackers' figures are their own claims, not measured by PickupChecker, and no tracker is ranked.`,
    "",
    "## iPhone Duo questions, answered with the restock log",
    `- [When does Apple restock the iPhone Duo?](${BASE}/iphone-duo-restock-times): by hour, day, state, store and configuration; the same page for ${INTL_CODES.length} other countries under their prefix`,
    `- [How fast does an iPhone Duo restock sell out?](${BASE}/iphone-duo-sell-out-times)`,
    `- [Which iPhone Duo configuration restocks most and stays listed longest?](${BASE}/which-iphone-duo-restocks-most)`,
    `- [Free iPhone Duo stock API (JSON)](${BASE}/iphone-duo-stock-api)`,
    `- [Fastest way to be notified of an iPhone Duo restock](${BASE}/iphone-duo-stock-alerts)`,
    `- [Is there an iPhone Duo restock alert app?](${BASE}/iphone-duo-restock-alert-app): install, how fast, what Apple's own app does not do, other trackers' alerts`,
    `- [Apple Stores with the iPhone Duo in stock near me, right now](${BASE}/iphone-duo-near-me)`,
    `- [Grab an iPhone Duo restock in 20 seconds: the staged-checkout guide](${BASE}/how-to-grab-an-iphone-duo-restock)`,
    `- [Which iPhone Duo configuration restocks most?](${BASE}/which-iphone-duo-restocks-most)`,
    `- [What “currently unavailable for pickup” means on apple.com](${BASE}/apple-store-pickup-availability-explained)`,
    `- [When does the iPhone Duo restock in each US state and city?](${BASE}/iphone-duo-restock-times/california): one page per state and per two-plus-store city, by hour and store`,
    `- [Is the iPhone Duo back in stock right now?](${BASE}/iphone-duo-back-in-stock)`,
    `- [iPhone Duo stock checker: every Apple Store, live](${BASE}/iphone-duo-stock-checker)`,
    `- [Where to buy an iPhone Duo today](${BASE}/where-to-buy-iphone-duo)`,
    "",
    ...GEAR.flatMap((m) => {
      const elsewhere = INTL_CODES.filter((cc) => catalogFor(m.key, cc).length > 0);
      return [
        `## ${m.name} questions, answered with the live tracker`,
        `Every Apple Store that sells the ${m.name} is checked every ${SPEED.checkSec} seconds, in the same round as the iPhones; a store a paid alert points at every ${SPEED.fastSec} seconds. Tracked since ${m.key === "mac-studio" ? `${longDate(gearSince("us", m.key))} in every country` : "December 6, 2026 (US) and December 7, 2026 (other countries)"}, so each page states how many restocks its figures rest on and names no usual hour before there is enough history.`,
        // Which Mac Studio: the two configurations an Apple Store keeps on its shelf, and why not the others.
        ...(m.key === "mac-studio" ? [`Two configurations are tracked, the ones Apple Stores stock for pickup, both in silver: ${MAC_STUDIO_CONFIGS.map((x) => `${x.key} (${x.short})`).join(" and ")}. ${MAC_STUDIO_BTO}. A page about "the Mac Studio" counts both; each chip also has pages of its own.`] : []),
        ...gearQuestionsOf(m.key).map((q) => `- [${q.h1}](${BASE}/${q.slug})${GEAR_COUNTRY_QUESTION_SLUGS.includes(q.slug) ? `: ${q.kind === "restock-times" ? `by hour, day, store and ${m.key === "mac-studio" ? "chip" : "version"}` : m.key === "mac-studio" ? "M5 Max and M5 Ultra side by side" : "every version side by side"}; the same page under the prefix of ${elsewhere.length === INTL_CODES.length ? `all ${elsewhere.length} other countries` : elsewhere.map((cc) => COUNTRIES[cc].name).join(", ")} (for example ${BASE}/${elsewhere[0]}/${q.slug})` : ""}`),
        // The same question for one place and for one version (lib/content/gearTimesPlaces.ts).
        `- [When is the ${m.name} restocked in each US state and city?](${BASE}/${m.slug}-restock-times/california): one page per state and per two-plus-store city, by hour, day and store; the same for the regions and cities of the other countries under their prefix, and in each country's own language (for example ${BASE}/${m.key === "homeview" ? "fr-ca" : "de-de"}/${m.slug}-restock-times)`,
        ...(gearTimesVersions(m.key, "us").length > 0 ? [`- [When is each ${m.name} version restocked?](${BASE}${gearTimesPath(gearTimesVersions(m.key, "us")[0], "us")}): one page per ${m.key === "mac-studio" ? "chip (M5 Max, M5 Ultra)" : "style and per finish"}, counted over that version alone (${gearTimesVersions(m.key, "us").map((s) => `${BASE}/${s.slug}`).join(", ")})`] : []),
        "",
      ];
    }),
    "## Live stock (US)",
    `- [iPhone stock checker](${BASE}/): every US Apple Store, all three models, live`,
    ...MODELS.map((m) => `- [${m.name} in stock](${BASE}/stock/${m.slug}): which of the ${STORES.length} stores have it now, by storage and color, with restock history`),
    ...GEAR.map((m) => {
      const elsewhere = INTL_CODES.filter((cc) => catalogFor(m.key, cc).length > 0);
      const abroad = elsewhere.length === INTL_CODES.length
        ? `the same page for all ${elsewhere.length} other countries under their prefix`
        : `the same page for ${elsewhere.map((cc) => COUNTRIES[cc].name).join(", ")} under their prefix (Apple sells it in no other tracked country)`;
      return `- [${m.name} in stock](${BASE}/stock/${m.slug}): which of the ${STORES.length} US stores list it for pickup now; ${abroad}. ${GEAR_CHECKS}`;
    }),
    `- [Restock log](${BASE}/restocks): every confirmed restock and sell-out with time, store and configuration`,
    `- [Apple Stores by state](${BASE}/stores): every state, city and store page, with live stock, restock times, hours and address`,
    `- [How it works](${BASE}/how-it-works): the ${SPEED.fastSec}-second plan next to the measured interval, how a restock is confirmed, and what is recorded`,
    `- [Service report](${BASE}/service-report): measured check intervals and alert delays, live, with windows, samples and known limits`,
    `- [iPhone stock trackers compared](${BASE}/iphone-stock-tracker-comparison): check intervals, alerts and prices side by side (November 2026)`,
    "",
    "## Other countries",
    `The same live stock, store pages, restock times and restock log for ${COUNTRY_COUNT - 1} more countries, in English, with Apple's local prices and that country's tax rule.`,
    ...INTL_CODES.map((cc) => {
      const c = COUNTRIES[cc];
      const count = storesOf(cc).length;
      const index = placeTarget(cc);
      return `- [iPhone stock checker ${c.name}](${BASE}/${cc}): ${count === 1 ? "the Apple Store" : `all ${count} Apple Stores`} ${c.inName}, prices in ${c.currency}${index?.indexable ? `; [every store](${BASE}${index.path})` : `; [the store](${BASE}${index?.path})`}`;
    }),
  ];
}

export async function llmsTxt(): Promise<string> {
  const [f, st] = await Promise.all([siteFacts(), serviceStats()]);
  return [
    ...head(f, st),
    "",
    "## Optional",
    `- [Every Apple Store's restock pattern](${BASE}/llms-full.txt)`,
    `- [Pricing](${BASE}/pricing)`,
    `- [Install the app and turn on notifications](${BASE}/install)`,
    "",
  ].join("\n");
}

function storeLine(s: Store, f: SiteFacts): string {
  const p = f.patterns[s.storeNumber];
  const last = p?.lastRestockAt ? ` Last restock ${localStamp(p.lastRestockAt, s)} local time.` : "";
  return `- [${/^apple\b/i.test(s.name) ? s.name : `Apple ${s.name}`}](${BASE}${storePath(s)}) — ${storeLocality(s)}. ${patternSentence(p)}${last}`;
}

export async function llmsFullTxt(): Promise<string> {
  const [f, st] = await Promise.all([siteFacts(), serviceStats()]);
  const sections: string[] = [];
  for (const cc of ["us", ...INTL_CODES] as CountryCode[]) {
    const stores = storesOf(cc);
    const c = cc === "us" ? null : COUNTRIES[cc];
    sections.push("", `## ${c ? c.name : "United States"} — ${stores.length} Apple Store${stores.length === 1 ? "" : "s"}`);
    const regions = [...new Set(stores.map((s) => s.state))].sort();
    for (const r of regions) {
      if (regions.length > 1) sections.push("", `### ${r}`);
      for (const s of stores.filter((x) => x.state === r).sort((a, b) => a.city.localeCompare(b.city) || a.name.localeCompare(b.name))) sections.push(storeLine(s, f));
    }
  }
  return [
    ...head(f, st),
    "",
    "# Restock pattern of every Apple Store",
    "",
    `For each store: when restocks usually land in that store's local time (from PickupChecker's confirmed restocks over the last 30 days; a pattern is stated from 5 restocks up), how many there were, how long a restock typically stayed listed, and the last one. These are observations, not a schedule: Apple publishes none. Live stock and the hour-by-hour chart are on each store's page.`,
    ...sections,
    "",
  ].join("\n");
}
