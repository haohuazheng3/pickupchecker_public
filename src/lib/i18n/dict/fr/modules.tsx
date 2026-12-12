/**
 * Chaînes françaises : modules — retours en stock, magasins et stock (src/components/{restocks,stores,stock}).
 * `label` est déjà une expression de lieu avec sa préposition (« à Paris », « dans le Rhône », « chez Apple Opéra »,
 * « ici »). Les nombres arrivent bruts (num / plural) ; durées, heures et dates arrivent déjà formatées.
 */
import type { Dict } from "../en";
import { num, plural } from "@/lib/i18n/format";
import { de, deBefore, du, duBefore, le, leBefore } from "./util";

const n = (v: number) => num("fr", v);
const restocks = (v: number) => plural("fr", v, { one: "# retour en stock", other: "# retours en stock" });
const soldouts = (v: number) => plural("fr", v, { one: "# rupture", other: "# ruptures" });

const cfgs = (v: number) => plural("fr", v, { one: "# configuration", other: "# configurations" });
const alertes = (v: number) => plural("fr", v, { one: "# alerte", other: "# alertes" });
/** « dans le Michigan » tel quel pour un magasin ; sinon « pour les 12 Apple Store dans le Michigan ». */
const frWhere = (o: { one: boolean; stores: number; label: string }) => (o.one ? o.label : o.stores === 1 ? `pour l’Apple Store ${o.label}` : `pour les ${n(o.stores)} Apple Store ${o.label}`);

export const modules: Dict["modules"] = {
  daily: {
    empty: (label, days) => `Aucun retour en stock ni rupture enregistré ${label} sur les ${days} derniers jours : le graphique se remplit dès le premier.`,
    summary: (r, s, label, days, activeDays) => `${restocks(r)} et ${soldouts(s)} ${label} sur les ${days} derniers jours, répartis sur ${plural("fr", activeDays, { one: "# jour", other: "# jours différents" })}.`,
    busiest: (day, r) => <> Le jour le plus actif : <b className="text-ink">{day}</b>, avec {n(r)}.</>,
    barAria: (day, r, s) => `${day} : ${restocks(r)}, ${soldouts(s)}`,
    barTitle: (day, r, s) => `${day} : ${restocks(r)} · ${soldouts(s)}`,
    legendRestocks: "retours en stock",
    legendSoldouts: "ruptures",
  },

  last24: {
    title: (label) => `Retours en stock d’iPhone Duo ${label} sur les dernières 24 heures`,
    asOf: (when) => `au ${when}`,
    localTime: (when) => `${when}, heure locale`,
    anAppleStore: "un Apple Store",
    unknown: "Le décompte des dernières 24 heures est momentanément illisible ; le stock en direct et le journal des retours en stock de cette page ne sont pas touchés.",
    none: (label, asOf) => <><b className="text-ink">Aucun retour en stock d’iPhone Duo {label} sur les dernières 24 heures</b> ({asOf}).</>,
    some: (o) => (
      <>Sur les dernières 24 heures, l’iPhone Duo est revenu en stock <b className="text-ink">{plural("fr", o.restocks, { one: "# fois", other: "# fois" })} {o.one ? o.label : `dans ${n(o.withStores)} ${o.allStores > 1 ? `des ${n(o.allStores)} Apple Store` : "Apple Store sur 1"} ${o.label}`}</b> ; le dernier : <b className="text-ink">{o.config}</b>{o.store != null && <> chez {o.store}</>}, {o.when}, heure locale.</>
    ),
    tileRestocks: "retours en stock confirmés · 24 h",
    tileConfigsBack: "configurations revenues en stock",
    tileStores: (configs, allConfigs) => `magasins avec un retour en stock${configs ? ` · ${plural("fr", configs, { one: "# configuration", other: "# configurations" })} sur ${n(allConfigs)}` : ""}`,
    tileLatest: (config, store) => <>dernier · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config, store, day) => <>le précédent · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "aucun retour en stock plus ancien enregistré",
    caption: (label, asOf) => `Retours en stock confirmés de chaque configuration d’iPhone Duo ${label}, dernières 24 heures, au ${asOf}`,
    thConfig: "Configuration",
    thRestocks: "Retours en stock",
    thStores: "Magasins",
    thLast: "Dernier retour en stock (heure locale)",
    thNow: "En stock maintenant",
    ofStores: (k, total) => `${n(k)} sur ${n(total)}`,
    noneIn24: "aucun en 24 h",
    yes: "oui",
    no: "non",
    countedTitle: "Comment les retours en stock sont comptés",
    counted: "Nos propres vérifications du retrait en magasin sur apple.com : chaque magasin toutes les 15 secondes, les magasins avec alertes toutes les 5. Un retour en stock n’est enregistré que si deux vérifications concordent ; la toute première observation d’un magasin ne compte pas ; les signalements d’autres sites de suivi ne sont jamais mélangés aux nôtres.",
    alert: (label) => `M’alerter${label != null ? ` ${label}` : ""} → le prochain en quelques secondes`,
  },

  clock: {
    none: (label, days) => `Aucun retour en stock enregistré ${label} sur les ${days} derniers jours pour l’instant.`,
    thin: (total, label, days, dates) => `${restocks(total)} ${label} sur les ${days} derniers jours${dates != null ? ` (sur ${plural("fr", dates, { one: "# jour", other: "# jours" })})` : ""} : trop peu pour dégager une tendance pour l’instant.`,
    pattern: (total, label, days, hour, day) => (
      <>{restocks(total)} {label} sur les {days} derniers jours. La plupart arrivent vers <b className="text-ink">{hour}</b>, heure locale{day ? <>, et le <b className="text-ink">{day}</b> est le jour le plus actif</> : null}.</>
    ),
    byHour: (zone) => `Par heure · ${zone}`,
    byWeekday: "Par jour de la semaine",
    barReported: (k) => ` (+${n(k)} ${k > 1 ? "signalés" : "signalé"} par d’autres sites de suivi)`,
    barReportedTitle: (bar, k) => `${bar} : ${n(k)} ${k > 1 ? "signalés" : "signalé"} par d’autres sites de suivi`,
    legendOurs: "Confirmés par PickupChecker",
  },

  feed: {
    empty: "Aucun retour en stock enregistré pour l’instant.",
    available: "Disponible",
    soldOut: "Épuisé",
    soldOutAt: (time) => <>épuisé {time}</>,
    since: (time) => <>depuis {time}</>,
    restockedAt: (time) => <>revenu en stock {time}</>,
    mapAria: (store) => `Voir ${store} sur la carte`,
    map: "Carte",
    buyAria: (model, config) => `Acheter ${le(model)} ${config} sur apple.com`,
    buy: "Acheter sur apple.com",
  },

  byConfig: {
    empty: (label, days) => `Aucune configuration n’est revenue en stock ${label} sur les ${days} derniers jours : pas encore de classement.`,
    intro: (label, days) => `Les configurations revenues en stock ${label} sur les ${days} derniers jours, les plus fréquentes d’abord.`,
    times: (k) => `${n(k)}×`,
    alert: "M’alerter",
  },

  sellout: {
    typical: (label, band) => `Un retour en stock typique d’iPhone Duo ${label} a été épuisé en ${band} environ.`,
    half: (label, duration) => `La moitié des retours en stock ${label} ont été épuisés en moins de ${duration}.`,
    none: (label, days) => `Aucun retour en stock ${label} n’a été épuisé sur les ${days} derniers jours pour l’instant.`,
    whatDuo: "iPhone Duo",
    whatAll: "tous les iPhone",
    definition: "La durée d’affichage est le temps pendant lequel la page de retrait d’Apple a montré la configuration comme disponible, encadré par deux de nos vérifications ; elle n’indique ni le nombre de téléphones vendus ni la vitesse à laquelle vous devez agir.",
    tileHalf: (what) => <>moitié épuisée en · {what}</>,
    tileWithin30: "épuisés en 30 s max",
    tileWithin60: "épuisés en 1 min max",
    tileFastest: (k, days) => <>le plus rapide · {restocks(k)} épuisés, {days} j</>,
    caption: (days) => `Par iPhone, ${days} derniers jours`,
    thIphone: "iPhone",
    thSoldOut: "Épuisés",
    thHalf: "Moitié épuisée en",
    thWithin30: "≤ 30 s",
    thWithin60: "≤ 1 min",
    thFastest: "Le plus rapide",
    each: "Retour en stock par retour en stock",
    barNote: (full) => `barre = secondes d’affichage · pleine à ${full}`,
    stillListed: (duration) => `toujours affiché · ${duration}`,
    approx: (range) => `≈ ${range}`,
    measuredTitle: "Comment c’est mesuré",
    measured: (estimated) =>
      `« Épuisé en 45–60 s » signifie que la configuration était encore affichée lors de notre vérification 45 secondes après la première observation, et disparue à celle des 60 secondes. Les magasins avec alertes sont vérifiés toutes les 5 secondes, tous les autres toutes les 15 : c’est la largeur de chaque fourchette${estimated ? " ; ≈ marque les retours en stock antérieurs à l’enregistrement de la dernière vérification, bornés alors par le tour de 15 secondes" : ""}. Une offre plus courte qu’une vérification peut apparaître et disparaître entre deux : la part réelle épuisée en moins de 30 secondes est donc plus élevée qu’indiqué.`,
  },

  configTable: {
    title: "Toutes les configurations dans ce magasin",
    titleAt: (store) => `Toutes les configurations chez ${store}`,
    lookupOff: (hasRows) => `Apple ne propose pas la vérification du retrait en magasin pour ce magasin en ce moment${hasRows ? " (ses dernières réponses figurent ci-dessous)" : ""}`,
    tracked: (k) => plural("fr", k, { one: "# configuration suivie", other: "# configurations suivies" }),
    firstSweep: "Première vérification en cours : les statuts s’affichent d’ici une minute",
    inStock: (k, total) => `${n(k)} sur ${n(total)} en stock`,
    available: "Disponible",
    unavailable: "Indisponible",
    noLookup: "pas de vérification du retrait",
    notChecked: "pas encore vérifié",
    since: (ago) => <>depuis {ago}</>,
    lastAvailable: (ago) => <>dernière disponibilité {ago}</>,
    neverHere: "jamais vu en stock ici",
    buy: "Acheter",
    alertAria: (model, config, store) => `M’alerter quand ${le(model)} ${config} est disponible chez ${store}`,
    alert: "M’alerter →",
  },

  matrix: {
    store: "Magasin",
    checked: "Vérifié",
    cellTitle: (model, k, total) => `${model} : ${plural("fr", k, { one: "# configuration", other: "# configurations" })} sur ${n(total)} ${k > 1 ? "disponibles" : "disponible"}`,
  },

  nearby: {
    duo: (short, k) => `${short} · ${n(k)}`,
    noDuo: (short) => `pas de ${short}`,
  },

  stockByModel: {
    availableNow: (k, total) => `${plural("fr", k, { one: "# configuration", other: "# configurations" })} sur ${n(total)} ${k > 1 ? "disponibles" : "disponible"} maintenant`,
    noneNow: (total) => `aucune des ${n(total)} configurations en ce moment`,
    lookupOff: "Apple ne propose pas la vérification du retrait ici en ce moment",
    notChecked: "pas encore vérifié",
    more: (k) => `+${n(k)}`,
    checked: (ago) => <>vérifié {ago}</>,
    alert: "M’alerter →",
  },

  storeBlock: {
    checked: (ago) => <>Vérifié {ago} · toutes les 15 s, 5 s avec une alerte</>,
    map: "Voir sur la carte",
    alert: "M’alerter ici",
    alsoIn: (region) => `Aussi : ${region}`,
    acrossLine: "Magasins les plus proches de l’autre côté de la limite de l’État",
    elsewhere: "Magasins les plus proches ailleurs",
  },

  hours: {
    title: "Horaires",
    local: (zone) => `Heure locale · ${zone}`,
    today: (hours, week) => ` · aujourd’hui ${hours} · ${week}`,
    directions: "Itinéraire",
    applePage: "Page du magasin sur apple.com",
    liveMap: "Carte en direct",
    storePage: "Page du magasin",
    closed: "Fermé",
    everyDay: (hours) => `Tous les jours ${hours}`,
    openNow: (closes) => `Ouvert · ferme à ${closes}`,
    opensAt: (opens) => `Ouvre à ${opens}`,
    closedToday: (next) => (next ? `Fermé aujourd’hui · ouvre ${next}` : "Fermé aujourd’hui"),
    closedNow: (next) => (next ? `Fermé · ouvre ${next}` : "Fermé"),
    nextOpen: (day, time) => `${day ?? "demain"} à ${time}`,
  },

  liveStats: {
    inStock: "En stock maintenant",
    storesWith: "Magasins avec stock",
    lastCheck: "Dernière vérification",
    none: "—",
  },

  board: {
    summary: (k, stores, short) => `${plural("fr", k, { one: "# magasin", other: "# magasins" })} sur ${n(stores)} ${k > 1 ? "ont" : "a"} le ${short} en stock`,
    lastCheck: (ago) => <>Dernière vérification {ago}</>,
    firstSweep: "Première vérification en cours.",
    noneListed: (model, storage, color) => `Aucun magasin n’affiche ${le(model)}${storage ? ` ${storage}` : ""}${color ? ` ${color}` : ""} en ce moment.`,
    more: (k) => `+${n(k)}`,
    seen: (ago) => <>Vu {ago}</>,
    loading: "Chargement du stock",
  },
  duoNow: {
    eyebrow: (label) => `iPhone Duo ${label} en ce moment`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Pas en stock au {o.stamp}</b> : l’Apple Store {o.label} ne propose aucun iPhone Duo en retrait.</>
      : <><b className="text-ink">Pas en stock au {o.stamp}</b> : aucun des {n(o.n)} Apple Store {o.label} ne propose d’iPhone Duo en retrait.</>),
    notNowOne: (o) => <><b className="text-ink">Pas en stock au {o.stamp}</b> : {o.name} ne propose aucune configuration d’iPhone Duo en retrait.</>,
    inStock: (o) => <><b className="text-ink">En stock au {o.stamp}</b> : {n(o.k)} Apple Store sur {n(o.n)} {o.label} {o.k > 1 ? "proposent" : "propose"} un iPhone Duo en retrait — {o.list}.</>,
    inStockOne: (o) => <><b className="text-ink">En stock au {o.stamp}</b> : {o.name} propose {cfgs(o.k)} d’iPhone Duo sur {n(o.total)} en retrait — {o.list}.</>,
    storeItem: (store, configs, ago) => <>{store} ({cfgs(configs)}{ago ? `, vu ${ago}` : ""})</>,
    configItem: (config, ago) => <>{config}{ago ? ` (vue ${ago})` : ""}</>,
    lastIn: (o) => <>Dernier passage en stock : <b className="text-ink">{o.config}</b>{o.store != null && <> chez {o.store}</>}, {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label, since) => `Aucun retour en stock d’iPhone Duo confirmé ${label} depuis le début du suivi, le ${since}.`,
    others: (o) => (o.one
      ? `L’iPhone 18 Pro est disponible ici dans ${n(o.pro)} configurations sur ${n(o.configs)}, le 18 Pro Max dans ${n(o.max)}.`
      : `L’iPhone 18 Pro est disponible dans ${n(o.pro)} de ces magasins, le 18 Pro Max dans ${n(o.max)}.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>Au {o.stamp} : {o.name} a répondu à notre vérification dans la dernière minute.</>
        : <>Au {o.stamp} : aucune réponse de {o.name} dans la dernière minute — statut inconnu, pas compté comme épuisé.</>)
      : <>Au {o.stamp} : {n(o.fresh)} magasin{o.fresh > 1 ? "s" : ""} sur {n(o.total)} {o.fresh > 1 ? "ont" : "a"} répondu dans la dernière minute{o.stale > 0 ? ` ; ${n(o.stale)} sans réponse récente — statut inconnu, pas ${o.stale > 1 ? "comptés comme épuisés" : "compté comme épuisé"}` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `${o.name} n’a encore répondu à aucune vérification — statut inconnu, pas compté comme épuisé.`
      : `Aucun des ${n(o.total)} magasins n’a encore répondu à une vérification — statut inconnu, rien n’est compté comme épuisé.`),
    howCounted: (o) => {
      const base = "Un retour en stock ne compte qu’après deux réponses concordantes (premières détections exclues) ; la durée d’affichage est encadrée par la dernière vérification qui voyait encore la configuration et la première qui ne la voyait plus. Les vérifications sont prévues toutes les 5 s dans les magasins avec alerte et toutes les 15 s dans chaque magasin";
      const lanes = [
        o.fast && `${o.fast.p50} en médiane dans les magasins avec alerte (p95 ${o.fast.p95}, ${n(o.fast.n)} intervalles${o.fast.slow ? " ; plus lent que prévu" : ""})`,
        o.round && `${o.round.p50} par tour complet (p95 ${o.round.p95}, ${n(o.round.n)} tours${o.round.slow ? " ; plus lent que prévu" : ""})`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}.`;
      const win = o.win.days ? `les ${n(o.win.days)} derniers jours` : o.win.hours && o.win.hours > 1 ? `les ${n(o.win.hours)} dernières heures` : "la dernière heure";
      return `${base} ; mesuré sur ${win} : ${lanes.join(" et ")}.`;
    },
    howLink: "Notre méthode de mesure →",
    sec: (v) => `${v} s`,
    technique: "PickupChecker interroge la disponibilité en retrait d’Apple pour chaque Apple Store : toutes les 5 secondes pour les magasins suivis par une alerte de membre, toutes les 15 secondes pour chaque magasin. Un retour en stock ne compte qu’après deux réponses concordantes (premières détections exclues) ; la durée d’affichage est encadrée par la dernière vérification qui voyait encore la configuration et la première qui ne la voyait plus.",
    tShare: (range) => `des retours en stock dans la tranche ${range}`,
    tBusiest: (count) => `heure la plus active · ${restocks(count)}`,
    tHalf: "durée médiane d’affichage",
    tSince: (date) => `retours en stock confirmés depuis le ${date}`,
    tToday: "aujourd’hui, jusqu’ici",
    mostOften: (config, k, total) => `le plus souvent ${config} (${n(k)} sur ${n(total)})`,
    /** Le nom des fuseaux américains n’est utile qu’en anglais : ici, toujours « heure locale ». */
    zone: (tz: string | null): string => {
      void tz;
      return "heure locale";
    },
    factsTitle: (label) => `Chiffres clés : iPhone Duo ${label}`,
    fN: (o) => <>PickupChecker a confirmé <b className="text-ink">{n(o.n)}</b> {o.n > 1 ? "retours" : "retour"} en stock d’iPhone Duo {frWhere(o)} depuis le {o.since}, sur {o.days === 1 ? "une seule journée" : `${n(o.days)} jours différents`}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> des {restocks(o.n)} d’iPhone Duo {o.label} depuis le {o.since} ont eu lieu dans la tranche {o.range}, {o.zone} ; l’heure la plus active a été {o.busiest} ({restocks(o.busiestN)}).</>,
    fTooFew: (o) => `${restocks(o.n)} d’iPhone Duo ${o.n > 1 ? "confirmés" : "confirmé"} ${o.label} sur ${o.days === 1 ? "une seule journée" : `${n(o.days)} jours`} : trop peu pour indiquer une heure habituelle ; PickupChecker attend ${n(o.min)} retours en stock sur ${n(o.minDays)} jours différents.`,
    fMedian: (o) => <>La durée médiane d’affichage d’un iPhone Duo {o.label} sur la page de retrait d’Apple est d’<b className="text-ink">environ {o.median}</b> ({n(o.n)} affichages mesurés depuis le {o.since}).</>,
    fTop: (o) => <>La configuration d’iPhone Duo la plus souvent revenue en stock {o.label} est <b className="text-ink">{o.config}</b> : {n(o.k)} retours sur {n(o.n)} ({o.pct}) depuis le {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Aujourd’hui ({o.date}, heure locale), PickupChecker a confirmé jusqu’ici <b className="text-ink">{n(o.n)}</b> {o.n > 1 ? "retours" : "retour"} en stock d’iPhone Duo {o.label}.</>
      : <>Aujourd’hui ({o.date}, heure locale), PickupChecker n’a encore confirmé aucun retour en stock d’iPhone Duo {o.label}.</>),
    hourByHour: "Heure par heure, magasin par magasin →",
    lastThree: (k, label) => (k === 1 ? `Le dernier retour en stock d’iPhone Duo ${label}` : `Les ${n(k)} derniers retours en stock d’iPhone Duo ${label}`),
    secs: (v) => `${n(v)} s`,
    mins: (v) => `${n(v)} min`,
    listedRange: (low, high) => `en stock ${low}–${high}`,
    listedAbout: (x) => `en stock environ ${x}`,
    stillListed: (x) => `toujours en stock (${x})`,
    ago: (x) => `il y a ${x}`,
    alerts: (o) => (o.one
      ? `Sur les ${n(o.days)} derniers jours, PickupChecker a envoyé ${alertes(o.sent)} à ses membres pour des retours en stock d’iPhone Duo ${o.label}.`
      : `Sur les ${n(o.days)} derniers jours, PickupChecker a envoyé ${alertes(o.sent)} à ses membres pour des retours en stock d’iPhone Duo dans ${n(o.stores)} Apple Store sur ${n(o.total)} ${o.label}.`),
    alertMe: (label) => `M’alerter ${label}`,
    unknown: "Le rythme des retours en stock est momentanément illisible ; le stock en direct de cette page n’est pas touché.",
    allModels: (o) => `Les trois iPhone : ${restocks(o.n)} en ${n(o.days)} jours${o.peak ? `, surtout vers ${o.peak}` : ""}.`,
  },
  /**
   * GearNow: duoNow's block with the product as a parameter. `name` begins with "Apple" (Apple TV 4K, Apple HomeView …)
   * or with "Mac" (Mac Studio, Mac Studio M5 Max): its article and its "de" come from util's le / du / de ("l’Apple TV
   * 4K", "le Mac Studio"; "d’Apple TV 4K", "de Mac Studio"), never from a literal l’ or d’. In JSX the article stays in
   * the text before the name ({`… ${leBefore(o.name)}`}{o.name}), so the page's HTML keeps its text pieces where a
   * literal "l’{o.name}" put them. Nothing else agrees with the product. With `total` > 1 the sentences count "versions".
   */
  gearNow: {
    eyebrow: (name, label) => `${name} ${label} en ce moment`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Pas en stock au {o.stamp}</b> : l’Apple Store {o.label}{` ne propose pas ${leBefore(o.name)}`}{o.name} en retrait.</>
      : <><b className="text-ink">Pas en stock au {o.stamp}</b> : aucun des {n(o.n)} Apple Store {o.label}{` ne propose ${leBefore(o.name)}`}{o.name} en retrait.</>),
    notNowOne: (o) => <><b className="text-ink">Pas en stock au {o.stamp}</b> : {o.store} {o.total > 1 ? `ne propose aucune version ${de(o.name)}` : `ne propose pas ${le(o.name)}`} en retrait.</>,
    inStock: (o) => <><b className="text-ink">En stock au {o.stamp}</b> : {n(o.k)} Apple Store sur {n(o.n)} {o.label} {o.k > 1 ? "proposent" : "propose"}{` ${leBefore(o.name)}`}{o.name} en retrait — {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">En stock au {o.stamp}</b> : {o.store} propose {plural("fr", o.k, { one: "# version", other: "# versions" })}{` ${deBefore(o.name)}`}{o.name} sur {n(o.total)} en retrait — {o.list}.</>
      : <><b className="text-ink">En stock au {o.stamp}</b> : {o.store}{` propose ${leBefore(o.name)}`}{o.name} en retrait.</>),
    storeItem: (store, configs, total) => (total > 1 ? <>{store} ({plural("fr", configs, { one: "# version", other: "# versions" })} sur {n(total)})</> : <>{store}</>),
    neverYet: (o) => `Aucun retour en stock ${de(o.name)} confirmé ${o.label} depuis le début du suivi, le ${o.since}.`,
    factsTitle: (name, label) => `Chiffres clés : ${name} ${label}`,
    fN: (o) => <>PickupChecker a confirmé <b className="text-ink">{n(o.n)}</b> {o.n > 1 ? "retours" : "retour"}{` en stock ${deBefore(o.name)}`}{o.name} {frWhere(o)} depuis le {o.since}, sur {o.days === 1 ? "une seule journée" : `${n(o.days)} jours différents`}.</>,
    fShare: (o) => <><b className="text-ink">{o.pct}</b> des {restocks(o.n)}{` ${deBefore(o.name)}`}{o.name} {o.label} depuis le {o.since} ont eu lieu dans la tranche {o.range}, {o.zone} ; l’heure la plus active a été {o.busiest} ({restocks(o.busiestN)}).</>,
    fTooFew: (o) => `${restocks(o.n)} ${de(o.name)} ${o.n > 1 ? "confirmés" : "confirmé"} ${o.label} sur ${o.days === 1 ? "une seule journée" : `${n(o.days)} jours`} : trop peu pour indiquer une heure habituelle ; PickupChecker attend ${n(o.min)} retours en stock sur ${n(o.minDays)} jours différents.`,
    fMedian: (o) => <>{`La durée médiane d’affichage ${duBefore(o.name)}`}{o.name} {o.label} sur la page de retrait d’Apple est d’<b className="text-ink">environ {o.median}</b> ({n(o.n)} affichages mesurés depuis le {o.since}).</>,
    fTop: (o) => <>{`La version ${deBefore(o.name)}`}{o.name} la plus souvent revenue en stock {o.label} est <b className="text-ink">{o.config}</b> : {n(o.k)} retours sur {n(o.n)} ({o.pct}) depuis le {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Aujourd’hui ({o.date}, heure locale), PickupChecker a confirmé jusqu’ici <b className="text-ink">{n(o.n)}</b> {o.n > 1 ? "retours" : "retour"}{` en stock ${deBefore(o.name)}`}{o.name} {o.label}.</>
      : <>Aujourd’hui ({o.date}{`, heure locale), PickupChecker n’a encore confirmé aucun retour en stock ${deBefore(o.name)}`}{o.name} {o.label}.</>),
    fPrice: (o) => <>{`Le prix d’Apple pour ${leBefore(o.name)}`}{o.name} est de <b className="text-ink">{o.price}</b> ({o.note}), le même dans tous les Apple Store et sur apple.com.</>,
    lastThree: (k, name, label) => (k === 1 ? `Le dernier retour en stock ${de(name)} ${label}` : `Les ${n(k)} derniers retours en stock ${de(name)} ${label}`),
    storeTitle: (store) => `Retrait chez ${store} : adresse et horaires`,
  },
  /**
   * GearTimes: the restock-times page of one of gearNow's products in one place (title, headings written as
   * questions, table words, FAQ, link labels). `name` and `label` as in gearNow: `name` begins with "Apple" or "Mac"
   * and takes its article through util's le / du / de. Nothing agrees with the product in gender, hence "est-ce que"
   * rather than an inversion in "-il". No check interval and no price here.
   */
  gearTimes: {
    title: (name, label) => `Quand est-ce que ${le(name)} revient en stock ${label} ? Heure par heure`,
    titleShort: (name, label) => `Quand est-ce que ${le(name)} revient en stock ${label} ?`,
    h1: (name, label) => `Quand est-ce que ${le(name)} revient en stock ${label} ?`,
    crumb: "Heures de retour en stock",
    description: (o) => (o.n === 0
      ? `Pas encore de retour en stock ${de(o.name)} confirmé ${o.label} depuis le ${o.since}. Dès que PickupChecker en confirme un, il apparaît ici par heure, par jour et par Apple Store.`
      : o.pct && o.range
        ? `${o.pct} des ${restocks(o.n)} ${de(o.name)} confirmés ${o.label} depuis le ${o.since} ont eu lieu dans la tranche ${o.range}, heure locale du magasin. Par heure, par jour et par magasin.`
        : `${restocks(o.n)} ${de(o.name)} ${o.n > 1 ? "confirmés" : "confirmé"} ${o.label} depuis le ${o.since}, sur ${plural("fr", o.days, { one: "# jour", other: "# jours" })} : par heure, par jour et par Apple Store, d’après les propres vérifications de PickupChecker sur la page de retrait d’Apple.`),
    updated: (stamp, since) => <>Mise à jour : {stamp} · suivi depuis le {since}</>,
    h2: {
      now: (name, label) => `Est-ce que ${le(name)} est en stock ${label} en ce moment ?`,
      hours: (name, label) => `À quelle heure ont lieu les retours en stock ${de(name)} ${label} ?`,
      days: (name, label) => `Quels jours y a-t-il eu des retours en stock ${de(name)} ${label} ?`,
      stores: (name, label) => `Quels Apple Store ${label} comptent le plus de retours en stock ${de(name)} ?`,
      places: (name, label) => `Où ${label} les retours en stock ${de(name)} sont-ils les plus fréquents ?`,
      versions: (name, label) => `Quelle version ${de(name)} revient le plus souvent en stock ${label} ?`,
      lasts: (name, label) => `Combien de temps un retour en stock ${de(name)} reste-t-il affiché ${label} ?`,
      elsewhere: (name) => `Quand est-ce que ${le(name)} revient en stock ailleurs ?`,
      otherVersions: (name) => `Quand chaque version ${de(name)} revient-elle en stock ?`,
      more: (name) => `Que savoir d’autre sur ${le(name)} ?`,
    },
    nav: { now: "En ce moment", hours: "Heure de la journée", days: "Jour par jour", stores: "Par magasin", places: "Par lieu", versions: "Par version", lasts: "Durée", faq: "Questions" },
    daysLead: (o) => <><b className="text-ink">{plural("fr", o.days, { one: "# jour", other: "# jours" })} sur {n(o.tracked)}</b> depuis le {o.since} {o.days > 1 ? "ont" : "a"}{` connu au moins un retour en stock ${deBefore(o.name)}`}{o.name} confirmé {o.label}.</>,
    most: (o) => <><b className="text-ink">{o.who}</b>{` compte le plus de retours en stock ${deBefore(o.name)}`}{o.name} confirmés {o.label} : {n(o.k)} sur {n(o.n)}.</>,
    lastsTooFew: (o) => (o.n === 0
      ? `Aucun affichage ${du(o.name)} ${o.label} n’a encore été mesuré du retour en stock à la rupture ; PickupChecker n’indique une médiane qu’à partir de ${n(o.min)} affichages mesurés.`
      : `Pour l’instant, ${plural("fr", o.n, { one: "# affichage", other: "# affichages" })} ${du(o.name)} ${o.label} ${o.n > 1 ? "ont été mesurés" : "a été mesuré"} du retour en stock à la rupture ; PickupChecker n’indique une médiane qu’à partir de ${n(o.min)} affichages mesurés.`),
    head: {
      hour: "Heure locale", restocks: "Retours en stock", share: "Part", date: "Date", stores: "Magasins", busiest: "Heure la plus active",
      store: "Apple Store", city: "Ville", place: "Lieu", version: "Version", last: "Dernier retour en stock", now: "Magasins qui l’affichent maintenant",
    },
    soFar: "pour l’instant",
    localNote: "Les heures et les dates sont à l’heure locale de chaque magasin.",
    faq: {
      scheduleQ: (name, label) => `Y a-t-il un calendrier fixe des retours en stock ${de(name)} ${label} ?`,
      scheduleA: (fact) => `Non : Apple ne publie aucun calendrier de retour en stock pour ses magasins. ${fact} Ce sont les observations confirmées de PickupChecker sur la page de retrait d’Apple, jamais la promesse d’un prochain retour en stock.`,
      whenQ: (name, label) => `À quelle heure faut-il vérifier le stock ${du(name)} ${label} ?`,
      whenA: (o) => `Si vous vérifiez à la main, soyez sur apple.com dans la tranche ${o.range}, ${o.zone}, avec le retrait en magasin sélectionné : cette tranche a concentré ${o.pct} des retours en stock jusqu’ici. Une alerte surveille les autres heures.`,
      whenNone: (o) => `Il n’y a pas encore d’heure habituelle ${o.label} : PickupChecker n’en indique une qu’à partir de ${n(o.min)} retours en stock sur ${n(o.minDays)} jours différents. D’ici là, une alerte sur les magasins à votre portée surveille pour vous, jour et nuit.`,
      sinceQ: (name, label) => `Depuis quand PickupChecker suit-il ${le(name)} ${label} ?`,
      sinceA: (o) => `Depuis le ${o.since}. Chaque chiffre de cette page indique sur combien de retours en stock il repose : une heure habituelle n’est indiquée qu’à partir de ${n(o.min)} retours en stock sur ${n(o.minDays)} jours différents, et une durée médiane d’affichage qu’à partir de ${n(o.medianMin)} affichages mesurés.`,
      alertQ: (name, label) => `Puis-je recevoir une alerte quand ${le(name)} revient en stock ${label} ?`,
      alertA: (name) => `Oui. Choisissez ${le(name)} et les Apple Store à votre portée : PickupChecker envoie une notification push dès que l’un d’eux l’affiche en retrait. Vous réservez ensuite vous-même sur apple.com ; PickupChecker est indépendant, sans lien avec Apple.`,
      countQ: (name) => `Comment un retour en stock ${de(name)} est-il compté ?`,
    },
    links: {
      live: (name, label) => `Stock en direct ${du(name)} ${label}`,
      times: (name, label) => `Heures de retour en stock ${du(name)} ${label}`,
    },
    ld: {
      name: (name, label) => `Heures de retour en stock ${du(name)} dans les Apple Store ${label}`,
      variables: ["heure locale du magasin", "date locale", "Apple Store", "version", "retours en stock confirmés", "secondes d’affichage avant la rupture"],
    },
  },
};
