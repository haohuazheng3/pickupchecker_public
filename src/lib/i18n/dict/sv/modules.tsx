/**
 * Swedish strings: modules — the restock, store and stock modules. `label` arrives with its preposition
 * ("i Sverige", "på Apple Emporia", "här"); numbers arrive raw and are written Swedish style (12 345).
 * Check intervals are only ever 15 seconds (every store) and 5 seconds (stores with alerts).
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { n, pl } from "./util";

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `Ingen påfyllning och inget slutsålt har loggats ${label} de senaste ${days} dagarna – diagrammet fylls i från den första.`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `${pl(restocks, "påfyllning", "påfyllningar")} och ${n(soldouts)} slutsålda ${label} de senaste ${days} dagarna, på ${pl(activeDays, "dag", "olika dagar")}.`,
    busiest: (day: string, restocks: number) => <> Flest kom <b className="text-ink">{day}</b>: {n(restocks)}.</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}: ${pl(restocks, "påfyllning", "påfyllningar")}, ${n(soldouts)} slutsålda`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}: ${pl(restocks, "påfyllning", "påfyllningar")} · ${n(soldouts)} slutsålda`,
    legendRestocks: "påfyllningar",
    legendSoldouts: "slutsålda",
  },

  last24: {
    title: (label: string) => `Påfyllningar av iPhone Duo ${label} de senaste 24 timmarna`,
    asOf: (when: string) => `per ${when}`,
    localTime: (when: string) => `${when} lokal tid`,
    anAppleStore: "en Apple Store",
    unknown: "Antalet för de senaste 24 timmarna gick inte att läsa just nu; lagret live och påfyllningsloggen på sidan påverkas inte.",
    none: (label: string, asOf: string) => <><b className="text-ink">Ingen påfyllning av iPhone Duo {label} de senaste 24 timmarna</b> (per {asOf}).</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>De senaste 24 timmarna har iPhone Duo fyllts på <b className="text-ink">{pl(o.restocks, "gång", "gånger")} {o.one ? o.label : `i ${o.withStores} av ${o.allStores} Apple Store-butiker ${o.label}`}</b>; senast: <b className="text-ink">{o.config}</b>{o.store != null && <> på {o.store}</>}, {o.when} lokal tid.</>
    ),
    tileRestocks: "bekräftade påfyllningar · 24 tim",
    tileConfigsBack: "konfigurationer som kom tillbaka",
    tileStores: (configs: number, allConfigs: number) => `butiker med påfyllning${configs ? ` · ${configs} av ${allConfigs} konfigurationer` : ""}`,
    tileLatest: (config: string, store: string | null) => <>senast · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>senast före det · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "ingen tidigare påfyllning registrerad",
    caption: (label: string, asOf: string) => `Bekräftade påfyllningar av varje iPhone Duo-konfiguration ${label}, senaste 24 timmarna, per ${asOf}`,
    thConfig: "Konfiguration",
    thRestocks: "Påfyllningar",
    thStores: "Butiker",
    thLast: "Senaste påfyllning (lokal tid)",
    thNow: "I lager nu",
    ofStores: (k: number, total: number) => `${k} av ${total}`,
    noneIn24: "ingen på 24 tim",
    yes: "ja",
    no: "nej",
    countedTitle: "Så räknas påfyllningar",
    counted: "PickupCheckers egna kontroller av hämtning i butik på apple.com: varje butik var 15:e sekund, butikerna med bevakning var 5:e. En påfyllning loggas bara när två kontroller stämmer överens; första gången en butik ses räknas inte, och andra bevakningstjänsters rapporter blandas aldrig in.",
    alert: (label: string | null) => `Bevaka${label != null ? ` ${label}` : ""} → nästa på några sekunder`,
  },

  clock: {
    none: (label: string, days: number) => `Inga påfyllningar registrerade ${label} de senaste ${days} dagarna ännu.`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `${pl(total, "påfyllning", "påfyllningar")} ${label} de senaste ${days} dagarna${dates != null ? ` (på ${pl(dates, "dag", "dagar")})` : ""} – för få för att se ett mönster ännu.`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>{pl(total, "påfyllning", "påfyllningar")} {label} de senaste {days} dagarna. De flesta kommer runt <b className="text-ink">{hour}</b> lokal tid{day ? <>, och flest blir det på <b className="text-ink">{day}ar</b></> : null}.</>
    ),
    byHour: (zone: string) => `Per timme · ${zone}`,
    byWeekday: "Per veckodag",
    barReported: (k: number) => ` (+${k} rapporterade av andra bevakningstjänster)`,
    barReportedTitle: (bar: string, k: number) => `${bar}: ${k} rapporterade av andra bevakningstjänster`,
    legendOurs: "Bekräftat av PickupChecker",
  },

  feed: {
    empty: "Inga påfyllningar registrerade ännu.",
    available: "Tillgänglig",
    soldOut: "Slutsåld",
    soldOutAt: (time: ReactNode) => <>slutsåld {time}</>,
    since: (time: ReactNode) => <>sedan {time}</>,
    restockedAt: (time: ReactNode) => <>påfylld {time}</>,
    mapAria: (store: string) => `Visa ${store} på kartan`,
    map: "Karta",
    buyAria: (model: string, config: string) => `Köp ${model} ${config} på apple.com`,
    buy: "Köp på apple.com",
  },

  byConfig: {
    empty: (label: string, days: number) => `Ingen konfiguration har fyllts på ${label} de senaste ${days} dagarna, så det finns ingen topplista ännu.`,
    intro: (label: string, days: number) => `Konfigurationerna som kom tillbaka ${label} de senaste ${days} dagarna, de vanligaste först.`,
    times: (k: number) => `${k}×`,
    alert: "Bevaka",
  },

  sellout: {
    typical: (label: string, band: string) => `En typisk påfyllning av iPhone Duo ${label} var slutsåld efter ungefär ${band}.`,
    half: (label: string, duration: string) => `Hälften av påfyllningarna ${label} var slutsålda inom ${duration}.`,
    none: (label: string, days: number) => `Ingen påfyllning ${label} har tagit slut de senaste ${days} dagarna ännu.`,
    whatDuo: "iPhone Duo",
    whatAll: "alla iPhone",
    definition: "Tiden ute är hur länge Apples sida för hämtning visade konfigurationen som tillgänglig, avgränsad av två av våra kontroller; den säger inte hur många telefoner som såldes eller hur snabb du måste vara.",
    tileHalf: (what: string) => <>hälften slut inom · {what}</>,
    tileWithin30: "slut inom 30 s",
    tileWithin60: "slut inom 1 min",
    tileFastest: (k: number, days: number) => <>snabbast · {pl(k, "slutsåld påfyllning", "slutsålda påfyllningar")}, {days} d</>,
    caption: (days: number) => `Per iPhone, senaste ${days} dagarna`,
    thIphone: "iPhone",
    thSoldOut: "Slutsålda",
    thHalf: "Hälften slut inom",
    thWithin30: "≤ 30 s",
    thWithin60: "≤ 1 min",
    thFastest: "Snabbast",
    each: "Påfyllning för påfyllning",
    barNote: (full: string) => `stapel = sekunder i lager · full vid ${full}`,
    stillListed: (duration: string) => `fortfarande i lager · ${duration}`,
    approx: (range: string) => `≈ ${range}`,
    measuredTitle: "Så mäts det",
    measured: (estimated: boolean) =>
      `”Slutsåld på 45–60 s” betyder att konfigurationen fortfarande fanns kvar vid vår kontroll 45 sekunder efter att vi först såg den och var borta vid kontrollen 60 sekunder efter. Butiker med bevakning kollas var 5:e sekund, alla andra var 15:e, och det är bredden på varje intervall${estimated ? "; ≈ markerar påfyllningar från innan vi sparade den senaste kontrollen, och där är 15-sekundersvarvet gränsen i stället" : ""}. Något som ligger ute kortare än en kontroll kan komma och gå mellan två av dem, så den verkliga andelen som tar slut inom 30 sekunder är högre än den som visas.`,
  },

  configTable: {
    title: "Alla konfigurationer i den här butiken",
    titleAt: (store: string) => `Alla konfigurationer på ${store}`,
    lookupOff: (hasRows: boolean) => `Apple erbjuder just nu ingen koll av hämtning i butik för den här butiken${hasRows ? " (de senaste svaren den gav visas nedan)" : ""}`,
    tracked: (k: number) => `${k} konfigurationer bevakas`,
    firstSweep: "Första kontrollen pågår – status visas inom en minut",
    inStock: (k: number, total: number) => `${k} av ${total} i lager`,
    available: "Tillgänglig",
    unavailable: "Inte tillgänglig",
    noLookup: "ingen koll av hämtning",
    notChecked: "inte kollad än",
    since: (ago: ReactNode) => <>sedan {ago}</>,
    lastAvailable: (ago: ReactNode) => <>senast tillgänglig {ago}</>,
    neverHere: "aldrig sedd i lager här",
    buy: "Köp",
    alertAria: (model: string, config: string, store: string) => `Bevaka ${model} ${config} på ${store}`,
    alert: "Bevaka →",
  },

  matrix: {
    store: "Butik",
    checked: "Kollad",
    cellTitle: (model: string, k: number, total: number) => `${model}: ${k} av ${total} konfigurationer tillgängliga`,
  },

  nearby: {
    duo: (short: string, k: number) => `${short} · ${k}`,
    noDuo: (short: string) => `ingen ${short}`,
  },

  stockByModel: {
    availableNow: (k: number, total: number) => `${k} av ${total} konfigurationer tillgängliga nu`,
    noneNow: (total: number) => `ingen av ${total} konfigurationer just nu`,
    lookupOff: "Apple erbjuder just nu ingen koll av hämtning här",
    notChecked: "inte kollad än",
    more: (k: number) => `+${k}`,
    checked: (ago: ReactNode) => <>kollad {ago}</>,
    alert: "Bevaka →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>Kollad {ago} · var 15:e sekund, var 5:e med bevakning</>,
    map: "Visa på kartan",
    alert: "Bevaka här",
    alsoIn: (region: string) => `Också i ${region}`,
    acrossLine: "Närmaste butikerna på andra sidan delstatsgränsen",
    elsewhere: "Närmaste butikerna på andra håll",
  },

  hours: {
    title: "Öppettider",
    local: (zone: string) => `Lokal tid · ${zone}`,
    today: (hours: string, week: string) => ` · idag ${hours} · ${week}`,
    directions: "Vägbeskrivning",
    applePage: "Butikssidan på apple.com",
    liveMap: "Livekarta",
    storePage: "Butikssida",
    closed: "Stängt",
    everyDay: (hours: string) => `Alla dagar ${hours}`,
    openNow: (closes: string) => `Öppet nu · stänger kl. ${closes}`,
    opensAt: (opens: string) => `Öppnar kl. ${opens}`,
    closedToday: (next: string | null) => (next ? `Stängt idag · öppnar ${next}` : "Stängt idag"),
    closedNow: (next: string | null) => (next ? `Stängt nu · öppnar ${next}` : "Stängt nu"),
    nextOpen: (day: string | null, time: string) => `${day ?? "i morgon"} kl. ${time}`,
  },

  liveStats: {
    inStock: "I lager nu",
    storesWith: "Butiker med lager",
    lastCheck: "Senaste kontroll",
    none: "—",
  },

  board: {
    summary: (k: number, stores: number, short: string) => `${k} av ${stores} butiker har ${short} i lager`,
    lastCheck: (ago: ReactNode) => <>Senaste kontroll {ago}</>,
    firstSweep: "Första kontrollen pågår.",
    noneListed: (model: string, storage: string | null, color: string | null) => `Ingen butik har ${model}${storage ? ` ${storage}` : ""}${color ? ` i ${color}` : ""} just nu.`,
    more: (k: number) => `+${k}`,
    seen: (ago: ReactNode) => <>Sedd {ago}</>,
    loading: "Laddar lager",
  },

  duoNow: {
    eyebrow: (label: string) => `iPhone Duo ${label} just nu`,
    /** Verdict sentences. `stamp` is the local time stamp; `list` the in-stock stores (storeItem), joined. */
    notNow: (o: { stamp: string; n: number; label: string }) => <><b className="text-ink">Inte i lager, per {o.stamp}</b>: {o.n === 1 ? `Apple Store-butiken ${o.label} har ingen iPhone Duo för hämtning.` : `ingen av de ${n(o.n)} Apple Store-butikerna ${o.label} har någon iPhone Duo för hämtning.`}</>,
    notNowOne: (o: { stamp: string; name: string }) => <><b className="text-ink">Inte i lager, per {o.stamp}</b>: {o.name} har ingen iPhone Duo-konfiguration för hämtning.</>,
    inStock: (o: { stamp: string; k: number; n: number; label: string; list: ReactNode }) => <><b className="text-ink">I lager, per {o.stamp}</b>: {n(o.k)} av {o.n === 1 ? "1 Apple Store-butik" : `${n(o.n)} Apple Store-butiker`} {o.label} har iPhone Duo för hämtning – {o.list}.</>,
    inStockOne: (o: { stamp: string; k: number; total: number; name: string; list: ReactNode }) => <><b className="text-ink">I lager, per {o.stamp}</b>: {o.name} har {n(o.k)} av {pl(o.total, "iPhone Duo-konfiguration", "iPhone Duo-konfigurationer")} för hämtning – {o.list}.</>,
    /** One in-stock store in the list: its link, how many configurations, and since when. */
    storeItem: (store: ReactNode, configs: number, ago: string | null) => <>{store} ({pl(configs, "konfiguration", "konfigurationer")}{ago ? `, upplagd ${ago}` : ""})</>,
    configItem: (config: string, ago: string | null) => <>{config}{ago ? ` (upplagd ${ago})` : ""}</>,
    lastIn: (o: { config: string; store: ReactNode | null; when: string; lasted: string | null }) => <>Senast i lager: <b className="text-ink">{o.config}</b>{o.store != null && <> på {o.store}</>}, {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label: string, since: string) => `Ingen bekräftad påfyllning av iPhone Duo ${label} sedan bevakningen började ${since}.`,
    others: (o: { pro: number; max: number; one: boolean; configs: number }) => (o.one ? `iPhone 18 Pro finns här i ${n(o.pro)} av ${n(o.configs)} konfigurationer, 18 Pro Max i ${n(o.max)}.` : `iPhone 18 Pro finns i ${n(o.pro)} av dem, 18 Pro Max i ${n(o.max)}.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>Per {o.stamp}: {o.name} svarade på vår kontroll inom den senaste minuten.</>
        : <>Per {o.stamp}: inget svar från {o.name} den senaste minuten – okänt, räknas inte som slutsålt.</>)
      : <>Per {o.stamp}: {n(o.fresh)} av {n(o.total)} butiker svarade inom den senaste minuten{o.stale > 0 ? `; ${n(o.stale)} utan aktuellt svar – okänt, räknas inte som slutsålt` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `${o.name} har inte svarat på någon kontroll ännu – okänt, räknas inte som slutsålt.`
      : `Ingen av de ${n(o.total)} butikerna har svarat på någon kontroll ännu – okänt, inget räknas som slutsålt.`),
    howCounted: (o) => {
      const base = "En påfyllning räknas först efter två svar som stämmer överens (första observationer räknas inte); hur länge den låg ute avgränsas av den sista kontrollen som fortfarande såg konfigurationen och den första som inte längre gjorde det. Kontroller är planerade var 5:e sekund i butiker med bevakning och var 15:e sekund i alla butiker";
      const lanes = [
        o.fast && `median ${o.fast.p50} i butiker med bevakning (p95 ${o.fast.p95}, ${n(o.fast.n)} intervall${o.fast.slow ? "; långsammare än planerat" : ""})`,
        o.round && `${o.round.p50} per hel runda (p95 ${o.round.p95}, ${n(o.round.n)} rundor${o.round.slow ? "; långsammare än planerat" : ""})`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}.`;
      const win = o.win.days ? `de senaste ${n(o.win.days)} dagarna` : o.win.hours && o.win.hours > 1 ? `de senaste ${n(o.win.hours)} timmarna` : "den senaste timmen";
      return `${base}; uppmätt ${win}: ${lanes.join(" och ")}.`;
    },
    howLink: "Så mäter vi →",
    sec: (v) => `${v} s`,
    technique: "PickupChecker frågar efter Apples tillgänglighet för hämtning i butik för varje Apple Store: var 5:e sekund i butiker med medlemmars bevakningar och var 15:e sekund i alla butiker. En påfyllning räknas först efter två svar som stämmer överens (första observationer räknas inte); hur länge den låg ute avgränsas av den sista kontrollen som fortfarande såg konfigurationen och den första som inte längre gjorde det.",
    /* Tiles */
    tShare: (range: string) => `av påfyllningarna ${range}`,
    tBusiest: (count: number) => `timmen med flest · ${pl(count, "påfyllning", "påfyllningar")}`,
    tHalf: "mediantid ute",
    tSince: (date: string) => `bekräftade påfyllningar sedan ${date}`,
    tToday: "i dag hittills",
    mostOften: (config: string, k: number, total: number) => `oftast ${config} (${n(k)} av ${n(total)})`,
    /** Swedish pages always say "lokal tid"; US zone names are only for English. */
    zone: (tz: string | null): string => { void tz; return "lokal tid"; },
    factsTitle: (label) => `Nyckeltal: iPhone Duo ${label}`,
    fN: (o) => <>PickupChecker har bekräftat <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "påfyllning" : "påfyllningar"} av iPhone Duo {o.one ? o.label : o.stores === 1 ? `i Apple Store-butiken ${o.label}` : `i de ${n(o.stores)} Apple Store-butikerna ${o.label}`} sedan {o.since}, på {o.days === 1 ? "en dag" : `${n(o.days)} olika dagar`}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> av de {n(o.n)} påfyllningarna av iPhone Duo {o.label} sedan {o.since} kom {o.range} {o.zone}; flest kom {o.busiest} ({pl(o.busiestN, "påfyllning", "påfyllningar")}).</>,
    fTooFew: (o) => `${pl(o.n, "bekräftad påfyllning", "bekräftade påfyllningar")} av iPhone Duo ${o.label} på ${pl(o.days, "dag", "dagar")} räcker inte för att ange en vanlig tid ännu; PickupChecker väntar på ${n(o.min)} påfyllningar på ${n(o.minDays)} olika dagar.`,
    fMedian: (o) => <>Mediantiden som en iPhone Duo {o.label} låg ute på Apples sida för hämtning var <b className="text-ink">cirka {o.median}</b> ({n(o.n)} uppmätta tillfällen sedan {o.since}).</>,
    fTop: (o) => <>Den iPhone Duo-konfiguration som fyllts på oftast {o.label} är <b className="text-ink">{o.config}</b>: {n(o.k)} av {n(o.n)} påfyllningar ({o.pct}) sedan {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>I dag ({o.date}, lokal tid) har PickupChecker hittills bekräftat <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "påfyllning" : "påfyllningar"} av iPhone Duo {o.label}.</>
      : <>I dag ({o.date}, lokal tid) har PickupChecker ännu inte bekräftat någon påfyllning av iPhone Duo {o.label}.</>),
    hourByHour: "Timme för timme, varje butik →",
    lastThree: (k: number, label: string) => (k === 1 ? `Den senaste påfyllningen av iPhone Duo ${label}` : `De senaste ${n(k)} påfyllningarna av iPhone Duo ${label}`),
    secs: (x: number) => `${n(x)} s`,
    mins: (x: number) => `${n(x)} min`,
    listedRange: (low: string, high: string) => `ute ${low}–${high}`,
    listedAbout: (x: string) => `ute cirka ${x}`,
    stillListed: (x: string) => `fortfarande ute (${x})`,
    ago: (x: string) => `för ${x} sedan`,
    alerts: (o: { sent: number; stores: number; total: number; days: number; label: string; one: boolean }) => (o.one
      ? `De senaste ${n(o.days)} dagarna skickade PickupChecker ${pl(o.sent, "bevakningsnotis", "bevakningsnotiser")} till medlemmar om påfyllningar av iPhone Duo ${o.label}.`
      : `De senaste ${n(o.days)} dagarna skickade PickupChecker ${pl(o.sent, "bevakningsnotis", "bevakningsnotiser")} till medlemmar om påfyllningar av iPhone Duo i ${n(o.stores)} av ${o.total === 1 ? "1 Apple Store-butik" : `${n(o.total)} Apple Store-butiker`} ${o.label}.`),
    alertMe: (label: string) => `Bevaka ${label}`,
    unknown: "Påfyllningsmönstret gick inte att läsa just nu; lagret live på sidan påverkas inte.",
    allModels: (o: { n: number; days: number; peak: string | null }) => `Alla tre iPhone-modeller: ${pl(o.n, "påfyllning", "påfyllningar")} på ${n(o.days)} dagar${o.peak ? `, flest runt ${o.peak}` : ""}.`,
  },

  /**
   * GearNow: duoNow with the product as a parameter (Apple HomeView, Apple TV 4K, Mac Studio). `name` begins with
   * "Apple" or "Mac" and stands bare ("har Apple TV 4K för hämtning", "påfyllningar av Mac Studio"), never with en /
   * ett, ingen / inget or någon / något, so nothing has to agree with its gender. A version (style + finish, or a
   * Mac's chip: "M5 Max") is a "variant"; `total` 1 names the product itself.
   */
  gearNow: {
    eyebrow: (name, label) => `${name} ${label} just nu`,
    notNow: (o) => <><b className="text-ink">Inte i lager, per {o.stamp}</b>: {o.n === 1 ? `Apple Store-butiken ${o.label} har inte ${o.name} för hämtning.` : `ingen av de ${n(o.n)} Apple Store-butikerna ${o.label} har ${o.name} för hämtning.`}</>,
    notNowOne: (o) => <><b className="text-ink">Inte i lager, per {o.stamp}</b>: {o.store} har {o.total > 1 ? `ingen ${o.name}-variant` : `inte ${o.name}`} för hämtning.</>,
    inStock: (o) => <><b className="text-ink">I lager, per {o.stamp}</b>: {n(o.k)} av {o.n === 1 ? "1 Apple Store-butik" : `${n(o.n)} Apple Store-butiker`} {o.label} har {o.name} för hämtning – {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">I lager, per {o.stamp}</b>: {o.store} har {n(o.k)} av {n(o.total)} {o.name}-varianter för hämtning – {o.list}.</>
      : <><b className="text-ink">I lager, per {o.stamp}</b>: {o.store} har {o.name} för hämtning.</>),
    /** One in-stock store of the list; with how many versions it lists when the page covers more than one. */
    storeItem: (store, configs, total) => (total > 1 ? <>{store} ({n(configs)} av {n(total)} varianter)</> : <>{store}</>),
    neverYet: (o) => `Ingen bekräftad påfyllning av ${o.name} ${o.label} sedan bevakningen började ${o.since}.`,
    factsTitle: (name, label) => `Nyckeltal: ${name} ${label}`,
    fN: (o) => <>PickupChecker har bekräftat <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "påfyllning" : "påfyllningar"} av {o.name} {o.one ? o.label : o.stores === 1 ? `i Apple Store-butiken ${o.label}` : `i de ${n(o.stores)} Apple Store-butikerna ${o.label}`} sedan {o.since}, på {o.days === 1 ? "en dag" : `${n(o.days)} olika dagar`}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> av de {n(o.n)} påfyllningarna av {o.name} {o.label} sedan {o.since} kom {o.range} {o.zone}; flest kom {o.busiest} ({pl(o.busiestN, "påfyllning", "påfyllningar")}).</>,
    fTooFew: (o) => `${pl(o.n, "bekräftad påfyllning", "bekräftade påfyllningar")} av ${o.name} ${o.label} på ${pl(o.days, "dag", "dagar")} räcker inte för att ange en vanlig tid ännu; PickupChecker väntar på ${n(o.min)} påfyllningar på ${n(o.minDays)} olika dagar.`,
    fMedian: (o) => <>Mediantiden som {o.name} {o.label} låg ute på Apples sida för hämtning var <b className="text-ink">cirka {o.median}</b> ({n(o.n)} uppmätta tillfällen sedan {o.since}).</>,
    fTop: (o) => <>Den {o.name}-variant som fyllts på oftast {o.label} är <b className="text-ink">{o.config}</b>: {n(o.k)} av {n(o.n)} påfyllningar ({o.pct}) sedan {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>I dag ({o.date}, lokal tid) har PickupChecker hittills bekräftat <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "påfyllning" : "påfyllningar"} av {o.name} {o.label}.</>
      : <>I dag ({o.date}, lokal tid) har PickupChecker ännu inte bekräftat någon påfyllning av {o.name} {o.label}.</>),
    /** `price` formatted, `note` the country's tax note ("inkl. moms (25 %)"). */
    fPrice: (o) => <>Apples pris för {o.name} är <b className="text-ink">{o.price}</b> ({o.note}), detsamma i alla Apple Store-butiker och på apple.com.</>,
    lastThree: (k, name, label) => (k === 1 ? `Den senaste påfyllningen av ${name} ${label}` : `De senaste ${n(k)} påfyllningarna av ${name} ${label}`),
    /** Store pages: the heading over the store's address, hours and directions. */
    storeTitle: (store) => `Hämtning på ${store}: adress och öppettider`,
  },

  /**
   * GearTimes: the restock-times page of the same products in one place ("När fylls Apple TV 4K på i Ohio?"): its
   * title, headings, table words, questions and link labels. `name` and `label` as in gearNow: `name` stands bare
   * ("påfyllningar av Apple TV 4K"), a version is a "variant". Headings are questions; no check interval and nothing
   * about prices here.
   */
  gearTimes: {
    title: (name, label) => `När fylls ${name} på ${label}? Timme för timme`,
    titleShort: (name, label) => `När fylls ${name} på ${label}?`,
    h1: (name, label) => `När fylls ${name} på ${label}?`,
    crumb: "Påfyllningstider",
    /** Meta description: `n` 0 before the first confirmed restock; `pct` and `range` ("kl. 9–11") once a usual hour is known. */
    description: (o) => (o.n === 0
      ? `Hittills ingen bekräftad påfyllning av ${o.name} ${o.label} sedan ${o.since}. Varje påfyllning visas här per timme, per dag och per Apple Store så snart PickupChecker har bekräftat den.`
      : o.pct && o.range
        ? `${o.pct} av de ${n(o.n)} bekräftade påfyllningarna av ${o.name} ${o.label} sedan ${o.since} kom ${o.range}, butikens lokala tid. Timme för timme, dag för dag, butik för butik.`
        : `${pl(o.n, "bekräftad påfyllning", "bekräftade påfyllningar")} av ${o.name} ${o.label} sedan ${o.since}, på ${pl(o.days, "dag", "dagar")}: per timme, per dag och per Apple Store, från PickupCheckers egna kontroller av Apples sida för hämtning.`),
    updated: (stamp, since) => <>Uppdaterad {stamp} · bevakas sedan {since}</>,
    h2: {
      now: (name, label) => `Finns ${name} i lager ${label} just nu?`,
      hours: (name, label) => `Vilken tid på dygnet fylls ${name} på ${label}?`,
      days: (name, label) => `Vilka dagar har ${name} fyllts på ${label}?`,
      stores: (name, label) => `Vilka Apple Store-butiker ${label} fyller på ${name} oftast?`,
      places: (name, label) => `Var ${label} fylls ${name} på oftast?`,
      versions: (name, label) => `Vilken ${name}-variant fylls på oftast ${label}?`,
      lasts: (name, label) => `Hur länge ligger en påfyllning av ${name} ute ${label}?`,
      elsewhere: (name) => `När kommer påfyllningar av ${name} på andra håll?`,
      otherVersions: (name) => `När fylls varje ${name}-variant på?`,
      more: (name) => `Vad finns det mer om ${name}?`,
    },
    nav: { now: "Just nu", hours: "Tid på dygnet", days: "Dag för dag", stores: "Per butik", places: "Per plats", versions: "Per variant", lasts: "Hur länge den ligger ute", faq: "Frågor" },
    daysLead: (o) => <><b className="text-ink">{n(o.days)} av {pl(o.tracked, "dag", "dagar")}</b> sedan {o.since} hade minst en bekräftad påfyllning av {o.name} {o.label}.</>,
    /** `who` is a store or a place (a link). */
    most: (o) => <><b className="text-ink">{o.who}</b> har flest bekräftade påfyllningar av {o.name} {o.label}: {n(o.k)} av {n(o.n)}.</>,
    lastsTooFew: (o) => (o.n === 0
      ? `Ingen påfyllning av ${o.name} ${o.label} har ännu mätts från påfyllning till slutsålt; PickupChecker anger en median först vid ${n(o.min)} uppmätta tillfällen.`
      : `Hittills har ${pl(o.n, "påfyllning", "påfyllningar")} av ${o.name} ${o.label} mätts från påfyllning till slutsålt; PickupChecker anger en median först vid ${n(o.min)} uppmätta tillfällen.`),
    head: {
      hour: "Lokal timme", restocks: "Påfyllningar", share: "Andel", date: "Datum", stores: "Butiker", busiest: "Timmen med flest",
      store: "Apple Store", city: "Stad", place: "Plats", version: "Variant", last: "Senaste påfyllning", now: "Butiker med lager nu",
    },
    soFar: "hittills",
    localNote: "Timmar och datum anges i varje butiks egen lokala tid.",
    faq: {
      scheduleQ: (name, label) => `Finns det ett fast schema för påfyllningar av ${name} ${label}?`,
      /** `fact` is the page's first Key fact, a full sentence. */
      scheduleA: (fact) => `Nej: Apple publicerar inget schema för påfyllningar i sina butiker. ${fact} Det här är PickupCheckers egna bekräftade observationer av Apples sida för hämtning, aldrig ett löfte om nästa påfyllning.`,
      whenQ: (name, label) => `Vilken tid ska jag kolla efter ${name} ${label}?`,
      whenA: (o) => `Kollar du själv: var inne på apple.com med hämtning i butik vald ${o.range} ${o.zone}. Den tiden har hittills stått för ${o.pct} av påfyllningarna. En bevakning håller koll på övriga timmar.`,
      whenNone: (o) => `Det finns ingen vanlig tid ${o.label} ännu: PickupChecker anger en först vid ${n(o.min)} påfyllningar på ${n(o.minDays)} olika dagar. Till dess håller en bevakning av butikerna du kan ta dig till koll dygnet runt.`,
      sinceQ: (name, label) => `Sedan när har ${name} bevakats ${label}?`,
      sinceA: (o) => `Sedan ${o.since}. Varje siffra på sidan anger hur många påfyllningar den bygger på: en vanlig tid anges först vid ${n(o.min)} påfyllningar på ${n(o.minDays)} olika dagar, och en mediantid ute först vid ${n(o.medianMin)} uppmätta tillfällen.`,
      alertQ: (name, label) => `Kan jag få en notis när ${name} fylls på ${label}?`,
      alertA: (name) => `Ja. Välj ${name} och de Apple Store-butiker du kan ta dig till, så skickar PickupChecker en pushnotis i samma stund som någon av dem har ${name} för hämtning. Sedan reserverar du själv på apple.com; PickupChecker är fristående och inte knutet till Apple.`,
      /** Answered with duoNow.technique. */
      countQ: (name) => `Hur räknas en påfyllning av ${name}?`,
    },
    links: {
      live: (name, label) => `Lager live för ${name} ${label}`,
      times: (name, label) => `Påfyllningstider för ${name} ${label}`,
    },
    ld: {
      name: (name, label) => `Påfyllningstider för ${name} i Apple Store-butiker ${label}`,
      variables: ["butikens lokala timme", "lokalt datum", "Apple Store", "variant", "bekräftade påfyllningar", "sekunder ute innan slutsålt"],
    },
  },
};
