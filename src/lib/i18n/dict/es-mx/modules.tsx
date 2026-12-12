/**
 * Spanish (Mexico): modules — the restock, store and stock modules. `label` arrives with its preposition
 * ("en Ciudad de México", "en Apple Antara", "aquí"); numbers raw (formatted here), durations and times formatted.
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { n, reposiciones, dias, tiendas, v, el, del, al, elW, delW, femVersion } from "./words";

const agotamientos = (x: number) => `${n(x)} ${x === 1 ? "agotamiento" : "agotamientos"}`;
const configs = (x: number) => `${n(x)} ${x === 1 ? "configuración" : "configuraciones"}`;
const CHECK_NOTE = "cada 15 s; 5 s con alerta";
/** "las 9:00 a.m." / "la 1:00 p.m.". */
const las = (hour: string) => (/^1:/.test(hour) ? `la ${hour}` : `las ${hour}`);

const alertas = (x: number) => `${n(x)} ${x === 1 ? "alerta" : "alertas"}`;
/** "en Ciudad de México" → "de Ciudad de México" after "los 2 Apple Store". */
const de = (label: string) => label.replace(/^en /, "de ");
/** The label as is for one store; otherwise "en los 2 Apple Store de Ciudad de México". */
const esWhere = (o: { one: boolean; stores: number; label: string }) => (o.one ? o.label : o.stores === 1 ? `en el Apple Store ${de(o.label)}` : `en los ${n(o.stores)} Apple Store ${de(o.label)}`);

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `No se ha registrado ningún resurtido ni agotamiento ${label} en los últimos ${n(days)} días: la gráfica se llena a partir del primero.`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `${reposiciones(restocks)} y ${agotamientos(soldouts)} ${label} en los últimos ${n(days)} días, ${activeDays === 1 ? "en un solo día" : `repartidos en ${dias(activeDays)}`}.`,
    busiest: (day: string, restocks: number) => <> El día con más fue el <b className="text-ink">{day}</b>, con {n(restocks)}.</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}: ${reposiciones(restocks)}, ${agotamientos(soldouts)}`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}: ${reposiciones(restocks)} · ${agotamientos(soldouts)}`,
    legendRestocks: "resurtidos",
    legendSoldouts: "agotamientos",
  },

  last24: {
    title: (label: string) => `Resurtidos del iPhone Duo ${label} en las últimas 24 horas`,
    asOf: (when: string) => `al ${when}`,
    localTime: (when: string) => `${when}, hora local`,
    anAppleStore: "un Apple Store",
    unknown: "En este momento no pudimos leer el conteo de las últimas 24 horas; la disponibilidad en vivo y el registro de resurtidos de esta página no se ven afectados.",
    none: (label: string, asOf: string) => <><b className="text-ink">Ningún resurtido del iPhone Duo {label} en las últimas 24 horas</b> (al {asOf}).</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>En las últimas 24 horas, el iPhone Duo se resurtió <b className="text-ink">{o.restocks === 1 ? "una vez" : `${n(o.restocks)} veces`} {o.one ? o.label : `en ${n(o.withStores)} de los ${n(o.allStores)} Apple Store ${o.label.replace(/^en /, "de ")}`}</b>; el último: <b className="text-ink">{o.config}</b>{o.store != null && <> en {o.store}</>}, el {o.when}, hora local.</>
    ),
    tileRestocks: "resurtidos confirmados · 24 h",
    tileConfigsBack: "configuraciones que volvieron",
    tileStores: (cfgs: number, allConfigs: number) => `tiendas con resurtido${cfgs ? ` · ${n(cfgs)} de ${configs(allConfigs)}` : ""}`,
    tileLatest: (config: string, store: string | null) => <>el último · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>el anterior · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "no hay ninguno anterior registrado",
    caption: (label: string, asOf: string) => `Resurtidos confirmados de cada configuración del iPhone Duo ${label}, últimas 24 horas, al ${asOf}`,
    thConfig: "Configuración",
    thRestocks: "Resurtidos",
    thStores: "Tiendas",
    thLast: "Último resurtido (hora local)",
    thNow: "Disponible ahora",
    ofStores: (k: number, total: number) => `${n(k)} de ${n(total)}`,
    noneIn24: "ninguno en 24 h",
    yes: "sí",
    no: "no",
    countedTitle: "Cómo contamos los resurtidos",
    counted: "Son revisiones propias de PickupChecker sobre la recolección en la tienda de apple.com: cada tienda cada 15 segundos; las que tienen alertas, cada 5. Un resurtido solo se registra cuando dos revisiones coinciden; la primera vez que vemos una tienda no cuenta, y nunca mezclamos datos de otros rastreadores.",
    alert: (label: string | null) => `Avísame${label != null ? ` ${label}` : ""} → el próximo, en segundos`,
  },

  clock: {
    none: (label: string, days: number) => `Aún no hay resurtidos registrados ${label} en los últimos ${n(days)} días.`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `${reposiciones(total)} ${label} en los últimos ${n(days)} días${dates != null ? ` (en ${dias(dates)})` : ""}: aún muy pocos para hablar de un patrón.`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>{reposiciones(total)} {label} en los últimos {n(days)} días. La mayoría llega hacia <b className="text-ink">{las(hour)}</b>, hora local{day ? <>, y el <b className="text-ink">{day}</b> es el día con más</> : null}.</>
    ),
    byHour: (zone: string) => `Por hora · ${zone}`,
    byWeekday: "Por día de la semana",
    barReported: (k: number) => ` (+${n(k)} según otros rastreadores)`,
    barReportedTitle: (bar: string, k: number) => `${bar}: ${n(k)} según otros rastreadores`,
    legendOurs: "Confirmados por PickupChecker",
  },

  feed: {
    empty: "Aún no hay resurtidos registrados.",
    available: "Disponible",
    soldOut: "Agotado",
    soldOutAt: (time: ReactNode) => <>agotado {time}</>,
    since: (time: ReactNode) => <>desde {time}</>,
    restockedAt: (time: ReactNode) => <>resurtido {time}</>,
    mapAria: (store: string) => `Ver ${store} en el mapa`,
    map: "Mapa",
    buyAria: (model: string, config: string) => `Comprar ${el(model)} ${config} en apple.com`,
    buy: "Comprar en apple.com",
  },

  byConfig: {
    empty: (label: string, days: number) => `Ninguna configuración se ha resurtido ${label} en los últimos ${n(days)} días, así que aún no hay clasificación.`,
    intro: (label: string, days: number) => `Qué configuraciones volvieron ${label} en los últimos ${n(days)} días, de más a menos frecuentes.`,
    times: (k: number) => `${n(k)}×`,
    alert: "Avísame",
  },

  sellout: {
    typical: (label: string, band: string) => `Un resurtido típico del iPhone Duo ${label} se agotó en unos ${band}.`,
    half: (label: string, duration: string) => `La mitad de los resurtidos ${label} se agotaron en menos de ${duration}.`,
    none: (label: string, days: number) => `Aún no se ha agotado ningún resurtido ${label} en los últimos ${n(days)} días.`,
    whatDuo: "iPhone Duo",
    whatAll: "todos los iPhone",
    definition: "El tiempo disponible es cuánto tiempo mostró la página de recolección de Apple la configuración como disponible, acotado por dos de nuestras revisiones; no indica cuántos teléfonos se vendieron ni qué tan rápido tienes que ser.",
    tileHalf: (what: string) => <>la mitad, agotada en · {what}</>,
    tileWithin30: "agotados en 30 s",
    tileWithin60: "agotados en 1 min",
    tileFastest: (k: number, days: number) => <>el más rápido · {reposiciones(k)} {v(k, "agotado", "agotados")}, {n(days)} d</>,
    caption: (days: number) => `Por iPhone, últimos ${n(days)} días`,
    thIphone: "iPhone",
    thSoldOut: "Agotados",
    thHalf: "La mitad, agotada en",
    thWithin30: "≤ 30 s",
    thWithin60: "≤ 1 min",
    thFastest: "El más rápido",
    each: "Resurtido por resurtido",
    barNote: (full: string) => `barra = segundos disponible · llena a los ${full}`,
    stillListed: (duration: string) => `aún disponible · ${duration}`,
    approx: (r: string) => `≈ ${r}`,
    measuredTitle: "Cómo se mide",
    measured: (estimated: boolean) =>
      `«Agotado en 45–60 s» significa que la configuración seguía disponible en nuestra revisión 45 segundos después de verla por primera vez y ya no estaba en la de los 60 segundos. Las tiendas con alertas se revisan cada 5 segundos y el resto cada 15, así que ese es el ancho de cada intervalo${estimated ? "; ≈ marca resurtidos anteriores a que guardáramos la última revisión, acotados por la ronda de 15 segundos" : ""}. Una disponibilidad más corta que una revisión puede aparecer y desaparecer entre dos de ellas, así que la proporción real agotada en 30 segundos es mayor de lo que se ve.`,
  },

  configTable: {
    title: "Todas las configuraciones de esta tienda",
    titleAt: (store: string) => `Todas las configuraciones en ${store}`,
    lookupOff: (hasRows: boolean) => `Apple no ofrece en este momento consultas de recolección en esta tienda${hasRows ? " (abajo, las últimas respuestas que dio)" : ""}`,
    tracked: (k: number) => `${configs(k)} seguidas`,
    firstSweep: "Primera ronda en curso: los estados aparecen en menos de un minuto",
    inStock: (k: number, total: number) => `${n(k)} de ${n(total)} disponibles`,
    available: "Disponible",
    unavailable: "No disponible",
    noLookup: "sin consulta de recolección",
    notChecked: "aún sin revisar",
    since: (ago: ReactNode) => <>desde {ago}</>,
    lastAvailable: (ago: ReactNode) => <>disponible por última vez {ago}</>,
    neverHere: "nunca visto disponible aquí",
    buy: "Comprar",
    alertAria: (model: string, config: string, store: string) => `Avísame cuando ${el(model)} ${config} esté disponible en ${store}`,
    alert: "Avísame →",
  },

  matrix: {
    store: "Tienda",
    checked: "Revisado",
    cellTitle: (model: string, k: number, total: number) => `${model}: ${n(k)} de ${configs(total)} disponibles`,
  },

  nearby: {
    duo: (short: string, k: number) => `${short} · ${n(k)}`,
    noDuo: (short: string) => `sin ${short}`,
  },

  stockByModel: {
    availableNow: (k: number, total: number) => `${n(k)} de ${configs(total)} ${v(k, "disponible", "disponibles")} ahora`,
    noneNow: (total: number) => `ninguna de ${configs(total)} en este momento`,
    lookupOff: "Apple no ofrece en este momento consultas de recolección aquí",
    notChecked: "aún sin revisar",
    more: (k: number) => `+${n(k)}`,
    checked: (ago: ReactNode) => <>revisado {ago}</>,
    alert: "Avísame →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>Revisado {ago} · {CHECK_NOTE}</>,
    map: "Ver en el mapa",
    alert: "Avísame aquí",
    alsoIn: (region: string) => `También en ${region}`,
    acrossLine: "Tiendas más cercanas al otro lado del límite estatal",
    elsewhere: "Tiendas más cercanas en otras zonas",
  },

  hours: {
    title: "Horario",
    local: (zone: string) => `Hora local · ${zone}`,
    today: (hours: string, week: string) => ` · hoy ${hours} · ${week}`,
    directions: "Cómo llegar",
    applePage: "Página de la tienda en apple.com",
    liveMap: "Mapa en vivo",
    storePage: "Página de la tienda",
    closed: "Cerrado",
    everyDay: (hours: string) => `Todos los días ${hours}`,
    openNow: (closes: string) => `Abierto ahora · cierra a ${las(closes)}`,
    opensAt: (opens: string) => `Abre a ${las(opens)}`,
    closedToday: (next: string | null) => (next ? `Cerrado hoy · abre ${next}` : "Cerrado hoy"),
    closedNow: (next: string | null) => (next ? `Cerrado ahora · abre ${next}` : "Cerrado ahora"),
    nextOpen: (day: string | null, time: string) => `${day ?? "mañana"} a ${las(time)}`,
  },

  liveStats: {
    inStock: "Disponible ahora",
    storesWith: "Tiendas con disponibilidad",
    lastCheck: "Última revisión",
    none: "—",
  },

  board: {
    summary: (k: number, stores: number, short: string) => `${n(k)} de ${tiendas(stores)} ${v(k, "tiene", "tienen")} ${el(short)} disponible`,
    lastCheck: (ago: ReactNode) => <>Última revisión {ago}</>,
    firstSweep: "Primera ronda en curso.",
    noneListed: (model: string, storage: string | null, color: string | null) => `Ninguna tienda tiene ahora ${el(model)}${storage ? ` ${storage}` : ""}${color ? ` en ${color}` : ""}.`,
    more: (k: number) => `+${n(k)}`,
    seen: (ago: ReactNode) => <>Visto {ago}</>,
    loading: "Cargando disponibilidad",
  },
  duoNow: {
    eyebrow: (label) => `iPhone Duo ${label} en este momento`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: el Apple Store {de(o.label)} no tiene ningún iPhone Duo disponible para recoger.</>
      : <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: ninguno de los {n(o.n)} Apple Store {de(o.label)} tiene un iPhone Duo disponible para recoger.</>),
    notNowOne: (o) => <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: {o.name} no tiene ninguna configuración del iPhone Duo disponible para recoger.</>,
    inStock: (o) => <><b className="text-ink">Hay disponibilidad al {o.stamp}</b>: {n(o.k)} de {n(o.n)} Apple Store {o.label} {v(o.k, "tiene", "tienen")} un iPhone Duo disponible para recoger — {o.list}.</>,
    inStockOne: (o) => <><b className="text-ink">Hay disponibilidad al {o.stamp}</b>: {o.name} tiene {n(o.k)} de {configs(o.total)} del iPhone Duo {v(o.k, "disponible", "disponibles")} para recoger — {o.list}.</>,
    storeItem: (store, cfgs, ago) => <>{store} ({configs(cfgs)}{ago ? `, visto ${ago}` : ""})</>,
    configItem: (config, ago) => <>{config}{ago ? ` (vista ${ago})` : ""}</>,
    lastIn: (o) => <>{`${femVersion(o.config) ? "Última" : "Último"} disponible: `}<b className="text-ink">{o.config}</b>{o.store != null && <> en {o.store}</>}, el {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label, since) => `Ningún resurtido del iPhone Duo confirmado ${label} desde que empezó el seguimiento, el ${since}.`,
    others: (o) => (o.one
      ? `El iPhone 18 Pro está disponible aquí en ${n(o.pro)} de ${configs(o.configs)}; el 18 Pro Max, en ${n(o.max)}.`
      : `El iPhone 18 Pro está en ${n(o.pro)} de esas tiendas; el 18 Pro Max, en ${n(o.max)}.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>Al {o.stamp}: {o.name} respondió a nuestra revisión en el último minuto.</>
        : <>Al {o.stamp}: sin respuesta de {o.name} en el último minuto — estado desconocido, no se cuenta como agotado.</>)
      : <>Al {o.stamp}: {n(o.fresh)} de {n(o.total)} tiendas {v(o.fresh, "respondió", "respondieron")} en el último minuto{o.stale > 0 ? `; ${n(o.stale)} sin respuesta reciente — estado desconocido, no se ${v(o.stale, "cuenta como agotada", "cuentan como agotadas")}` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `${o.name} todavía no ha respondido a ninguna revisión — estado desconocido, no se cuenta como agotado.`
      : `Ninguna de las ${n(o.total)} tiendas ha respondido todavía a una revisión — estado desconocido, nada se cuenta como agotado.`),
    howCounted: (o) => {
      const base = "Un resurtido solo cuenta tras dos respuestas coincidentes (las primeras detecciones no cuentan); el tiempo disponible queda acotado entre la última revisión que aún veía la configuración y la primera que ya no la veía. Las revisiones están previstas cada 5 s en las tiendas con alerta y cada 15 s en todas las tiendas";
      const lanes = [
        o.fast && `${o.fast.p50} de mediana en las tiendas con alerta (p95 ${o.fast.p95}, ${n(o.fast.n)} intervalos${o.fast.slow ? "; más lento de lo previsto" : ""})`,
        o.round && `${o.round.p50} por ronda completa (p95 ${o.round.p95}, ${n(o.round.n)} rondas${o.round.slow ? "; más lento de lo previsto" : ""})`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}.`;
      const win = o.win.days ? `los últimos ${n(o.win.days)} días` : o.win.hours && o.win.hours > 1 ? `las últimas ${n(o.win.hours)} horas` : "la última hora";
      return `${base}; medido en ${win}: ${lanes.join(" y ")}.`;
    },
    howLink: "Cómo medimos →",
    sec: (x) => `${x} s`,
    technique: "PickupChecker consulta la disponibilidad de recolección en la tienda de Apple en cada Apple Store: cada 5 segundos en las tiendas con alertas de miembros y cada 15 segundos en todas. Un resurtido solo cuenta tras dos respuestas coincidentes (sin contar las primeras detecciones); el tiempo disponible queda acotado entre la última revisión que aún veía la configuración y la primera que ya no la veía.",
    tShare: (range) => `de los resurtidos en la franja ${range}`,
    tBusiest: (count) => `hora con más · ${reposiciones(count)}`,
    tHalf: "mediana de tiempo disponible",
    tSince: (date) => `resurtidos confirmados desde el ${date}`,
    tToday: "hoy, hasta ahora",
    mostOften: (config, k, total) => `sobre todo ${config} (${n(k)} de ${n(total)})`,
    /** Los nombres de las zonas horarias de EE. UU. solo sirven en inglés: aquí siempre "hora local". */
    zone: (tz: string | null): string => {
      void tz;
      return "hora local";
    },
    factsTitle: (label) => `Datos clave: iPhone Duo ${label}`,
    fN: (o) => <>PickupChecker ha confirmado <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "resurtido" : "resurtidos"} del iPhone Duo {esWhere(o)} desde el {o.since}, en {o.days === 1 ? "un solo día" : `${n(o.days)} días distintos`}.</>,
    fShare: (o) => <>El <b className="text-ink">{o.pct}</b> de los {reposiciones(o.n)} del iPhone Duo {o.label} desde el {o.since} se produjo en la franja {o.range}, {o.zone}; la hora con más fue {o.busiest} ({reposiciones(o.busiestN)}).</>,
    fTooFew: (o) => `${reposiciones(o.n)} del iPhone Duo ${v(o.n, "confirmado", "confirmados")} ${o.label} en ${dias(o.days)}: todavía son pocos para indicar una hora habitual; PickupChecker espera a reunir ${n(o.min)} resurtidos en ${n(o.minDays)} días distintos.`,
    fMedian: (o) => <>La mediana del tiempo que un iPhone Duo {o.label} estuvo disponible en la página de recolección de Apple es de <b className="text-ink">unos {o.median}</b> ({n(o.n)} apariciones medidas desde el {o.since}).</>,
    fTop: (o) => <>La configuración del iPhone Duo que más veces se ha resurtido {o.label} es <b className="text-ink">{o.config}</b>: {n(o.k)} de {reposiciones(o.n)} ({o.pct}) desde el {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Hoy ({o.date}, hora local), PickupChecker lleva {v(o.n, "confirmado", "confirmados")} <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "resurtido" : "resurtidos"} del iPhone Duo {o.label}.</>
      : <>Hoy ({o.date}, hora local), PickupChecker todavía no ha confirmado ningún resurtido del iPhone Duo {o.label}.</>),
    hourByHour: "Hora por hora, tienda por tienda →",
    lastThree: (k, label) => (k === 1 ? `El último resurtido del iPhone Duo ${label}` : `Los últimos ${n(k)} resurtidos del iPhone Duo ${label}`),
    secs: (x) => `${n(x)} s`,
    mins: (x) => `${n(x)} min`,
    listedRange: (low, high) => `disponible ${low}–${high}`,
    listedAbout: (x) => `disponible unos ${x}`,
    stillListed: (x) => `sigue disponible (${x})`,
    ago: (x) => `hace ${x}`,
    alerts: (o) => (o.one
      ? `En los últimos ${n(o.days)} días, PickupChecker envió ${alertas(o.sent)} a sus miembros por resurtidos del iPhone Duo ${o.label}.`
      : `En los últimos ${n(o.days)} días, PickupChecker envió ${alertas(o.sent)} a sus miembros por resurtidos del iPhone Duo en ${n(o.stores)} de ${n(o.total)} Apple Store ${de(o.label)}.`),
    alertMe: (label) => `Avísame ${label}`,
    unknown: "En este momento no pudimos leer el patrón de resurtidos; la disponibilidad en vivo de esta página no se ve afectada.",
    allModels: (o) => `Los tres iPhone: ${reposiciones(o.n)} en ${dias(o.days)}${o.peak ? `, sobre todo hacia ${o.peak}` : ""}.`,
  },
  /**
   * GearNow: duoNow's block with the product as a parameter. `name` begins with "Apple" or "Mac": an Apple product
   * takes "el" / "del" (el Apple TV 4K, el Apple HomeView), a Mac "la" / "de la" (la Mac Studio, as Apple México
   * writes it) — words.ts el() / del() / al() choose, elW() / delW() give the word alone inside JSX. No adjective or
   * participle agrees with the product ("disponible" has one form; "confirmado" agrees with "resurtido"). With
   * `total` > 1 the count is of "versiones".
   */
  gearNow: {
    eyebrow: (name, label) => `${name} ${label} en este momento`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: el Apple Store {de(o.label)}{` no tiene ${elW(o.name)} `}{o.name} disponible para recoger.</>
      : <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: ninguno de los {n(o.n)} Apple Store {de(o.label)}{` tiene ${elW(o.name)} `}{o.name} disponible para recoger.</>),
    notNowOne: (o) => <><b className="text-ink">Sin disponibilidad al {o.stamp}</b>: {o.store} {o.total > 1 ? `no tiene ninguna versión ${del(o.name)} disponible` : `no tiene ${el(o.name)} disponible`} para recoger.</>,
    inStock: (o) => <><b className="text-ink">Hay disponibilidad al {o.stamp}</b>: {n(o.k)} de {n(o.n)} Apple Store {o.label} {v(o.k, "tiene", "tienen")}{` ${elW(o.name)} `}{o.name} disponible para recoger — {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">Hay disponibilidad al {o.stamp}</b>: {o.store} tiene {n(o.k)} de {n(o.total)}{` versiones ${delW(o.name)} `}{o.name} {v(o.k, "disponible", "disponibles")} para recoger — {o.list}.</>
      : <><b className="text-ink">Hay disponibilidad al {o.stamp}</b>: {o.store}{` tiene ${elW(o.name)} `}{o.name} disponible para recoger.</>),
    storeItem: (store, cfgs, total) => (total > 1 ? <>{store} ({n(cfgs)} de {n(total)} versiones)</> : <>{store}</>),
    neverYet: (o) => `Ningún resurtido ${del(o.name)} confirmado ${o.label} desde que empezó el seguimiento, el ${o.since}.`,
    factsTitle: (name, label) => `Datos clave: ${name} ${label}`,
    fN: (o) => <>PickupChecker ha confirmado <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "resurtido" : "resurtidos"}{` ${delW(o.name)} `}{o.name} {esWhere(o)} desde el {o.since}, en {o.days === 1 ? "un solo día" : `${n(o.days)} días distintos`}.</>,
    fShare: (o) => <>El <b className="text-ink">{o.pct}</b> de los {reposiciones(o.n)}{` ${delW(o.name)} `}{o.name} {o.label} desde el {o.since} se produjo en la franja {o.range}, {o.zone}; la hora con más fue {o.busiest} ({reposiciones(o.busiestN)}).</>,
    fTooFew: (o) => `${reposiciones(o.n)} ${del(o.name)} ${v(o.n, "confirmado", "confirmados")} ${o.label} en ${dias(o.days)}: todavía son pocos para indicar una hora habitual; PickupChecker espera a reunir ${n(o.min)} resurtidos en ${n(o.minDays)} días distintos.`,
    fMedian: (o) => <>{`La mediana del tiempo que ${elW(o.name)} `}{o.name} {o.label} estuvo disponible en la página de recolección de Apple es de <b className="text-ink">unos {o.median}</b> ({n(o.n)} apariciones medidas desde el {o.since}).</>,
    fTop: (o) => <>{`La versión ${delW(o.name)} `}{o.name} que más veces se ha resurtido {o.label} es <b className="text-ink">{o.config}</b>: {n(o.k)} de {reposiciones(o.n)} ({o.pct}) desde el {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Hoy ({o.date}, hora local), PickupChecker lleva {v(o.n, "confirmado", "confirmados")} <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "resurtido" : "resurtidos"}{` ${delW(o.name)} `}{o.name} {o.label}.</>
      : <>Hoy ({o.date}{`, hora local), PickupChecker todavía no ha confirmado ningún resurtido ${delW(o.name)} `}{o.name} {o.label}.</>),
    fPrice: (o) => <>{`El precio de Apple para ${elW(o.name)} `}{o.name} es de <b className="text-ink">{o.price}</b> ({o.note}), el mismo en todos los Apple Store y en apple.com.</>,
    lastThree: (k, name, label) => (k === 1 ? `El último resurtido ${del(name)} ${label}` : `Los últimos ${n(k)} resurtidos ${del(name)} ${label}`),
    storeTitle: (store) => `Recolección en ${store}: dirección y horario`,
  },
  /**
   * GearTimes: the restock-times page of a gearNow product in one place (title, question headings, table words, FAQ,
   * link labels). `name` and `label` as in gearNow: "el" / "del" before an Apple product, "la" / "de la" before a Mac
   * (words.ts), and "se resurte" / "resurtidos del", so no adjective or participle agrees with the product. No check
   * interval and no price here.
   */
  gearTimes: {
    title: (name, label) => `¿Cuándo se resurte ${el(name)} ${label}? Hora por hora`,
    titleShort: (name, label) => `¿Cuándo se resurte ${el(name)} ${label}?`,
    h1: (name, label) => `¿Cuándo se resurte ${el(name)} ${label}?`,
    crumb: "Horas de resurtido",
    description: (o) => (o.n === 0
      ? `Por ahora no hay ningún resurtido ${del(o.name)} confirmado ${o.label} desde el ${o.since}. Cada resurtido aparece aquí por hora, por día y por Apple Store en cuanto PickupChecker lo confirma.`
      : o.pct && o.range
        ? `El ${o.pct} de los ${reposiciones(o.n)} ${del(o.name)} confirmados ${o.label} desde el ${o.since} se produjo en la franja ${o.range}, hora local de la tienda. Hora por hora, día a día, tienda por tienda.`
        : `${reposiciones(o.n)} ${del(o.name)} ${v(o.n, "confirmado", "confirmados")} ${o.label} desde el ${o.since}, en ${dias(o.days)}: por hora, por día y por Apple Store, según las revisiones propias de PickupChecker en la página de recolección de Apple.`),
    updated: (stamp, since) => <>Última actualización: {stamp} · seguimiento desde el {since}</>,
    h2: {
      now: (name, label) => `¿Hay disponibilidad ${del(name)} ${label} en este momento?`,
      hours: (name, label) => `¿A qué hora se resurte ${el(name)} ${label}?`,
      days: (name, label) => `¿Qué días se ha resurtido ${el(name)} ${label}?`,
      stores: (name, label) => `¿Qué Apple Store resurten más ${el(name)} ${label}?`,
      places: (name, label) => `¿Dónde se resurte más ${el(name)} ${label}?`,
      versions: (name, label) => `¿Qué versión ${del(name)} se resurte más ${label}?`,
      lasts: (name, label) => `¿Cuánto dura un resurtido ${del(name)} ${label}?`,
      elsewhere: (name) => `¿Cuándo se resurte ${el(name)} en otros lugares?`,
      otherVersions: (name) => `¿Cuándo se resurte cada versión ${del(name)}?`,
      more: (name) => `¿Qué más hay sobre ${el(name)}?`,
    },
    nav: { now: "En este momento", hours: "Hora del día", days: "Día a día", stores: "Por tienda", places: "Por lugar", versions: "Por versión", lasts: "Cuánto dura", faq: "Preguntas" },
    daysLead: (o) => <>En <b className="text-ink">{n(o.days)} de {v(o.tracked, "1 día", `los ${n(o.tracked)} días`)}</b> desde el {o.since}{` hubo al menos un resurtido ${delW(o.name)} `}{o.name} confirmado {o.label}.</>,
    most: (o) => <><b className="text-ink">{o.who}</b>{` tiene el mayor número de resurtidos ${delW(o.name)} `}{o.name} confirmados {o.label}: {n(o.k)} de {n(o.n)}.</>,
    lastsTooFew: (o) => (o.n === 0
      ? `Todavía no se ha medido ninguna aparición ${del(o.name)} ${o.label} desde el resurtido hasta el agotamiento; PickupChecker solo da una mediana a partir de ${n(o.min)} apariciones medidas.`
      : `Por ahora se ${v(o.n, "ha medido", "han medido")} ${n(o.n)} ${v(o.n, "aparición", "apariciones")} ${del(o.name)} ${o.label} desde el resurtido hasta el agotamiento; PickupChecker solo da una mediana a partir de ${n(o.min)} apariciones medidas.`),
    head: {
      hour: "Hora local", restocks: "Resurtidos", share: "Porcentaje", date: "Fecha", stores: "Tiendas", busiest: "Hora con más resurtidos",
      store: "Apple Store", city: "Ciudad", place: "Lugar", version: "Versión", last: "Último resurtido", now: "Tiendas con disponibilidad ahora",
    },
    soFar: "por ahora",
    localNote: "Las horas y las fechas corresponden a la hora local de cada tienda.",
    faq: {
      scheduleQ: (name, label) => `¿Hay un calendario fijo de resurtidos ${del(name)} ${label}?`,
      scheduleA: (fact) => `No: Apple no publica ningún calendario de resurtidos de sus tiendas. ${fact} Son observaciones propias y confirmadas de PickupChecker en la página de recolección de Apple, nunca una promesa del próximo resurtido.`,
      whenQ: (name, label) => `¿A qué hora conviene revisar si hay disponibilidad ${del(name)} ${label}?`,
      whenA: (o) => `Si revisas a mano, entra a apple.com en la franja ${o.range}, ${o.zone}, con la recolección en la tienda seleccionada: en esa franja se concentra hasta ahora el ${o.pct} de los resurtidos. Una alerta vigila el resto de las horas.`,
      whenNone: (o) => `Todavía no hay una hora habitual ${o.label}: PickupChecker solo la indica a partir de ${n(o.min)} resurtidos en ${n(o.minDays)} días distintos. Hasta entonces, una alerta en las tiendas a tu alcance vigila por ti las 24 horas.`,
      sinceQ: (name, label) => `¿Desde cuándo le da seguimiento PickupChecker ${al(name)} ${label}?`,
      sinceA: (o) => `Desde el ${o.since}. Cada cifra de esta página dice en cuántos resurtidos se apoya: una hora habitual solo se indica a partir de ${n(o.min)} resurtidos en ${n(o.minDays)} días distintos, y una mediana de tiempo disponible, solo a partir de ${n(o.medianMin)} apariciones medidas.`,
      alertQ: (name, label) => `¿Puedo recibir una alerta cuando se resurta ${el(name)} ${label}?`,
      alertA: (name) => `Sí. Elige ${el(name)} y los Apple Store a tu alcance, y PickupChecker te envía una notificación push en cuanto aparece disponible para recoger en uno de ellos. Después, la reserva la haces tú en apple.com; PickupChecker es independiente y no está afiliado a Apple.`,
      countQ: (name) => `¿Cómo se cuenta un resurtido ${del(name)}?`,
    },
    links: {
      live: (name, label) => `Disponibilidad en vivo ${del(name)} ${label}`,
      times: (name, label) => `Horas de resurtido ${del(name)} ${label}`,
    },
    ld: {
      name: (name, label) => `Horas de resurtido ${del(name)} en los Apple Store ${de(label).replace(/^de el /, "del ")}`,
      variables: ["hora local de la tienda", "fecha local", "Apple Store", "versión", "resurtidos confirmados", "segundos disponible antes de agotarse"],
    },
  },
};
