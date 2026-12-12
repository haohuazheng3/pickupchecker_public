/**
 * Spanish (Spain): modules — the restock, store and stock modules. `label` arrives with its preposition
 * ("en Madrid", "en Apple Puerta del Sol", "aquí"); numbers raw (formatted here), durations and times formatted.
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { n, reposiciones, dias, tiendas, v } from "./words";

const agotamientos = (x: number) => `${n(x)} ${x === 1 ? "agotamiento" : "agotamientos"}`;
const configs = (x: number) => `${n(x)} ${x === 1 ? "configuración" : "configuraciones"}`;
const CHECK_NOTE = "cada 15 s; 5 s con alerta";
/** "las 9:00" / "la 1:00". */
const las = (hour: string) => (/^1:/.test(hour) ? `la ${hour}` : `las ${hour}`);

const alertas = (x: number) => `${n(x)} ${x === 1 ? "alerta" : "alertas"}`;
/** "en Madrid" → "de Madrid" after "los 12 Apple Store". */
const de = (label: string) => label.replace(/^en /, "de ");
/** The label as is for one store; otherwise "en los 12 Apple Store de Madrid". */
const esWhere = (o: { one: boolean; stores: number; label: string }) => (o.one ? o.label : o.stores === 1 ? `en el Apple Store ${de(o.label)}` : `en los ${n(o.stores)} Apple Store ${de(o.label)}`);

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `No se ha registrado ninguna reposición ni agotamiento ${label} en los últimos ${n(days)} días: el gráfico se rellena desde el primero.`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `${reposiciones(restocks)} y ${agotamientos(soldouts)} ${label} en los últimos ${n(days)} días, ${activeDays === 1 ? "en un solo día" : `repartidos en ${dias(activeDays)}`}.`,
    busiest: (day: string, restocks: number) => <> El día con más fue el <b className="text-ink">{day}</b>, con {n(restocks)}.</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}: ${reposiciones(restocks)}, ${agotamientos(soldouts)}`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}: ${reposiciones(restocks)} · ${agotamientos(soldouts)}`,
    legendRestocks: "reposiciones",
    legendSoldouts: "agotamientos",
  },

  last24: {
    title: (label: string) => `Reposiciones del iPhone Duo ${label} en las últimas 24 horas`,
    asOf: (when: string) => `a fecha de ${when}`,
    localTime: (when: string) => `${when}, hora local`,
    anAppleStore: "un Apple Store",
    unknown: "Ahora mismo no hemos podido leer el recuento de las últimas 24 horas; el stock en directo y el registro de reposiciones de esta página no se ven afectados.",
    none: (label: string, asOf: string) => <><b className="text-ink">Ninguna reposición del iPhone Duo {label} en las últimas 24 horas</b> (a fecha de {asOf}).</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>En las últimas 24 horas, el iPhone Duo se ha repuesto <b className="text-ink">{o.restocks === 1 ? "una vez" : `${n(o.restocks)} veces`} {o.one ? o.label : `en ${n(o.withStores)} de los ${n(o.allStores)} Apple Store ${o.label.replace(/^en /, "de ")}`}</b>; la última: <b className="text-ink">{o.config}</b>{o.store != null && <> en {o.store}</>}, el {o.when}, hora local.</>
    ),
    tileRestocks: "reposiciones confirmadas · 24 h",
    tileConfigsBack: "configuraciones que han vuelto",
    tileStores: (cfgs: number, allConfigs: number) => `tiendas con reposición${cfgs ? ` · ${n(cfgs)} de ${configs(allConfigs)}` : ""}`,
    tileLatest: (config: string, store: string | null) => <>la última · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>la anterior · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "no hay ninguna anterior registrada",
    caption: (label: string, asOf: string) => `Reposiciones confirmadas de cada configuración del iPhone Duo ${label}, últimas 24 horas, a fecha de ${asOf}`,
    thConfig: "Configuración",
    thRestocks: "Reposiciones",
    thStores: "Tiendas",
    thLast: "Última reposición (hora local)",
    thNow: "En stock ahora",
    ofStores: (k: number, total: number) => `${n(k)} de ${n(total)}`,
    noneIn24: "ninguna en 24 h",
    yes: "sí",
    no: "no",
    countedTitle: "Cómo contamos las reposiciones",
    counted: "Son comprobaciones propias de PickupChecker sobre la recogida en tienda de apple.com: cada tienda cada 15 segundos; las que tienen alertas, cada 5. Una reposición solo se registra cuando dos comprobaciones coinciden; la primera vez que vemos una tienda no cuenta, y nunca mezclamos datos de otros rastreadores.",
    alert: (label: string | null) => `Avísame${label != null ? ` ${label}` : ""} → la próxima, en segundos`,
  },

  clock: {
    none: (label: string, days: number) => `Aún no hay reposiciones registradas ${label} en los últimos ${n(days)} días.`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `${reposiciones(total)} ${label} en los últimos ${n(days)} días${dates != null ? ` (en ${dias(dates)})` : ""}: aún muy pocas para hablar de un patrón.`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>{reposiciones(total)} {label} en los últimos {n(days)} días. La mayoría llega hacia <b className="text-ink">{las(hour)}</b>, hora local{day ? <>, y el <b className="text-ink">{day}</b> es el día con más</> : null}.</>
    ),
    byHour: (zone: string) => `Por hora · ${zone}`,
    byWeekday: "Por día de la semana",
    barReported: (k: number) => ` (+${n(k)} según otros rastreadores)`,
    barReportedTitle: (bar: string, k: number) => `${bar}: ${n(k)} según otros rastreadores`,
    legendOurs: "Confirmadas por PickupChecker",
  },

  feed: {
    empty: "Aún no hay reposiciones registradas.",
    available: "Disponible",
    soldOut: "Agotado",
    soldOutAt: (time: ReactNode) => <>agotado {time}</>,
    since: (time: ReactNode) => <>desde {time}</>,
    restockedAt: (time: ReactNode) => <>repuesto {time}</>,
    mapAria: (store: string) => `Ver ${store} en el mapa`,
    map: "Mapa",
    buyAria: (model: string, config: string) => `Comprar el ${model} ${config} en apple.com`,
    buy: "Comprar en apple.com",
  },

  byConfig: {
    empty: (label: string, days: number) => `Ninguna configuración se ha repuesto ${label} en los últimos ${n(days)} días, así que aún no hay clasificación.`,
    intro: (label: string, days: number) => `Qué configuraciones han vuelto ${label} en los últimos ${n(days)} días, de más a menos frecuentes.`,
    times: (k: number) => `${n(k)}×`,
    alert: "Avísame",
  },

  sellout: {
    typical: (label: string, band: string) => `Una reposición típica del iPhone Duo ${label} se agotó en unos ${band}.`,
    half: (label: string, duration: string) => `La mitad de las reposiciones ${label} se agotaron en menos de ${duration}.`,
    none: (label: string, days: number) => `Aún no se ha agotado ninguna reposición ${label} en los últimos ${n(days)} días.`,
    whatDuo: "iPhone Duo",
    whatAll: "todos los iPhone",
    definition: "El tiempo disponible es cuánto tiempo mostró la página de recogida de Apple la configuración como disponible, acotado por dos de nuestras comprobaciones; no indica cuántos teléfonos se vendieron ni lo rápido que tienes que ser.",
    tileHalf: (what: string) => <>la mitad, agotada en · {what}</>,
    tileWithin30: "agotadas en 30 s",
    tileWithin60: "agotadas en 1 min",
    tileFastest: (k: number, days: number) => <>la más rápida · {reposiciones(k)} agotadas, {n(days)} d</>,
    caption: (days: number) => `Por iPhone, últimos ${n(days)} días`,
    thIphone: "iPhone",
    thSoldOut: "Agotadas",
    thHalf: "La mitad, agotada en",
    thWithin30: "≤ 30 s",
    thWithin60: "≤ 1 min",
    thFastest: "La más rápida",
    each: "Reposición a reposición",
    barNote: (full: string) => `barra = segundos disponible · llena a los ${full}`,
    stillListed: (duration: string) => `aún disponible · ${duration}`,
    approx: (r: string) => `≈ ${r}`,
    measuredTitle: "Cómo se mide",
    measured: (estimated: boolean) =>
      `«Agotado en 45–60 s» significa que la configuración seguía disponible en nuestra comprobación 45 segundos después de verla por primera vez y ya no estaba en la de los 60 segundos. Las tiendas con alertas se comprueban cada 5 segundos y el resto cada 15, así que ese es el ancho de cada intervalo${estimated ? "; ≈ marca reposiciones anteriores a que guardáramos la última comprobación, acotadas por la ronda de 15 segundos" : ""}. Una disponibilidad más corta que una comprobación puede aparecer y desaparecer entre dos de ellas, así que la proporción real agotada en 30 segundos es mayor de lo que se ve.`,
  },

  configTable: {
    title: "Todas las configuraciones de esta tienda",
    titleAt: (store: string) => `Todas las configuraciones en ${store}`,
    lookupOff: (hasRows: boolean) => `Apple no ofrece ahora mismo consultas de recogida en esta tienda${hasRows ? " (abajo, las últimas respuestas que dio)" : ""}`,
    tracked: (k: number) => `${configs(k)} seguidas`,
    firstSweep: "Primera ronda en curso: los estados aparecen en menos de un minuto",
    inStock: (k: number, total: number) => `${n(k)} de ${n(total)} en stock`,
    available: "Disponible",
    unavailable: "No disponible",
    noLookup: "sin consulta de recogida",
    notChecked: "aún sin comprobar",
    since: (ago: ReactNode) => <>desde {ago}</>,
    lastAvailable: (ago: ReactNode) => <>disponible por última vez {ago}</>,
    neverHere: "nunca visto en stock aquí",
    buy: "Comprar",
    alertAria: (model: string, config: string, store: string) => `Avísame cuando el ${model} ${config} esté disponible en ${store}`,
    alert: "Avísame →",
  },

  matrix: {
    store: "Tienda",
    checked: "Comprobado",
    cellTitle: (model: string, k: number, total: number) => `${model}: ${n(k)} de ${configs(total)} disponibles`,
  },

  nearby: {
    duo: (short: string, k: number) => `${short} · ${n(k)}`,
    noDuo: (short: string) => `sin ${short}`,
  },

  stockByModel: {
    availableNow: (k: number, total: number) => `${n(k)} de ${configs(total)} ${v(k, "disponible", "disponibles")} ahora`,
    noneNow: (total: number) => `ninguna de ${configs(total)} ahora mismo`,
    lookupOff: "Apple no ofrece ahora mismo consultas de recogida aquí",
    notChecked: "aún sin comprobar",
    more: (k: number) => `+${n(k)}`,
    checked: (ago: ReactNode) => <>comprobado {ago}</>,
    alert: "Avísame →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>Comprobado {ago} · {CHECK_NOTE}</>,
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
    liveMap: "Mapa en directo",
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
    inStock: "En stock ahora",
    storesWith: "Tiendas con stock",
    lastCheck: "Última comprobación",
    none: "—",
  },

  board: {
    summary: (k: number, stores: number, short: string) => `${n(k)} de ${tiendas(stores)} ${v(k, "tiene", "tienen")} el ${short} en stock`,
    lastCheck: (ago: ReactNode) => <>Última comprobación {ago}</>,
    firstSweep: "Primera ronda en curso.",
    noneListed: (model: string, storage: string | null, color: string | null) => `Ninguna tienda tiene ahora el ${model}${storage ? ` ${storage}` : ""}${color ? ` en ${color}` : ""}.`,
    more: (k: number) => `+${n(k)}`,
    seen: (ago: ReactNode) => <>Visto {ago}</>,
    loading: "Cargando stock",
  },
  duoNow: {
    eyebrow: (label) => `iPhone Duo ${label} ahora mismo`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: el Apple Store {de(o.label)} no tiene ningún iPhone Duo disponible para recoger.</>
      : <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: ninguno de los {n(o.n)} Apple Store {de(o.label)} tiene un iPhone Duo disponible para recoger.</>),
    notNowOne: (o) => <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: {o.name} no tiene ninguna configuración del iPhone Duo disponible para recoger.</>,
    inStock: (o) => <><b className="text-ink">En stock a fecha de {o.stamp}</b>: {n(o.k)} de {n(o.n)} Apple Store {o.label} {v(o.k, "tiene", "tienen")} un iPhone Duo disponible para recoger — {o.list}.</>,
    inStockOne: (o) => <><b className="text-ink">En stock a fecha de {o.stamp}</b>: {o.name} tiene {n(o.k)} de {configs(o.total)} del iPhone Duo {v(o.k, "disponible", "disponibles")} para recoger — {o.list}.</>,
    storeItem: (store, cfgs, ago) => <>{store} ({configs(cfgs)}{ago ? `, visto ${ago}` : ""})</>,
    configItem: (config, ago) => <>{config}{ago ? ` (vista ${ago})` : ""}</>,
    lastIn: (o) => <>Último en stock: <b className="text-ink">{o.config}</b>{o.store != null && <> en {o.store}</>}, el {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label, since) => `Ninguna reposición del iPhone Duo confirmada ${label} desde que empezó el seguimiento, el ${since}.`,
    others: (o) => (o.one
      ? `El iPhone 18 Pro está disponible aquí en ${n(o.pro)} de ${configs(o.configs)}; el 18 Pro Max, en ${n(o.max)}.`
      : `El iPhone 18 Pro está en ${n(o.pro)} de esas tiendas; el 18 Pro Max, en ${n(o.max)}.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>A fecha de {o.stamp}: {o.name} respondió a nuestra comprobación en el último minuto.</>
        : <>A fecha de {o.stamp}: sin respuesta de {o.name} en el último minuto — estado desconocido, no se cuenta como agotado.</>)
      : <>A fecha de {o.stamp}: {n(o.fresh)} de {n(o.total)} tiendas {v(o.fresh, "respondió", "respondieron")} en el último minuto{o.stale > 0 ? `; ${n(o.stale)} sin respuesta reciente — estado desconocido, no se ${v(o.stale, "cuenta como agotada", "cuentan como agotadas")}` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `${o.name} todavía no ha respondido a ninguna comprobación — estado desconocido, no se cuenta como agotado.`
      : `Ninguna de las ${n(o.total)} tiendas ha respondido todavía a una comprobación — estado desconocido, nada se cuenta como agotado.`),
    howCounted: (o) => {
      const base = "Una reposición solo cuenta tras dos respuestas coincidentes (las primeras detecciones no cuentan); el tiempo disponible queda acotado entre la última comprobación que aún veía la configuración y la primera que ya no la veía. Las comprobaciones están previstas cada 5 s en las tiendas con alerta y cada 15 s en todas las tiendas";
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
    technique: "PickupChecker consulta la disponibilidad para recoger en tienda de Apple en cada Apple Store: cada 5 segundos en las tiendas con alertas de miembros y cada 15 segundos en todas. Una reposición solo cuenta tras dos respuestas coincidentes (sin contar las primeras detecciones); el tiempo disponible queda acotado entre la última comprobación que aún veía la configuración y la primera que ya no la veía.",
    tShare: (range) => `de las reposiciones en la franja ${range}`,
    tBusiest: (count) => `hora con más · ${reposiciones(count)}`,
    tHalf: "mediana de tiempo disponible",
    tSince: (date) => `reposiciones confirmadas desde el ${date}`,
    tToday: "hoy, hasta ahora",
    mostOften: (config, k, total) => `sobre todo ${config} (${n(k)} de ${n(total)})`,
    /** Los nombres de las zonas horarias de EE. UU. solo sirven en inglés: aquí siempre "hora local". */
    zone: (tz: string | null): string => {
      void tz;
      return "hora local";
    },
    factsTitle: (label) => `Datos clave: iPhone Duo ${label}`,
    fN: (o) => <>PickupChecker ha confirmado <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "reposición" : "reposiciones"} del iPhone Duo {esWhere(o)} desde el {o.since}, en {o.days === 1 ? "un solo día" : `${n(o.days)} días distintos`}.</>,
    fShare: (o) => <>El <b className="text-ink">{o.pct}</b> de las {reposiciones(o.n)} del iPhone Duo {o.label} desde el {o.since} se produjo en la franja {o.range}, {o.zone}; la hora con más fue {o.busiest} ({reposiciones(o.busiestN)}).</>,
    fTooFew: (o) => `${reposiciones(o.n)} del iPhone Duo ${v(o.n, "confirmada", "confirmadas")} ${o.label} en ${dias(o.days)}: todavía son pocas para indicar una hora habitual; PickupChecker espera a reunir ${n(o.min)} reposiciones en ${n(o.minDays)} días distintos.`,
    fMedian: (o) => <>La mediana del tiempo que un iPhone Duo {o.label} estuvo disponible en la página de recogida de Apple es de <b className="text-ink">unos {o.median}</b> ({n(o.n)} apariciones medidas desde el {o.since}).</>,
    fTop: (o) => <>La configuración del iPhone Duo que más veces se ha repuesto {o.label} es <b className="text-ink">{o.config}</b>: {n(o.k)} de {reposiciones(o.n)} ({o.pct}) desde el {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Hoy ({o.date}, hora local), PickupChecker lleva {v(o.n, "confirmada", "confirmadas")} <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "reposición" : "reposiciones"} del iPhone Duo {o.label}.</>
      : <>Hoy ({o.date}, hora local), PickupChecker todavía no ha confirmado ninguna reposición del iPhone Duo {o.label}.</>),
    hourByHour: "Hora a hora, tienda por tienda →",
    lastThree: (k, label) => (k === 1 ? `La última reposición del iPhone Duo ${label}` : `Las últimas ${n(k)} reposiciones del iPhone Duo ${label}`),
    secs: (x) => `${n(x)} s`,
    mins: (x) => `${n(x)} min`,
    listedRange: (low, high) => `disponible ${low}–${high}`,
    listedAbout: (x) => `disponible unos ${x}`,
    stillListed: (x) => `sigue disponible (${x})`,
    ago: (x) => `hace ${x}`,
    alerts: (o) => (o.one
      ? `En los últimos ${n(o.days)} días, PickupChecker envió ${alertas(o.sent)} a sus miembros por reposiciones del iPhone Duo ${o.label}.`
      : `En los últimos ${n(o.days)} días, PickupChecker envió ${alertas(o.sent)} a sus miembros por reposiciones del iPhone Duo en ${n(o.stores)} de ${n(o.total)} Apple Store ${de(o.label)}.`),
    alertMe: (label) => `Avísame ${label}`,
    unknown: "Ahora mismo no hemos podido leer el patrón de reposiciones; el stock en directo de esta página no se ve afectado.",
    allModels: (o) => `Los tres iPhone: ${reposiciones(o.n)} en ${dias(o.days)}${o.peak ? `, sobre todo hacia ${o.peak}` : ""}.`,
  },
  /**
   * GearNow: duoNow's block with the product as a parameter. `name` begins with "Apple" or "Mac" and takes "el" /
   * "del" either way (el Apple TV 4K, el Apple HomeView, el Mac Studio: Apple España writes the Mac in the masculine,
   * unlike Apple México); no adjective or participle agrees with it. With `total` > 1 the count is of "versiones".
   */
  gearNow: {
    eyebrow: (name, label) => `${name} ${label} ahora mismo`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: el Apple Store {de(o.label)} no tiene el {o.name} disponible para recoger.</>
      : <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: ninguno de los {n(o.n)} Apple Store {de(o.label)} tiene el {o.name} disponible para recoger.</>),
    notNowOne: (o) => <><b className="text-ink">Sin stock a fecha de {o.stamp}</b>: {o.store} {o.total > 1 ? `no tiene ninguna versión del ${o.name} disponible` : `no tiene el ${o.name} disponible`} para recoger.</>,
    inStock: (o) => <><b className="text-ink">En stock a fecha de {o.stamp}</b>: {n(o.k)} de {n(o.n)} Apple Store {o.label} {v(o.k, "tiene", "tienen")} el {o.name} disponible para recoger — {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">En stock a fecha de {o.stamp}</b>: {o.store} tiene {n(o.k)} de {n(o.total)} versiones del {o.name} {v(o.k, "disponible", "disponibles")} para recoger — {o.list}.</>
      : <><b className="text-ink">En stock a fecha de {o.stamp}</b>: {o.store} tiene el {o.name} disponible para recoger.</>),
    storeItem: (store, cfgs, total) => (total > 1 ? <>{store} ({n(cfgs)} de {n(total)} versiones)</> : <>{store}</>),
    neverYet: (o) => `Ninguna reposición del ${o.name} confirmada ${o.label} desde que empezó el seguimiento, el ${o.since}.`,
    factsTitle: (name, label) => `Datos clave: ${name} ${label}`,
    fN: (o) => <>PickupChecker ha confirmado <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "reposición" : "reposiciones"} del {o.name} {esWhere(o)} desde el {o.since}, en {o.days === 1 ? "un solo día" : `${n(o.days)} días distintos`}.</>,
    fShare: (o) => <>El <b className="text-ink">{o.pct}</b> de las {reposiciones(o.n)} del {o.name} {o.label} desde el {o.since} se produjo en la franja {o.range}, {o.zone}; la hora con más fue {o.busiest} ({reposiciones(o.busiestN)}).</>,
    fTooFew: (o) => `${reposiciones(o.n)} del ${o.name} ${v(o.n, "confirmada", "confirmadas")} ${o.label} en ${dias(o.days)}: todavía son pocas para indicar una hora habitual; PickupChecker espera a reunir ${n(o.min)} reposiciones en ${n(o.minDays)} días distintos.`,
    fMedian: (o) => <>La mediana del tiempo que el {o.name} {o.label} estuvo disponible en la página de recogida de Apple es de <b className="text-ink">unos {o.median}</b> ({n(o.n)} apariciones medidas desde el {o.since}).</>,
    fTop: (o) => <>La versión del {o.name} que más veces se ha repuesto {o.label} es <b className="text-ink">{o.config}</b>: {n(o.k)} de {reposiciones(o.n)} ({o.pct}) desde el {o.since}.</>,
    fToday: (o) => (o.n > 0
      ? <>Hoy ({o.date}, hora local), PickupChecker lleva {v(o.n, "confirmada", "confirmadas")} <b className="text-ink">{n(o.n)}</b> {o.n === 1 ? "reposición" : "reposiciones"} del {o.name} {o.label}.</>
      : <>Hoy ({o.date}, hora local), PickupChecker todavía no ha confirmado ninguna reposición del {o.name} {o.label}.</>),
    fPrice: (o) => <>El precio de Apple para el {o.name} es de <b className="text-ink">{o.price}</b> ({o.note}), el mismo en todos los Apple Store y en apple.com.</>,
    lastThree: (k, name, label) => (k === 1 ? `La última reposición del ${name} ${label}` : `Las últimas ${n(k)} reposiciones del ${name} ${label}`),
    storeTitle: (store) => `Recogida en ${store}: dirección y horario`,
  },
  /**
   * GearTimes: the restock-times page of a gearNow product in one place (title, question headings, table words, FAQ,
   * link labels). `name` and `label` as in gearNow: "el" / "del" before the name (an Apple product or a Mac), and
   * "se repone" / "reposiciones del", so no adjective or participle agrees with the product. No check interval and no
   * price here.
   */
  gearTimes: {
    title: (name, label) => `¿Cuándo se repone el ${name} ${label}? Hora a hora`,
    titleShort: (name, label) => `¿Cuándo se repone el ${name} ${label}?`,
    h1: (name, label) => `¿Cuándo se repone el ${name} ${label}?`,
    crumb: "Horas de reposición",
    description: (o) => (o.n === 0
      ? `Por ahora no hay ninguna reposición del ${o.name} confirmada ${o.label} desde el ${o.since}. Cada reposición aparece aquí por hora, por día y por Apple Store en cuanto PickupChecker la confirma.`
      : o.pct && o.range
        ? `El ${o.pct} de las ${reposiciones(o.n)} del ${o.name} confirmadas ${o.label} desde el ${o.since} se produjo en la franja ${o.range}, hora local de la tienda. Hora a hora, día a día, tienda por tienda.`
        : `${reposiciones(o.n)} del ${o.name} ${v(o.n, "confirmada", "confirmadas")} ${o.label} desde el ${o.since}, en ${dias(o.days)}: por hora, por día y por Apple Store, según las comprobaciones propias de PickupChecker en la página de recogida de Apple.`),
    updated: (stamp, since) => <>Última actualización: {stamp} · seguimiento desde el {since}</>,
    h2: {
      now: (name, label) => `¿Hay stock del ${name} ${label} ahora mismo?`,
      hours: (name, label) => `¿A qué hora se repone el ${name} ${label}?`,
      days: (name, label) => `¿Qué días se ha repuesto el ${name} ${label}?`,
      stores: (name, label) => `¿Qué Apple Store reponen más el ${name} ${label}?`,
      places: (name, label) => `¿Dónde se repone más el ${name} ${label}?`,
      versions: (name, label) => `¿Qué versión del ${name} se repone más ${label}?`,
      lasts: (name, label) => `¿Cuánto dura una reposición del ${name} ${label}?`,
      elsewhere: (name) => `¿Cuándo se repone el ${name} en otros lugares?`,
      otherVersions: (name) => `¿Cuándo se repone cada versión del ${name}?`,
      more: (name) => `¿Qué más hay sobre el ${name}?`,
    },
    nav: { now: "Ahora mismo", hours: "Hora del día", days: "Día a día", stores: "Por tienda", places: "Por lugar", versions: "Por versión", lasts: "Cuánto dura", faq: "Preguntas" },
    daysLead: (o) => <>En <b className="text-ink">{n(o.days)} de {v(o.tracked, "1 día", `los ${n(o.tracked)} días`)}</b> desde el {o.since} hubo al menos una reposición del {o.name} confirmada {o.label}.</>,
    most: (o) => <><b className="text-ink">{o.who}</b> tiene el mayor número de reposiciones del {o.name} confirmadas {o.label}: {n(o.k)} de {n(o.n)}.</>,
    lastsTooFew: (o) => (o.n === 0
      ? `Todavía no se ha medido ninguna aparición del ${o.name} ${o.label} desde la reposición hasta el agotamiento; PickupChecker solo da una mediana a partir de ${n(o.min)} apariciones medidas.`
      : `Por ahora se ${v(o.n, "ha medido", "han medido")} ${n(o.n)} ${v(o.n, "aparición", "apariciones")} del ${o.name} ${o.label} desde la reposición hasta el agotamiento; PickupChecker solo da una mediana a partir de ${n(o.min)} apariciones medidas.`),
    head: {
      hour: "Hora local", restocks: "Reposiciones", share: "Porcentaje", date: "Fecha", stores: "Tiendas", busiest: "Hora con más reposiciones",
      store: "Apple Store", city: "Ciudad", place: "Lugar", version: "Versión", last: "Última reposición", now: "Tiendas con stock ahora",
    },
    soFar: "por ahora",
    localNote: "Las horas y las fechas corresponden a la hora local de cada tienda.",
    faq: {
      scheduleQ: (name, label) => `¿Hay un calendario fijo de reposiciones del ${name} ${label}?`,
      scheduleA: (fact) => `No: Apple no publica ningún calendario de reposiciones de sus tiendas. ${fact} Son observaciones propias y confirmadas de PickupChecker en la página de recogida de Apple, nunca una promesa de la próxima reposición.`,
      whenQ: (name, label) => `¿A qué hora conviene comprobar si hay stock del ${name} ${label}?`,
      whenA: (o) => `Si compruebas a mano, entra en apple.com en la franja ${o.range}, ${o.zone}, con la recogida en tienda seleccionada: en esa franja se concentra hasta ahora el ${o.pct} de las reposiciones. Una alerta vigila el resto de las horas.`,
      whenNone: (o) => `Todavía no hay una hora habitual ${o.label}: PickupChecker solo la indica a partir de ${n(o.min)} reposiciones en ${n(o.minDays)} días distintos. Hasta entonces, una alerta en las tiendas a tu alcance vigila por ti las 24 horas.`,
      sinceQ: (name, label) => `¿Desde cuándo hace PickupChecker el seguimiento del ${name} ${label}?`,
      sinceA: (o) => `Desde el ${o.since}. Cada cifra de esta página dice en cuántas reposiciones se apoya: una hora habitual solo se indica a partir de ${n(o.min)} reposiciones en ${n(o.minDays)} días distintos, y una mediana de tiempo disponible, solo a partir de ${n(o.medianMin)} apariciones medidas.`,
      alertQ: (name, label) => `¿Puedo recibir una alerta cuando se reponga el ${name} ${label}?`,
      alertA: (name) => `Sí. Elige el ${name} y los Apple Store a tu alcance, y PickupChecker te envía un aviso push en cuanto aparece disponible para recoger en uno de ellos. Después, la reserva la haces tú en apple.com; PickupChecker es independiente y no está afiliado a Apple.`,
      countQ: (name) => `¿Cómo se cuenta una reposición del ${name}?`,
    },
    links: {
      live: (name, label) => `Stock en directo del ${name} ${label}`,
      times: (name, label) => `Horas de reposición del ${name} ${label}`,
    },
    ld: {
      name: (name, label) => `Horas de reposición del ${name} en los Apple Store ${de(label).replace(/^de el /, "del ")}`,
      variables: ["hora local de la tienda", "fecha local", "Apple Store", "versión", "reposiciones confirmadas", "segundos disponible antes de agotarse"],
    },
  },
};
