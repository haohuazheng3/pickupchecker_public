/**
 * Spanish (Mexico): the four decision pages (seo.md §16) — which configuration is easiest to get, is the shortage
 * easing, Apple vs carriers vs retailers, and the public API. Same keys, arguments and shapes as dict/en/decide.tsx
 * (the type checker holds them to it); every number comes through the view, and the labels (configuration, colour,
 * store, country) arrive already in Spanish. Mexican Spanish, "tú", Apple México's wording («Recolección en la
 * tienda», «Disponible Hoy»).
 * Facts that never change wording: check intervals are 15 s and 5 s (SPEED); model names, storage sizes, brands,
 * URLs, JSON fields and HTTP terms are not translated.
 */
import { OTHER_COUNTRIES as OC, OTHER_COUNTRIES_BESIDES_US as OC1 } from "@/lib/i18n/counts";
import type { Faq } from "@/lib/content/types";
import type { Country } from "@/lib/apple/countries";
import type { DuoSupply } from "@/lib/content/duoDecide";
import { exposureHours } from "@/lib/content/duoDecide";
import { SPEED } from "@/lib/plans";
import { fitTitleW, list, num } from "@/lib/i18n/format";
import type { ApiView, ChannelsView, ConfigsView, DecideCtx, DecideDict, SupplyView } from "../en/decide";
import { L, n, pc, pais, enPais, dePais, cap, apples, tiendas, reposiciones, dias, noun, v } from "./words";

type D = DecideDict;

/* ---------------------------------------------------------------- numbers, dates, durations */

/** "1 tienda" / "5 tiendas" for any noun pair. */
const pl = (x: number, one: string, many: string): string => `${n(x)} ${x === 1 ? one : many}`;
/** A share 0–1 as "59%", "<1%". */
const pct = (x: number): string => (x > 0 && x < 0.005 ? "<1%" : pc(Math.round(x * 100)));
/** A change (−1…) as "+28%", "−12%". */
const signed = (x: number): string => `${x > 0 ? "+" : x < 0 ? "−" : ""}${pc(Math.round(Math.abs(x) * 100))}`;
const dtf = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(L, { timeZone: "UTC", ...o });
/** "2 de noviembre de 2026". */
const longDate = (ymd: string): string => dtf({ month: "long", day: "numeric", year: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));
/** "jue 29 de oct". */
const dateLabel = (ymd: string): string => dtf({ weekday: "short", month: "short", day: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));
/** "38.4 h" of listing time, "41 min" under an hour. */
const hours = (sec: number): string => (sec >= 3600 ? `${num(L, exposureHours(sec))} h` : `${n(Math.max(1, Math.round(sec / 60)))} min`);
/** A listing's lifetime in prose: "79 segundos", "3 minutos". */
const segs = (s: number): string => (s >= 120 ? `${n(Math.round(s / 60))} minutos` : pl(Math.round(s), "segundo", "segundos"));
/** "2.3×". */
const ratio = (a: number, b: number): string => (b > 0 ? `${num(L, Math.round((a / b) * 10) / 10)}×` : "—");
/** One decimal, always shown: "1.3", "2.0". */
const dec1 = (x: number): string => new Intl.NumberFormat(L, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x);
const horas = (x: number): string => pl(x, "hora", "horas");
/** "Telcel, AT&T y Movistar" (at most `max` items, then "y 2 más"). */
const lw = (items: string[], max = 6): string => list(L, items, max, (k) => `${n(k)} más`);
/** "Telcel, AT&T o Movistar". */
const orList = (items: string[]): string => new Intl.ListFormat(L, { style: "long", type: "disjunction" }).format(items);

/* ---------------------------------------------------------------- shared phrases */

/** " en México" after a noun; nothing for the US, whose pages carry no country. */
const where = (c: Country): string => (c.cc === "us" ? "" : ` ${enPais(c.cc)}`);
/** " de México" after "los Apple Store" (avoids "en los Apple Store en México"); nothing for the US. */
const deWhere = (c: Country): string => (c.cc === "us" ? "" : ` ${dePais(c.cc)}`);
/** "el único Apple Store de …" / "los 2 Apple Store de México". */
const storesPhrase = (x: DecideCtx): string => (x.one ? `el único Apple Store ${dePais(x.c.cc)}` : `los ${apples(x.stores)} ${dePais(x.c.cc)}`);
const trendWord = (d: DuoSupply): string => (d.trend === "up" ? "más" : d.trend === "down" ? "menos" : "más o menos los mismos");
/** "el plazo de devolución de 14 días de Apple", Hong Kong's no-returns policy, or a neutral phrase. */
const returnPhrase = (days: number | null): string => (days ? `el plazo de devolución de ${n(days)} días de Apple` : days === 0 ? "la política de Apple allá de no aceptar devoluciones (solo cambios por defecto)" : "la política de devoluciones de Apple");
/**
 * channels.ts holds each market's carrier-lock sentence in English (`carrierLock`); Mexico's and Spain's are written here
 * in Spanish, any other country gets the neutral line the English falls back to (a Mexican reader can watch any country).
 */
const lockPhrase = (x: ChannelsView, fallback: string): string => (x.c.cc === "mx" ? "Apple vende el iPhone desbloqueado en México; no verificamos si los equipos financiados por un operador vienen bloqueados." : x.c.cc === "es" ? "Apple vende el iPhone desbloqueado en España; no verificamos si los equipos financiados por un operador vienen bloqueados." : fallback);
const confirmadas = (x: number): string => pl(x, "resurtido confirmado", "resurtidos confirmados");

/* ================================================================== which configuration is easiest to get */
const configs = {
  crumb: "¿Qué configuración?",
  title: (c: Country) => fitTitleW([`¿Qué iPhone Duo se resurte más ${enPais(c.cc)}? Ranking`, `¿Qué iPhone Duo se resurte más ${enPais(c.cc)}?`, `¿Qué iPhone Duo se resurte más? (${pais(c.cc)})`], 49),
  metaDescription: (x: ConfigsView) => {
    const { d } = x;
    const e = d.easiest, h = d.hardest;
    return e && h
      ? fitTitleW([
        `El iPhone Duo ${x.cfg(e)} ha estado más tiempo a la venta${where(x.c)}: ${n(e.restocks)} de los ${reposiciones(d.n)} confirmados en ${apples(x.stores)} y ${hours(e.exposureSec)} disponible en total desde el ${longDate(d.since)}; el ${x.cfg(h)}, el que menos (${n(h.restocks)}). Todas las configuraciones ordenadas por capacidad y color, actualizado con cada resurtido.`,
        `El iPhone Duo ${x.cfg(e)} ha estado más tiempo a la venta${where(x.c)} (${n(e.restocks)} de ${reposiciones(d.n)} desde el ${longDate(d.since)}); el ${x.cfg(h)}, el que menos. Todas las configuraciones ordenadas por capacidad y color.`,
      ], 160)
      : `Todas las configuraciones del iPhone Duo ordenadas por resurtidos confirmados en los Apple Store${deWhere(x.c)} desde el ${longDate(d.since)}: capacidad, color, tiempo de disponibilidad y qué hay disponible en este momento.`;
  },
  h1: (x: ConfigsView) => `¿Qué configuración del iPhone Duo se resurte más${where(x.c)} y cuál permanece más tiempo a la venta?`,
  intro: (x: ConfigsView) => {
    const { d } = x;
    const e = d.easiest, h = d.hardest;
    if (!e) return `PickupChecker ha confirmado ${pl(d.n, "resurtido del iPhone Duo", "resurtidos del iPhone Duo")} en ${storesPhrase(x)} desde el ${longDate(d.since)}: aún muy pocos para ordenar las configuraciones. La tabla de abajo se llena con cada resurtido; la página de EE. UU. ya muestra el patrón.`;
    const st = d.byStorage, co = d.byColor;
    const last = st[st.length - 1];
    return `El iPhone Duo ${x.cfg(e)} es la configuración que más tiempo ha estado disponible${where(x.c)}: ${hours(e.exposureSec)} en total a lo largo de ${n(e.restocks)} de los ${reposiciones(d.n)} que PickupChecker ha confirmado en ${storesPhrase(x)} desde el ${longDate(d.since)}, en ${tiendas(e.stores)}${e.lifetimes ? `, con una mediana de ${segs(e.lifetimes.medianSec)} cada uno` : ""}. ${h ? `El que menos, el ${x.cfg(h)}: ${reposiciones(h.restocks)} y ${hours(h.exposureSec)} disponible.` : ""}${st.length > 1 ? ` La capacidad reparte el conteo más que el color: ${last.restocks > 0 ? `los modelos de ${st[0].key} se resurtieron ${ratio(st[0].restocks, last.restocks)} más a menudo que los de ${last.key}` : `los modelos de ${st[0].key} concentraron el ${pct(st[0].share)} de los resurtidos, mientras que el de ${last.key} no se ha resurtido ni una vez`}${co.length > 1 ? `, y ${x.colour(co[0].key)} solo aventajó a ${x.colour(co[1].key)} en ${pl(Math.abs(Math.round((co[0].share - co[1].share) * 100)), "punto", "puntos")}` : ""}.` : ""} Nadie puede decirte cuál conseguirás comprar; lo que se puede medir son las ventanas de recolección pasadas, y eso es lo que ordena esta página.`;
  },
  updated: (x: ConfigsView, stamp: string) => `Actualizado ${stamp} · datos desde el ${longDate(x.d.since)} · ${apples(x.stores)} · revisiones cada ${SPEED.checkSec} segundos (tiendas con alertas: cada ${SPEED.fastSec})`,
  nav: { easiest: "Más tiempo disponible", storage: "Capacidad", colour: "Color", shelf: "Margen para comprar", week: "Esta semana", alerts: "Qué vigilar", method: "Cómo contamos" },
  h2: (x: ConfigsView) => ({
    easiest: `¿Qué configuración del iPhone Duo ha estado disponible más tiempo${where(x.c)}?`,
    storage: "¿La capacidad cambia la frecuencia con que vuelve?",
    colour: x.d.byColor.length > 1 ? `¿${x.colour(x.d.byColor[0].key)} o ${x.colour(x.d.byColor[1].key)}: qué color vuelve más a menudo?` : "¿Qué color vuelve más a menudo?",
    shelf: "¿Qué configuración te da más tiempo para comprarla?",
    week: "¿Qué ha cambiado en los últimos siete días?",
    alerts: "¿Para qué configuraciones debería crear alertas?",
    method: "Cómo contamos un resurtido y el tiempo de disponibilidad",
  }),
  hero: {
    restocks: (label: string) => `resurtidos confirmados del ${label}`,
    exposure: "horas disponible, sumando todas las tiendas",
    now: ((one: boolean) => (one ? "la tiene en este momento" : "tiendas la tienen en este momento")) as unknown as D["configs"]["hero"]["now"],
    median: "segundos de disponibilidad (mediana)",
    total: "resurtidos de todas las configuraciones",
  },
  easiestLead: (x: ConfigsView) => {
    const e = x.d.easiest!;
    return `El ${x.cfg(e)} va primero en las dos cuentas que se pueden medir: es el que más veces ha vuelto (${reposiciones(e.restocks)}, el ${pct(e.restocks / x.d.n)} del total) y el que más tiempo ha estado disponible en conjunto (${hours(e.exposureSec)}), el tiempo durante el que se pudo reservar una recolección. ${e.nowStores > 0 ? `${tiendas(e.nowStores)} lo ${v(e.nowStores, "tiene", "tienen")} mientras lees esto.` : "Ninguna tienda lo tiene mientras lees esto; el próximo resurtido aparece aquí en segundos."}`;
  },
  easiestKeys: (x: ConfigsView) => {
    const { d } = x;
    const top3 = d.byPart.slice(0, 3);
    return [
      `Las tres con más tiempo disponible: ${lw(top3.map((r) => `${x.cfg(r)} (${hours(r.exposureSec)})`))}.`,
      d.never.length ? `Sin ningún resurtido${where(x.c)} desde el ${longDate(d.since)}: ${lw(d.never.map((r) => x.cfg(r)))}.` : `Todas las configuraciones se han resurtido al menos una vez desde el ${longDate(d.since)}.`,
      d.lifetimes ? `Contando todas las configuraciones, un resurtido estuvo disponible una mediana de ${segs(d.lifetimes.medianSec)}; el ${pct(d.lifetimes.within2min)} desapareció en 2 minutos.` : "El tiempo de disponibilidad aparece cuando diez resurtidos tienen un final conocido.",
    ];
  },
  rankCaption: (x: ConfigsView) => `Todas las configuraciones del iPhone Duo${where(x.c)}, primero las que más tiempo han estado disponibles · del ${longDate(x.d.since)} a hoy`,
  rankHead: ["Configuración", "Resurtidos", "Tiendas", "Disponible en total", "Mediana de disponibilidad", "Disponible ahora", "Último resurtido"],
  none: "aún ninguno",
  storageLead: (x: ConfigsView) => {
    const st = x.d.byStorage;
    if (st.length < 2 || !x.d.n) return `Las capacidades se comparan cuando llegan resurtidos; la tabla de abajo está en vivo.`;
    const big = st.filter((g) => /^(1|2)TB$/.test(g.key)).reduce((a, g) => a + g.restocks, 0);
    return `Sí, más que ninguna otra cosa: el ${st[0].key} acaparó el ${pct(st[0].share)} de los resurtidos y el ${st[1].key}, el ${pct(st[1].share)}${big ? `, mientras que los de 1TB y 2TB sumaron juntos el ${pct(big / x.d.n)}` : ""}. Apple envía las capacidades que más gente pide; las más resurtidas son también las que una tienda recibe por varias unidades en una misma entrega.`;
  },
  groupCaption: (what: "storage" | "colour") => `Resurtidos por ${what === "storage" ? "capacidad" : "color"}, sumando todas las tiendas`,
  groupHead: (what: "Storage" | "Colour") => [what === "Storage" ? "Capacidad" : "Color", "Resurtidos", "Porcentaje", "Tiendas", "Disponible en total", "Mediana de disponibilidad", "Disponible ahora"],
  storageSwaps: (x: ConfigsView) => {
    const st = x.d.byStorage;
    if (st.length < 2) return [];
    const top = st[0].key, second = st[1].key, last = st[st.length - 1].key;
    return [
      { no: `Alerta solo para el ${last}`, yes: `El ${top} primero, y el ${last} también`, why: `El ${last} representó el ${pct(st[st.length - 1].share)} de los resurtidos; el ${top}, el ${pct(st[0].share)}. Cada alerta ocupa un lugar.` },
      { no: "Esperar la capacidad exacta", yes: `Llevarte el ${top} o el ${second} cuando salga`, why: `Entre los dos concentraron el ${pct(st[0].share + st[1].share)} de todos los resurtidos${where(x.c)}; una funda e iCloud hacen que la capacidad importe menos que la espera.` },
    ];
  },
  colourLead: (x: ConfigsView) => {
    const co = x.d.byColor;
    if (co.length < 2 || !x.d.n) return `Los colores se comparan cuando llegan resurtidos.`;
    const gap = Math.abs(Math.round((co[0].share - co[1].share) * 100));
    return `${x.colour(co[0].key)}, pero por poco: el ${pct(co[0].share)} de los resurtidos frente al ${pct(co[1].share)} de ${x.colour(co[1].key)}, ${pl(gap, "punto", "puntos")} de diferencia${co[0].medianSec && co[1].medianSec ? `; estuvieron disponibles una mediana de ${segs(co[0].medianSec)} y ${segs(co[1].medianSec)}` : ""}. El color mueve el conteo menos que la capacidad. Vigilar un segundo color suma sus ventanas de recolección a las tuyas: ${co[1].restocks > 0 ? `${x.colour(co[1].key)} sumó ${reposiciones(co[1].restocks)} y ${hours(co[1].exposureSec)} de disponibilidad${where(x.c)} desde el ${longDate(x.d.since)}, además de los ${n(co[0].restocks)} y ${hours(co[0].exposureSec)} de ${x.colour(co[0].key)} (todas las capacidades)` : `${x.colour(co[1].key)} no se ha resurtido${where(x.c)} desde el ${longDate(x.d.since)}, así que hasta ahora no habría sumado nada`}.`;
  },
  colourKeys: (x: ConfigsView) => x.d.byColor.map((g) => `${x.colour(g.key)}: ${reposiciones(g.restocks)} en ${tiendas(g.stores)}, ${hours(g.exposureSec)} disponible en total${g.nowStores ? `, ${tiendas(g.nowStores)} lo ${v(g.nowStores, "tiene", "tienen")} ahora` : ""}.`),
  shelfLead: (x: ConfigsView) => {
    const withM = x.d.byPart.filter((r) => r.lifetimes);
    if (!withM.length) return `El tiempo de disponibilidad de un resurtido se mide desde el resurtido hasta la siguiente revisión que lo ve agotado; las primeras cifras aparecen cuando diez resurtidos de una configuración han terminado.`;
    const slow = [...withM].sort((a, b) => b.lifetimes!.medianSec - a.lifetimes!.medianSec)[0], fast = [...withM].sort((a, b) => a.lifetimes!.medianSec - b.lifetimes!.medianSec)[0];
    return `El ${x.cfg(slow)} es el que más margen te da: una mediana de ${segs(slow.lifetimes!.medianSec)} disponible antes de agotarse, frente a ${segs(fast.lifetimes!.medianSec)} del ${x.cfg(fast)}. Los que más tardan en venderse son las capacidades caras (las quiere menos gente), así que «más margen para comprar» y «más resurtidos» señalan configuraciones distintas, y el ranking de arriba pondera las dos.`;
  },
  shelfCaption: "Tiempo de disponibilidad por configuración (resurtido → siguiente revisión con agotado)",
  shelfHead: ["Configuración", "Resurtidos con final conocido", "Mediana", "Agotados en 2 min", "Agotados en 20 min", "El más rápido"],
  shelfKeys: (x: ConfigsView) => [
    `La mitad de los resurtidos se había agotado en ${x.d.lifetimes ? segs(x.d.lifetimes.medianSec) : "alrededor de un minuto"}; nuestra alerta sale unos ${SPEED.alertSec} segundos después de que confirmemos uno, y lo que quede de disponibilidad depende entonces de tu celular y de tener el pago listo.`,
    `El tiempo es un límite superior: vemos el agotamiento en la siguiente revisión, hasta ${SPEED.checkSec} segundos después (${SPEED.fastSec} en las tiendas con alertas).`,
    "«Agotado» significa aquí que la página de recolección de Apple dejó de mostrar la configuración en esa tienda; cuántas unidades eran, Apple no lo dice.",
  ],
  weekLead: (x: ConfigsView) => {
    const rows = [...x.d.byPart].sort((a, b) => b.last7 - a.last7);
    const tot7 = rows.reduce((a, r) => a + r.last7, 0), totP = rows.reduce((a, r) => a + r.prev7, 0);
    if (!tot7 && !totP) return `Ningún resurtido en los últimos catorce días${where(x.c)}; la tabla semana a semana empieza con el próximo.`;
    const lead = rows[0];
    return `${cap(reposiciones(tot7))} en los últimos siete días${totP ? ` frente a ${n(totP)} la semana anterior (${signed(tot7 / totP - 1)})` : ""}, con el ${x.cfg(lead)} a la cabeza con ${n(lead.last7)}. ${x.d.easiest && lead.partNumber !== x.d.easiest.partNumber ? `No es la misma configuración que lidera el total histórico (${x.cfg(x.d.easiest)}): la mezcla cambia con cada entrega, así que revisa esta tabla antes de decidir para qué crear alertas.` : "La líder histórica sigue liderando esta semana."}`;
  },
  weekCaption: "Resurtidos por configuración: últimos 7 días frente a los 7 anteriores",
  weekHead: ["Configuración", "Últimos 7 días", "7 días anteriores", "Cambio"],
  alertsLead: (x: ConfigsView) => {
    const top = x.d.byPart.slice(0, 3).filter((r) => r.restocks > 0);
    return top.length
      ? `Crea alertas para ${lw(top.map((r) => x.cfg(r)))} en las dos o tres tiendas a las que llegues más rápido; eso cubre el ${pct(top.reduce((a, r) => a + r.restocks, 0) / x.d.n)} de los resurtidos registrados hasta ahora${where(x.c)}. Agrega la configuración exacta que quieres como cuarta alerta y llévate la que salga primero.`
      : `Hasta que lleguen resurtidos${where(x.c)}, crea alertas para la capacidad que quieres en los dos colores en tus tiendas más cercanas.`;
  },
  alertsKeys: (x: ConfigsView) => [
    `Las alertas son por tienda × configuración, así que tres tiendas × tres configuraciones son ${pl(9, "alerta", "alertas")}.`,
    `Revisamos las tiendas con alertas cada ${SPEED.fastSec} segundos y confirmamos el resurtido antes de avisarte; la alerta sale unos ${SPEED.alertSec} segundos después, y cuándo aparece en tu celular depende del equipo y de su conexión: eso no lo medimos.`,
    x.one ? "La tienda con más movimiento es también la que más gente vigila." : "Elige las tiendas por distancia, no por número de resurtidos: la tienda con más movimiento es también la que más gente vigila.",
  ],
  methodLead: `Un resurtido es una configuración que pasa de agotada a disponible en una tienda, confirmada por dos revisiones coincidentes; la primera vez que vemos algo tras una interrupción en el seguimiento no cuenta. El tiempo de disponibilidad va desde el resurtido hasta la primera revisión que la ve agotada de nuevo, así que es un límite superior. «Disponible en total» suma esos tiempos en todos los resurtidos de la configuración: la medida más sencilla de cuánto tiempo se pudo reservar una recolección. Es un registro de lo que estuvo disponible, no una probabilidad de compra ni un número de unidades vendidas: Apple no publica ninguna de las dos cosas.`,
  methodKeys: (x: ConfigsView) => [
    `Fuente: la propia disponibilidad para recolección de Apple en ${storesPhrase(x)}, leída cada ${SPEED.checkSec} segundos por tienda (cada ${SPEED.fastSec} en las tiendas con alertas) desde el ${longDate(x.d.since)}.`,
    "Las tiendas con disponibilidad ahora y la hora del último resurtido están en vivo; todo lo demás se recalcula en menos de cinco minutos.",
    "Cita lo que quieras con un enlace: las cifras cambian, así que indica la fecha en que las leíste.",
  ],
  faq: (x: ConfigsView): Faq[] => {
    const { d } = x;
    const e = d.easiest, h = d.hardest, co = d.byColor;
    return [
      { q: `¿Qué iPhone Duo es el más fácil de conseguir${where(x.c)}?`, a: e ? `Nadie puede decirte cuál vas a conseguir: Apple no publica ni sus asignaciones ni cuánta gente lo está intentando. Lo que sí se puede medir son las ventanas de recolección pasadas. Desde el ${longDate(d.since)}, el ${x.cfg(e)} es el que más tiempo ha estado disponible en total (${hours(e.exposureSec)} en ${reposiciones(e.restocks)} en ${apples(e.stores)})${h ? ` y el ${x.cfg(h)}, el que menos (${hours(h.exposureSec)} en ${reposiciones(h.restocks)})` : ""}, sobre ${confirmadas(d.n)} en ${storesPhrase(x)}. Es un registro de disponibilidad pasada, no un pronóstico para ti; para ver qué cambio agrega más ventanas a tu propia selección —otro color, otra tienda—, abre «¿Qué agrega más ventanas de recolección?» en el editor de alertas.` : `Aún hay muy pocos resurtidos confirmados${where(x.c)} para decirlo; esta página ordena todas las configuraciones en cuanto llegan.` },
      { q: `¿Es más difícil encontrar ${co.length > 1 ? x.colour(co[1].key) : "un color"} que ${co.length > 1 ? x.colour(co[0].key) : "el otro"}?`, a: co.length > 1 && d.n ? `Un poco: ${x.colour(co[0].key)} representó el ${pct(co[0].share)} de los resurtidos y ${x.colour(co[1].key)}, el ${pct(co[1].share)}. La diferencia entre capacidades es mucho mayor, así que elige primero la capacidad y crea alertas para sus dos colores.` : "Los colores se comparan cuando llegan resurtidos." },
      { q: `¿Llega a haber disponibilidad del iPhone Duo de 1TB o 2TB${where(x.c)}?`, a: (() => { const big = d.byPart.filter((r) => /^(1|2)TB$/.test(r.storage)); const bn = big.reduce((a, r) => a + r.restocks, 0); const most = big.length ? Math.max(...big.map((r) => r.stores)) : 0; return bn ? `Sí, pero rara vez: ${reposiciones(bn)} de los modelos de 1TB y 2TB de un total de ${n(d.n)} (${pct(bn / d.n)}), en ${most > 0 ? tiendas(most) : "ninguna tienda"} como máximo. Cuando aparece uno, está disponible más tiempo (lo quiere menos gente), así que una alerta para él merece un lugar aunque se active pocas veces.` : `Aún no en nuestros datos${where(x.c)}: ningún resurtido confirmado de un modelo de 1TB o 2TB desde el ${longDate(d.since)}.`; })() },
      { q: "¿Creo alertas para una configuración o para varias?", a: `Para varias, en pocas tiendas: las tres configuraciones más resurtidas concentraron ${d.n ? `el ${pct(d.byPart.slice(0, 3).reduce((a, r) => a + r.restocks, 0) / d.n)}` : "la mayoría"} de los resurtidos${where(x.c)}. Tres configuraciones en tres tiendas cercanas son nueve alertas, que caben en un plan Plus; agrega la exacta que quieres como cuarta.` },
      { q: "¿La mezcla es la misma en otros países?", a: `No siempre: cada país recibe su propia asignación y el ranking de su página puede variar. Los enlaces de «Otros países» abren esta misma página para los otros ${n(OC)} países que sigue PickupChecker; la página de EE. UU. tiene el historial más largo (desde el ${longDate("2026-10-29")}).` },
    ];
  },
  sources: { apple: "Apple: configuraciones y precios del iPhone Duo", pickup: "Apple: recolección en la tienda", log: "PickupChecker: el registro de resurtidos del que sale esta página" },
  ld: (x: ConfigsView) => ({
    datasetName: `Resurtidos del iPhone Duo por configuración, Apple Store ${dePais(x.c.cc)}`,
    description: `Resurtidos confirmados del iPhone Duo en ${storesPhrase(x)} desde el ${longDate(x.d.since)}, por configuración (capacidad × color): número, tiendas, tiempo disponible en total, mediana de disponibilidad, tiendas con disponibilidad ahora.`,
    measured: ["resurtidos por configuración", "tiendas con algún resurtido", "tiempo disponible en segundos", "mediana de disponibilidad", "tiendas con disponibilidad ahora"],
  }),
  related: "Sigue leyendo",
  sameData: "Los mismos datos, otras preguntas",
  otherCountries: "Otros países",
  questions: { restockTimes: "¿Cuándo resurte Apple el iPhone Duo?", sellOut: "¿Cuánto tarda en agotarse un resurtido?", shortage: "¿Mejora la escasez?", channels: "¿Apple, operador o distribuidor?", alerts: "La forma más rápida de enterarte", api: "La API de disponibilidad gratis" },
  setUpAlert: "Crear alertas",
  logLive: "Registro de resurtidos, en vivo",
  faqTitle: "Preguntas frecuentes",
  onThisPage: "En esta página",
};

/* ================================================================== is the shortage easing */
const supply = {
  crumb: "¿Mejora la escasez?",
  title: (c: Country) => fitTitleW([`¿Mejora la escasez del iPhone Duo ${enPais(c.cc)}? Tendencia semanal`, `¿Mejora la escasez del iPhone Duo ${enPais(c.cc)}?`, `¿Mejora la escasez del iPhone Duo? (${pais(c.cc)})`], 49),
  metaDescription: (x: SupplyView) => {
    const { d } = x;
    const w = d.last7;
    return d.trend !== "insufficient"
      ? fitTitleW([
        `${cap(trendWord(d))} resurtidos del iPhone Duo${where(x.c)} esta semana: ${n(w.restocks)} en ${apples(w.stores)} en 7 días (${signed(d.change!)} frente a la semana anterior)${w.medianSec ? `, cada uno agotado en una mediana de ${segs(w.medianSec)}` : ""}. Suministro día a día, cómo se vería el final de la escasez y si vale la pena esperar.`,
        `${cap(reposiciones(w.restocks))} del iPhone Duo${where(x.c)} en los últimos 7 días (${signed(d.change!)} semana a semana). Suministro día a día y si la escasez mejora.`,
      ], 160)
      : `¿Mejora la escasez del iPhone Duo${where(x.c)}? ${cap(confirmadas(d.n))} en los Apple Store desde el ${longDate(d.since)}, día a día, con cómo se vería el final de la escasez y si conviene esperar o comprar ya.`;
  },
  h1: (x: SupplyView) => `¿Está mejorando la escasez del iPhone Duo${where(x.c)} y cuánto va a durar?`,
  intro: (x: SupplyView) => {
    const { d } = x;
    const w = d.last7;
    if (d.trend === "insufficient") {
      return `Aún es pronto para decirlo${where(x.c)}: PickupChecker empezó el seguimiento el ${longDate(d.since)}, hace ${dias(d.days)}, así que la primera comparación completa semana a semana aparecerá el ${longDate(d.comparableFrom)}. Por ahora, ${confirmadas(d.n)} en ${n(d.storesEver)} de ${apples(x.stores)}${d.lifetimes ? `, cada uno disponible una mediana de ${segs(d.lifetimes.medianSec)} antes de agotarse` : ""}; ${n(d.storesNow)} ${d.storesNow === 1 ? "tienda tiene" : "tiendas tienen"} un Duo en este momento. Nadie puede predecir cuándo acabará la escasez; esta página muestra las dos cifras que lo dirán antes que nada (resurtidos por semana y segundos de disponibilidad), actualizadas con cada resurtido.`;
    }
    const verdict = d.trend === "up" ? "El suministro mejora" : d.trend === "down" ? "El suministro se reduce" : "El suministro se mantiene";
    const demand = w.medianSec ? (w.medianSec <= 120 ? `pero la demanda sigue agotándolo todo: un resurtido duró una mediana de ${segs(w.medianSec)} esta semana${d.prev7.medianSec ? ` (${segs(d.prev7.medianSec)} la semana pasada)` : ""}, así que todavía no es más fácil comprar uno a mano` : `y el tiempo de disponibilidad se alarga: una mediana de ${segs(w.medianSec)} esta semana${d.prev7.medianSec ? ` frente a ${segs(d.prev7.medianSec)} la semana pasada` : ""}, la primera señal de que la escasez afloja`) : "";
    return `${verdict}${where(x.c)}: los Apple Store resurtieron el iPhone Duo ${pl(w.restocks, "vez", "veces")} en los últimos siete días, ${signed(d.change!)} respecto a la semana anterior (${n(d.prev7.restocks)}), en ${tiendas(w.stores)} de ${n(x.stores)}${demand ? `, ${demand}` : ""}. ${n(d.storesNow)} ${d.storesNow === 1 ? "tienda tiene" : "tiendas tienen"} uno en este momento. Nadie puede predecir el final; las dos cifras que lo dirán antes que nada están en esta página y se actualizan con cada resurtido.`;
  },
  updated: (x: SupplyView, stamp: string) => `Actualizado ${stamp} · datos desde el ${longDate(x.d.since)} · ${apples(x.stores)} · revisiones cada ${SPEED.checkSec} segundos`,
  nav: { trend: "Esta semana", easier: "¿Más fácil comprar?", stores: "Cuántas tiendas", howlong: "Cuánto durará", christmas: "Esperar o comprar", world: "Otros países", method: "Cómo contamos" },
  h2: (x: SupplyView) => ({
    trend: `¿Suben o bajan los resurtidos del iPhone Duo${where(x.c)}?`,
    easier: "¿Es más fácil comprar uno de verdad?",
    stores: `¿Cuántos Apple Store${where(x.c)} han llegado a tener un iPhone Duo?`,
    howlong: "¿Cuánto va a durar la escasez del iPhone Duo?",
    christmas: "¿Sigo esperando un resurtido o lo compro de otra forma?",
    world: `¿Mejora la escasez más rápido en otros países${x.us ? "" : ` que ${enPais(x.c.cc)}`}?`,
    method: "Cómo contamos",
  }),
  weekBefore: "semana anterior",
  goneIn2: "agotados en 2 minutos",
  storesEverLabel: ((one: boolean) => (one ? "resurtidos confirmados hasta ahora" : "tiendas con al menos un resurtido")) as unknown as D["supply"]["storesEverLabel"],
  hero: {
    last7: "resurtidos, últimos 7 días",
    change: "frente a los 7 días anteriores",
    stores: ((one: boolean) => (one ? "días con resurtido" : "tiendas que resurtieron, últimos 7 días")) as unknown as D["supply"]["hero"]["stores"],
    median: "segundos de disponibilidad (mediana), últimos 7 días",
    now: ((one: boolean) => (one ? "lo tiene en este momento" : "tiendas con uno en este momento")) as unknown as D["supply"]["hero"]["now"],
    sinceLast: "horas desde el último resurtido",
  },
  trendLead: (x: SupplyView) => {
    const { d } = x;
    if (d.trend === "insufficient") return `La tabla diaria es todo el historial por ahora: ${reposiciones(d.n)} en ${dias(d.days)}. La línea semana a semana aparecerá el ${longDate(d.comparableFrom)}; hasta entonces, lee la dirección día a día.`;
    const w = d.last7, p = d.prev7;
    const gap = w.longestGapHours != null ? `El mayor lapso entre dos resurtidos esta semana fue de ${horas(w.longestGapHours)}${p.longestGapHours != null ? ` (${n(p.longestGapHours)} la semana pasada)` : ""}. ` : "";
    return `${cap(trendWord(d))} esta semana: ${reposiciones(w.restocks)} (${dec1(w.perStoreDay * 7)} por tienda) frente a ${n(p.restocks)} la semana anterior, ${signed(d.change!)}. ${gap}Los resurtidos llegan en oleadas ligadas a las entregas, así que un día tranquilo dice poco; lo que hay que mirar son los totales de siete días.`;
  },
  dailyCaption: (x: SupplyView) => `Resurtidos confirmados por día local${where(x.c)}, los más recientes primero (últimos 14 días)`,
  dailyHead: ["Día", "Resurtidos", "Tiendas", "Mediana de disponibilidad"],
  trendKeys: (x: SupplyView) => {
    const best = [...x.d.daily].sort((a, b) => b.restocks - a.restocks)[0];
    return [
      best && best.restocks ? `El día con más hasta ahora: ${dateLabel(best.date)}, con ${reposiciones(best.restocks)} en ${tiendas(best.stores)}.` : "Aún no hay ningún resurtido; el día con más aparecerá aquí.",
      x.d.sinceLastHours != null && x.d.latest ? `Último resurtido hace ${x.d.sinceLastHours < 1 ? "menos de una hora" : horas(x.d.sinceLastHours)}: ${x.storeName(x.d.latest.storeNumber)}, ${x.storeWhen(x.d.latest.at, x.d.latest.storeNumber)}.` : "Aún no hay ningún resurtido registrado.",
      `«Suben» significa al menos un ${pc(Math.round(0.15 * 100))} más de resurtidos que la semana anterior; «bajan», al menos un ${pc(Math.round(0.15 * 100))} menos; lo que queda en medio se lee como estable.`,
    ];
  },
  easierLead: (x: SupplyView) => {
    const w = x.d.last7, p = x.d.prev7;
    if (!w.medianSec) return `Más fácil significa dos cosas a la vez: más resurtidos y que cada uno esté disponible más tiempo. El tiempo de disponibilidad aparece cuando diez resurtidos de la ventana tienen un final conocido.`;
    const longer = p.medianSec ? w.medianSec > p.medianSec * 1.15 : false, shorter = p.medianSec ? w.medianSec < p.medianSec * 0.85 : false;
    return `${longer ? "Un poco, sí" : shorter ? "No, al contrario" : "Todavía no"}: un resurtido estuvo disponible una mediana de ${segs(w.medianSec)} esta semana${p.medianSec ? ` frente a ${segs(p.medianSec)} la semana pasada` : ""}, y el ${pct(w.within2min!)} desapareció en dos minutos${p.within2min != null ? ` (el ${pct(p.within2min)} la semana pasada)` : ""}. El final de la escasez se ve cuando las dos cifras se mueven juntas (más resurtidos y más tiempo de disponibilidad); más resurtidos por sí solos significan que Apple envía más mientras sigue esperando la misma gente.`;
  },
  easierKeys: (x: SupplyView) => [
    "Cómo se verá aquí el final de la escasez: mediana de disponibilidad por encima de 20 minutos, la mayoría de las tiendas con uno a la vez y plazos de entrega en apple.com de menos de una semana.",
    `Hasta entonces, la forma de comprar uno sigue siendo una alerta: confirmamos el resurtido y enviamos la notificación unos ${SPEED.alertSec} segundos después, con margen de sobra dentro de la disponibilidad mediana.`,
    x.d.lifetimes ? `Histórico${where(x.c)}: ${reposiciones(x.d.lifetimes.n)} con final conocido, mediana de ${segs(x.d.lifetimes.medianSec)}, el ${pct(x.d.lifetimes.within2min)} agotados en 2 minutos.` : "Las cifras históricas de tiempo de disponibilidad aparecen tras diez resurtidos terminados.",
  ],
  storesLead: (x: SupplyView) => {
    const { d } = x;
    const never = x.stores - d.storesEver;
    return x.one
      ? `${d.storesEver ? `Sí: el único Apple Store ${dePais(x.c.cc)} ha tenido ${confirmadas(d.n)} desde el ${longDate(d.since)}` : `Aún no: ningún resurtido confirmado en el único Apple Store ${dePais(x.c.cc)} desde el ${longDate(d.since)}`}${d.storesNow ? ", y tiene un Duo en este momento" : ""}.`
      : `${n(d.storesEver)} de los ${apples(x.stores)}${where(x.c)} (el ${pct(d.storesEver / x.stores)}) ${v(d.storesEver, "ha", "han")} tenido al menos un resurtido confirmado del iPhone Duo desde el ${longDate(d.since)}${never ? `; ${tiendas(never)} ${never === 1 ? "no lo ha tenido" : "no lo han tenido"}` : ""}. ${n(d.storesNow)} ${v(d.storesNow, "tiene", "tienen")} uno en este momento. El suministro se reparte de forma desigual: las tiendas insignia y las de centro comercial son las que más resurten, por eso la tienda que eliges para las alertas importa tanto como la configuración.`;
  },
  storesKeys: (x: SupplyView) => [
    `Tiendas por número de resurtidos, con horas locales: la sección «Por ${noun(x.c, x.us).one}» de la página de horarios de resurtido${where(x.c)}.`,
    "Una tienda que nunca ha resurtido no es una tienda que Apple se salte: las asignaciones llegan por entregas, y varias tiendas recibieron su primer Duo apenas en la segunda semana.",
  ],
  howlongLead: (x: SupplyView) => `Nadie fuera de Apple lo sabe, y nosotros no hacemos pronósticos. Lo que muestra el historial${where(x.c)}: ${reposiciones(x.d.n)} en ${dias(x.d.days)}, ${x.d.trend === "insufficient" ? `una tendencia semana a semana a partir del ${longDate(x.d.comparableFrom)}` : `${trendWord(x.d)} resurtidos esta semana que la pasada`} y tiempos de disponibilidad ${x.d.last7.medianSec ? `de alrededor de ${segs(x.d.last7.medianSec)}` : "de pocos minutos"}. Una escasez termina en una secuencia que puedes seguir aquí: suben los resurtidos por semana, el tiempo de disponibilidad pasa de segundos a horas, y después la mayoría de las tiendas tienen uno a la vez y el plazo de entrega de apple.com baja a días.`,
  howlongKeys: () => [
    "Señal 1: los resurtidos por semana siguen subiendo durante dos o tres semanas (la tabla de arriba).",
    "Señal 2: la mediana de disponibilidad supera los 20 minutos; los resurtidos duran más que la gente que recarga.",
    "Señal 3: el plazo de entrega de apple.com baja a menos de una semana y la mayoría de las tiendas tienen uno a la vez.",
    "El lanzamiento de nuevos colores o capacidades reinicia el reloj; mantén la alerta hasta la señal 3.",
  ],
  christmasLead: (x: SupplyView) => {
    const w = x.d.last7;
    const perDay = w.days ? w.restocks / w.days : 0;
    return `Mantén la alerta y mantén un pedido con envío a domicilio en la fila: las dos cosas, no una. Al ritmo actual (${perDay >= 1 ? `alrededor de ${pl(Math.round(perDay), "resurtido", "resurtidos")} al día${where(x.c)}` : `menos de un resurtido al día${where(x.c)}`}${w.medianSec ? `, cada uno disponible una mediana de ${segs(w.medianSec)}` : ""}), a una tienda vigilada cerca de ti le toca el turno en cuestión de días, y la alerta de un resurtido confirmado sale unos ${SPEED.alertSec} segundos después de que lo veamos. Pagar un sobreprecio en otro lado solo tiene sentido si la espera en sí te cuesta más que el recargo; la comparativa de canales lo sopesa con honestidad.`;
  },
  christmasKeys: () => [
    "Pide primero con envío a domicilio en apple.com: te guarda el lugar y se puede cancelar cuando salga una recolección.",
    "Alertas para las dos o tres configuraciones más resurtidas en tus tiendas más cercanas (la página de configuraciones dice cuáles).",
    "Ten la app Apple Store con la sesión iniciada, el Duo en la bolsa y una tarjeta guardada: la disponibilidad mediana es de alrededor de un minuto.",
  ],
  worldLead: (x: SupplyView) => {
    const rows = x.world.filter((r) => r.complete && r.stores > 0).sort((a, b) => b.perStoreDay - a.perStoreDay);
    if (rows.length < 2) return `Aquí se compararán los resurtidos semanales por tienda de cada país cuando todos tengan una semana completa de datos.`;
    const top = rows[0], bottom = rows[rows.length - 1];
    const mine = rows.find((r) => r.cc === x.c.cc);
    return `${top.name} fue el país con más resurtidos por tienda en los últimos siete días (${dec1(top.perStoreDay * 7)} por tienda) y ${bottom.name}, el que menos (${dec1(bottom.perStoreDay * 7)})${mine ? `; ${pais(x.c.cc)} se queda en ${dec1(mine.perStoreDay * 7)}` : ""}. Las asignaciones varían según el país y la fecha de lanzamiento, así que el final de la escasez se nota de forma desigual; el historial de EE. UU. es el más largo.`;
  },
  worldCaption: "Últimos 7 días por país: resurtidos, resurtidos por tienda, mediana de disponibilidad, tiendas con uno ahora",
  worldHead: ["País", "Tiendas", "Resurtidos (7 d)", "Por tienda", "Mediana de disponibilidad", "Disponible ahora"],
  methodLead: `Un resurtido es una configuración que pasa de agotada a disponible en una tienda, confirmada por dos revisiones coincidentes separadas ${SPEED.checkSec} segundos (${SPEED.fastSec} en las tiendas con alertas); la primera vez que vemos algo tras una interrupción en el seguimiento no cuenta. Los días son los días locales de la tienda. El tiempo de disponibilidad va desde el resurtido hasta la primera revisión que la ve agotada de nuevo: un límite superior, hasta la siguiente revisión. Las semanas son los últimos siete días locales frente a los siete anteriores; una comparación necesita las dos completas.`,
  methodKeys: (x: SupplyView) => [
    `Fuente: la disponibilidad para recolección de Apple en ${storesPhrase(x)}, desde el ${longDate(x.d.since)}.`,
    "Todo lo de esta página se recalcula en menos de cinco minutos tras un resurtido; las tiendas con disponibilidad ahora están en vivo.",
    "Cita con un enlace y la fecha: son cifras en movimiento.",
  ],
  faq: (x: SupplyView): Faq[] => {
    const { d } = x;
    const w = d.last7;
    return [
      { q: `¿Sigue resurtiendo Apple el iPhone Duo${where(x.c)}?`, a: d.n ? `Sí: ${confirmadas(w.restocks)} en los últimos siete días en ${apples(w.stores)}${where(x.c)}, ${reposiciones(d.n)} desde el ${longDate(d.since)}. ${d.sinceLastHours != null ? `El último, hace ${d.sinceLastHours < 1 ? "menos de una hora" : horas(d.sinceLastHours)}.` : "El último aún no está registrado."}` : `Ningún resurtido confirmado aún${where(x.c)} desde que empezó el seguimiento el ${longDate(d.since)}; esta página se actualiza en menos de cinco minutos tras el primero.` },
      { q: `¿Está mejorando la escasez del iPhone Duo${where(x.c)}?`, a: d.trend === "insufficient" ? `Aún es pronto para decirlo: la primera comparación completa semana a semana aparecerá el ${longDate(d.comparableFrom)}. Vigila dos cifras, resurtidos por semana y segundos de disponibilidad; mejorar significa que suban las dos.` : `${cap(trendWord(d))} resurtidos esta semana que la pasada (${signed(d.change!)})${w.medianSec ? `, y un resurtido duró una mediana de ${segs(w.medianSec)}` : ""}. Mejorar significa más resurtidos y más tiempo de disponibilidad a la vez; por ahora ${d.trend === "up" && w.medianSec && d.prev7.medianSec && w.medianSec > d.prev7.medianSec ? "las dos van en la buena dirección" : "solo se cumple una parte"}.` },
      { q: "¿Cuándo será fácil comprar el iPhone Duo?", a: "Nadie fuera de Apple puede decirlo, y PickupChecker no hace pronósticos. La secuencia que hay que vigilar: los resurtidos semanales suben durante dos o tres semanas, la mediana de disponibilidad supera los 20 minutos, y después la mayoría de las tiendas tienen uno a la vez y el plazo de entrega de apple.com baja a menos de una semana." },
      { q: "¿Pago un sobreprecio en vez de esperar?", a: `Solo si la espera te cuesta más que el recargo: al ritmo actual, a una tienda vigilada cerca de ti le toca el turno en cuestión de días, y una alerta sale unos ${SPEED.alertSec} segundos después de un resurtido confirmado. La reventa, además, no tiene plazo de devolución y trae los riesgos de siempre; la página de comparativa de canales los sopesa.` },
      { q: "¿La temporada navideña cambia las probabilidades?", a: "La demanda sube hacia diciembre mientras las entregas mantienen su ritmo, así que los tiempos de disponibilidad tienden a acortarse, no a alargarse. Mantén un pedido con envío a domicilio como red de seguridad y deja que las alertas atrapen la recolección; cancela el que no necesites." },
    ];
  },
  sources: { newsroom: "Apple Newsroom: el iPhone Duo llega a los Apple Store", pickup: "Apple: recolección en la tienda", log: "PickupChecker: el registro de resurtidos del que sale esta página", restockTimes: "PickupChecker: cuándo resurte Apple el iPhone Duo" },
  ld: (x: SupplyView) => ({
    datasetName: `Tendencia del suministro del iPhone Duo, Apple Store ${dePais(x.c.cc)}`,
    description: `Resurtidos confirmados del iPhone Duo por día en ${storesPhrase(x)} desde el ${longDate(x.d.since)}: resurtidos, tiendas, mediana de disponibilidad, cambio semana a semana.`,
    measured: ["resurtidos por día", "tiendas con algún resurtido", "mediana de disponibilidad", "cambio semana a semana", "tiendas con disponibilidad ahora"],
  }),
  related: "Sigue leyendo",
  sameData: "Los mismos datos, otras preguntas",
  otherCountries: "Esta página para otros países",
  questions: { restockTimes: "¿Cuándo resurte Apple el iPhone Duo?", configs: "¿Qué configuración se resurte más?", channels: "¿Apple, operador o distribuidor?", sellOut: "¿Cuánto tarda en agotarse un resurtido?", howToGet: "Cómo conseguir un iPhone Duo", alerts: "La forma más rápida de enterarte" },
  setUpAlert: "Crear alertas",
  logLive: "Registro de resurtidos, en vivo",
  faqTitle: "Preguntas frecuentes",
  onThisPage: "En esta página",
};

/* ================================================================== Apple vs carriers vs retailers */
const channels = {
  crumb: "¿Apple, operador o distribuidor?",
  title: (c: Country, retailer: string) => fitTitleW([`iPhone Duo ${enPais(c.cc)}: ¿Apple, ${retailer} u operador?`, `iPhone Duo: ¿Apple, ${retailer} u operador?`, `iPhone Duo ${enPais(c.cc)}: ¿Apple, operador o distribuidor?`, `iPhone Duo: ¿Apple, operador o distribuidor? (${pais(c.cc)})`, "iPhone Duo: ¿Apple, operador o distribuidor?"], 49),
  metaDescription: (x: ChannelsView) => fitTitleW([
    `Dónde conseguir de verdad un iPhone Duo${where(x.c)}: recolección en Apple Store (${confirmadas(x.sup.n)} en ${tiendas(x.stores)} desde el ${longDate(x.sup.since)}), envío de apple.com, ${lw(x.ch.carriers.slice(0, 3))}, ${lw(x.ch.retailers.slice(0, 2))} y reventa: lo que cada canal puede y no puede decirte, y cuál vigilar.`,
    `Recolección en Apple Store, envío de apple.com, ${lw(x.ch.carriers.slice(0, 2))}, ${x.ch.retailers[0] ?? "distribuidores"} o reventa para el iPhone Duo${where(x.c)}: lo que cada canal puede decirte y cuál vigilar.`,
  ], 160),
  h1: (x: ChannelsView) => `Apple Store, operador o distribuidor: ¿dónde se consigue de verdad un iPhone Duo${where(x.c)}?`,
  intro: (x: ChannelsView) => `La recolección en Apple Store es el único canal del iPhone Duo${where(x.c)} cuyo suministro se puede medir: PickupChecker ha confirmado ${reposiciones(x.sup.n)} en ${storesPhrase(x)} desde el ${longDate(x.sup.since)}, ${n(x.sup.last7.restocks)} de ellos en los últimos siete días, cada uno leído de la propia página de recolección de Apple cada ${SPEED.checkSec} segundos. Los operadores (${lw(x.ch.carriers)}) y los distribuidores (${lw(x.ch.retailers)}) reciben sus propias asignaciones y no publican ningún dato de inventario, así que nadie (ni nosotros ni nadie) puede darte con honestidad sus horarios de resurtido. Abajo, lo que cada canal puede y no puede decirte, los pros y los contras, y en qué orden vigilarlos.`,
  updated: (x: ChannelsView, stamp: string) => `Actualizado ${stamp} · datos de Apple Store desde el ${longDate(x.sup.since)} · ${apples(x.stores)} · revisiones cada ${SPEED.checkSec} segundos`,
  nav: { compare: "Canal por canal", pickup: "Recolección o envío", carriers: "Operadores", retailers: "Distribuidores", resale: "Sobreprecio de reventa", abroad: "Comprar fuera", method: "Cómo lo sabemos" },
  h2: (x: ChannelsView) => ({
    compare: `¿Qué canal resurte el iPhone Duo más a menudo${where(x.c)}?`,
    pickup: "¿La recolección en Apple Store es más rápida que pedir el envío en apple.com?",
    carriers: `¿Me conviene comprar el iPhone Duo en ${x.ch.carriers.length ? orList(x.ch.carriers.slice(0, 3)) : "un operador"}?`,
    retailers: `¿Vale la pena buscar en ${x.ch.retailers.length ? lw(x.ch.retailers.slice(0, 2), 2) : "los distribuidores"}?`,
    resale: `¿Vale la pena pagar un sobreprecio en ${x.ch.resale[0] ?? "un sitio de reventa"}?`,
    abroad: "¿Puedo comprar un iPhone Duo en el extranjero y usarlo en casa?",
    method: "Cómo sabemos lo que sabemos",
  }),
  hero: {
    restocks: "resurtidos confirmados en Apple Store",
    last7: "en los últimos 7 días",
    now: ((one: boolean) => (one ? "Apple Store con uno ahora" : "Apple Store con uno ahora")) as unknown as D["channels"]["hero"]["now"],
    channels: "otros canales, sin datos públicos de inventario",
  },
  compareLead: (x: ChannelsView) => `La recolección en Apple Store, por la única medida disponible: ${confirmadas(x.sup.last7.restocks)} en los últimos siete días en ${tiendas(x.sup.last7.stores)}${where(x.c)}${x.sup.last7.medianSec ? `, cada uno disponible una mediana de ${segs(x.sup.last7.medianSec)}` : ""}. Los operadores y los distribuidores casi seguro que también resurten (reciben asignaciones de los mismos envíos de Apple), pero muestran un sí/no en una página de producto, no un historial, así que la comparativa de abajo trata de lo que puedes vigilar, no de quién recibe más.`,
  compareCaption: "Los canales del iPhone Duo, comparados con honestidad",
  compareHead: ["Canal", "Qué se sabe de su inventario", "Cómo vigilarlo", "El inconveniente"],
  compareRows: (x: ChannelsView) => {
    const r = x.ch;
    return [
      { channel: "Recolección en Apple Store", known: `${confirmadas(x.sup.n)} desde el ${longDate(x.sup.since)}; cada resurtido, cada tienda, con su hora.`, watch: `Una alerta aquí (enviada unos ${SPEED.alertSec} segundos después de confirmarlo) o el selector de recolección de la app Apple Store.`, catch: "La disponibilidad dura alrededor de un minuto; necesitas la app abierta y una tarjeta guardada." },
      { channel: "Envío de apple.com", known: "Apple muestra un plazo de envío al pagar; cambia a diario y nunca es un conteo de inventario.", watch: "Haz el pedido; el plazo de tu página de pedido se actualiza a medida que Apple envía.", catch: "Semanas, no minutos, pero tu lugar en la fila queda guardado." },
      { channel: `Operadores (${lw(r.carriers)})`, known: "Asignación propia; la disponibilidad en línea se muestra por configuración como disponible / agotado. Sin historial, sin datos abiertos.", watch: "Sus apps y buscadores de tiendas; llamar a la tienda sigue funcionando.", catch: lockPhrase(x, "Se aplican condiciones de plan, financiamiento y activación; la disponibilidad varía según la tienda.") },
      { channel: `Distribuidores (${lw(r.retailers)})`, known: "Asignación propia, a menudo solo en línea para un producto recién lanzado; se muestra por configuración en la página del producto.", watch: "Su página de producto y su app; algunos envían correos de resurtido.", catch: "Las asignaciones son menores que las de Apple y también se agotan en minutos." },
      { channel: `Reventa (${lw(r.resale)})`, known: "Siempre hay, a un precio.", watch: "—", catch: `Un sobreprecio, sin comprobante de compra del fabricante y ${r.returnDays ? `sin ${returnPhrase(r.returnDays)}` : "sin ningún plazo de devolución"}.` },
    ];
  },
  compareKeys: (x: ChannelsView) => [
    `${n(x.ch.carriers.length + x.ch.retailers.length)} vendedores más${where(x.c)} y ni un solo historial público de inventario: cualquier sitio web que diga conocer los horarios de resurtido de un operador está adivinando.`,
    "Nuestra postura: vigila la recolección en Apple Store con una alerta, mantén un pedido con envío de apple.com como red de seguridad y revisa la página de un distribuidor cuando ya estés en ella.",
  ],
  pickupLead: (x: ChannelsView) => `Por rapidez, la recolección: una configuración que aparece en la página de recolección se puede reservar en ese mismo minuto y recoger el mismo día, mientras que un pedido con envío espera el plazo de Apple. Por seguridad, el envío: el pedido te guarda el lugar pase lo que pase en las tiendas. ${x.sup.lifetimes ? `La disponibilidad para recolección${where(x.c)} duró una mediana de ${segs(x.sup.lifetimes.medianSec)} y el ${pct(x.sup.lifetimes.within2min)} desapareció en dos minutos: por eso existe la alerta. ` : ""}La respuesta correcta son las dos: pide el envío hoy, crea la alerta de recolección y cancela el que no necesites.`,
  pickupSwaps: () => [
    { no: "Cancelar el pedido de envío para «empezar de cero»", yes: "Mantenerlo hasta tener la recolección asegurada", why: "Apple no publica posiciones en la fila; un pedido nuevo recibe simplemente el plazo de hoy, que rara vez es anterior al que ya tienes." },
    { no: "Recargar la página de recolección a mano", yes: "Dejar que la alerta la vigile", why: `Revisamos las tiendas con alertas cada ${SPEED.fastSec} segundos y enviamos la alerta unos ${SPEED.alertSec} segundos después de confirmar; quien recarga a mano ve la mayoría de los resurtidos cuando ya desaparecieron.` },
    { no: "Cambiar el pedido a recolección más adelante, al pagar", yes: "Reservar la recolección como pedido nuevo cuando llegue la alerta", why: "Las reservas para recolección salen del inventario de la tienda y los pedidos con envío, del almacén: son dos filas, y la rápida es la de recolección." },
  ],
  pickupKeys: (x: ChannelsView) => [
    `La propia página de Apple explica las opciones de recolección y envío${x.ch.returnDays ? ` y el plazo de devolución de ${n(x.ch.returnDays)} días para ambas` : x.ch.returnDays === 0 ? "; ten en cuenta que Apple en Hong Kong no acepta devoluciones por cambio de opinión, solo cambios por defecto" : ""} (fuentes abajo).`,
    "Una reserva para recolección es un pedido para esa tienda; Apple te lo guarda y te dice cuándo ir.",
  ],
  carriersLead: (x: ChannelsView) => `Si quieres financiamiento, canjear tu celular anterior junto con un plan, o ya estás en una tienda de ${x.ch.carriers[0] ?? "un operador"} con uno en el estante, sí. Si lo que quieres es el celular cuanto antes, los operadores son una segunda lotería con menos probabilidades y sin forma de vigilarla. ${lockPhrase(x, "Revisa el bloqueo y las condiciones del plan antes de comprar.")} Sus tiendas en línea muestran la disponibilidad por configuración, así que dar un vistazo no cuesta nada; solo que no esperes un historial ni una alerta.`,
  carriersKeys: (x: ChannelsView) => [
    `Operadores${where(x.c)}: ${lw(x.ch.carriers)}.`,
    "El inventario de los operadores es por tienda; una tienda que lo muestra en línea puede tenerlo solo para recoger en persona.",
    "Un iPhone de operador es el mismo equipo; la diferencia es el contrato que lleva asociado.",
  ],
  retailersLead: (x: ChannelsView) => `Vale la pena revisar cuando ya estás comprando ahí, no vigilarlos: ${lw(x.ch.retailers)} muestran el iPhone Duo por configuración y venden su asignación en línea en minutos, sin ningún canal al que suscribirse. Su ventaja son las condiciones de pago y los puntos de lealtad; su desventaja, una asignación menor que la de las propias tiendas de Apple.`,
  retailersKeys: (x: ChannelsView) => [
    `Distribuidores${where(x.c)}: ${lw(x.ch.retailers)}.`,
    "Revisa el selector de configuración de la página del producto: en gris significa sin disponibilidad en línea, lo que no dice nada de sus tiendas físicas.",
  ],
  resaleLead: (x: ChannelsView) => {
    const w = x.sup.last7;
    const perDay = w.days ? w.restocks / w.days : 0;
    return `Rara vez. Pon el sobreprecio frente a la espera que te ahorra: los Apple Store${where(x.c)} resurtieron ${perDay >= 1 ? `alrededor de ${pl(Math.round(perDay), "vez", "veces")} al día` : "menos de una vez al día"} esta semana, y una alerta sale unos ${SPEED.alertSec} segundos después de un resurtido confirmado, así que a una tienda vigilada cerca de ti le suele tocar en cuestión de días. Del otro lado, ${lw(x.ch.resale)} no ofrecen comprobante de compra del fabricante ni ${x.ch.returnDays ? returnPhrase(x.ch.returnDays) : "ningún plazo de devolución"}, y traen los riesgos de siempre: un equipo con bloqueo de activación, una caja cambiada, una devolución «sellada».`;
  },
  resaleKeys: () => [
    "Si aun así compras de reventa: reúnete en persona con el vendedor, enciéndelo, revisa el número de serie en Configuración → General → Información e inicia sesión antes de pagar.",
    "La garantía de Apple va con el equipo, no con el ticket, pero pueden pedirte el comprobante de compra; una venta entre particulares no puede darte el de Apple.",
    "Un sobreprecio que supera una semana de espera es un sobreprecio por la impaciencia; decide sabiéndolo.",
  ],
  abroadLead: (x: ChannelsView) => `A menudo sí, con algunas verificaciones: un iPhone comprado a Apple se vende desbloqueado en la mayoría de los países, el servicio de garantía de Apple está disponible internacionalmente con excepciones, y el modelo tiene que ser compatible con las bandas de tu operador en casa, y con su eSIM, porque las páginas de compra de Apple presentan el iPhone Duo como solo eSIM en todos los países. Los impuestos son el costo real: ${x.c.pricesIncludeTax ? "el precio que pagas fuera incluye un impuesto local que quizá no puedas recuperar" : "el impuesto sobre las ventas se agrega al pagar"}, y la aduana de tu país puede sumar aranceles al regresar. PickupChecker sigue ${x.us ? `otros ${OC} países` : `EE. UU. y otros ${OC1} países`}, así que la pregunta de la disponibilidad en sí se responde desde las páginas de cada país.`,
  abroadKeys: () => [
    "Antes de comprar: la página de garantía de Apple con los países donde da servicio, la lista de bandas y SIM del modelo y la compatibilidad eSIM de tu operador.",
    "Guarda el ticket: el servicio y cualquier devolución siguen las normas del país de compra.",
    "Un celular comprado para alguien de casa sigue siendo un celular comprado fuera; aplican las mismas verificaciones.",
  ],
  methodLead: (x: ChannelsView) => `Las cifras de Apple Store de esta página salen de las revisiones propias de PickupChecker en ${storesPhrase(x)} cada ${SPEED.checkSec} segundos desde el ${longDate(x.sup.since)}; un resurtido solo cuenta tras dos observaciones coincidentes. Las listas de operadores y distribuidores son los vendedores que la propia Apple nombra para el país más los revendedores más grandes, con sus propias páginas como fuente; lo que decimos de su inventario es lo que muestran sus páginas, que es una instantánea, no un historial. No rastreamos sus sitios web y no afirmamos nada sobre sus horarios de resurtido.`,
  methodKeys: () => ["Correcciones bienvenidas: si un vendedor de esta página ya no tiene el iPhone Duo, avísanos y lo quitamos.", "Cita con un enlace y la fecha."],
  faq: (x: ChannelsView): Faq[] => [
    { q: `¿Qué canal resurte el iPhone Duo más rápido${where(x.c)}?`, a: `El único canal con un historial medible es la recolección en Apple Store: ${confirmadas(x.sup.last7.restocks)} en los últimos siete días${where(x.c)}${x.sup.last7.medianSec ? `, cada uno disponible una mediana de ${segs(x.sup.last7.medianSec)}` : ""}. Los operadores y los distribuidores también resurten, pero no publican ningún dato, así que nadie puede ordenarlos con honestidad.` },
    { q: "Si cancelo mi pedido de apple.com y vuelvo a pedir, ¿pierdo mi lugar?", a: "Recibes un pedido nuevo con el plazo de envío de hoy; Apple no publica posiciones en la fila. Compara el plazo que aparece al pagar con el de tu pedido actual antes de cancelar: rara vez es anterior." },
    { q: "¿Un iPhone Duo de operador es distinto del de Apple?", a: `El mismo equipo. ${lockPhrase(x, "La diferencia está en el plan y en las condiciones de bloqueo o financiamiento que traiga asociadas.")} El inventario de los operadores es independiente del de Apple y se muestra por tienda.` },
    { q: "¿Comprar en un distribuidor me da el plazo de devolución de Apple?", a: x.ch.returnDays ? `No: se aplica la política del propio distribuidor. El plazo de ${n(x.ch.returnDays)} días de Apple cubre las compras hechas a Apple (apple.com y Apple Store).` : x.ch.returnDays === 0 ? "Apple en Hong Kong no acepta devoluciones por cambio de opinión (solo cambios por defecto), así que compara la política del propio distribuidor; algunos son más generosos que Apple allá." : "No: se aplica la política del propio distribuidor; el plazo de devolución de Apple cubre solo las compras hechas a Apple." },
    { q: "¿Qué operadores nombra Apple para el iPhone Duo?", a: x.c.cc === "us" || x.c.cc === "jp" ? `La página de compra de Apple${where(x.c)} nombra a ${lw(x.ch.carriers)}; la de cualquier otro país lo vende desbloqueado, sin paso de operador.` : `La página de compra de Apple${where(x.c)} vende el iPhone Duo desbloqueado y no nombra ningún operador; ${lw(x.ch.carriers)} son las redes que Apple indica como compatibles con el iPhone ahí, y lo venden con sus propias condiciones.` },
    { q: "¿Puedo usar con mi operador un iPhone Duo comprado en el extranjero?", a: "Normalmente sí, si el modelo es compatible con las bandas de tu operador, tu operador ofrece eSIM (el iPhone Duo es solo eSIM en todas partes) y está desbloqueado, como lo están los que vende la propia Apple en la mayoría de los países. El servicio de garantía es internacional con excepciones; los impuestos y aranceles son el costo extra real." },
  ],
  sources: { buy: "Apple: comprar el iPhone Duo", pickup: "Apple: recolección en la tienda y envío", returns: "Apple: devoluciones y plazo de devolución", warranty: "Apple: servicio de garantía por país", log: "PickupChecker: el registro de resurtidos del que sale esta página" },
  ld: (x: ChannelsView) => ({
    description: `Recolección en Apple Store, envío de apple.com, operadores, distribuidores y reventa para el iPhone Duo${where(x.c)}: resurtidos medidos en Apple Store y lo que los demás canales pueden y no pueden decirte.`,
  }),
  related: "Sigue leyendo",
  sameData: "Los mismos datos, otras preguntas",
  otherCountries: "Esta página para otros países",
  questions: { howToGet: "Cómo conseguir un iPhone Duo", whereToBuy: "Dónde comprar uno hoy", shortage: "¿Mejora la escasez?", configs: "¿Qué configuración se resurte más?", restockTimes: "¿Cuándo resurte Apple el iPhone Duo?", alerts: "La forma más rápida de enterarte" },
  setUpAlert: "Crear alertas",
  logLive: "Registro de resurtidos, en vivo",
  faqTitle: "Preguntas frecuentes",
  onThisPage: "En esta página",
};

/* ================================================================== the public API */
const api = {
  crumb: "API de disponibilidad",
  title: (c: Country) => fitTitleW([`API de disponibilidad del iPhone Duo ${enPais(c.cc)}: datos en vivo`, `API gratis de disponibilidad del iPhone Duo ${enPais(c.cc)}`, `API de disponibilidad del iPhone Duo ${enPais(c.cc)}`, `API de disponibilidad del iPhone Duo (${pais(c.cc)})`, "API de disponibilidad del iPhone Duo"], 49),
  metaDescription: (x: ApiView) => fitTitleW([
    `Una API JSON gratis y de solo lectura de la disponibilidad para recolección del iPhone Duo en ${apples(x.stores)}${where(x.c)} (${n(x.worldStores)} en ${n(x.countries)} países): estado actual por tienda y configuración, resurtidos confirmados de las últimas 24 horas, sin clave, con caché de 30 s. Endpoints, ejemplos en curl, Python y JavaScript, límites y cuándo un script le gana a una alerta.`,
    `API JSON gratis del iPhone Duo en ${apples(x.stores)}${where(x.c)}: disponibilidad por tienda, resurtidos de las últimas 24 h, sin clave. Endpoints, ejemplos y límites.`,
  ], 160),
  h1: (x: ApiView) => `¿Hay una API o un script para vigilar la disponibilidad del iPhone Duo en los Apple Store${deWhere(x.c)}?`,
  intro: (x: ApiView) => `Sí: PickupChecker publica una API JSON gratis y de solo lectura que cubre ${storesPhrase(x)} (${n(x.worldStores)} tiendas en ${n(x.countries)} países en total), construida a partir de revisiones cada ${SPEED.checkSec} segundos por tienda y con una caché de 30 segundos en el borde de la red, sin clave y sin registro. Una petición devuelve la disponibilidad actual para recolección del iPhone Duo en todas las tiendas, por configuración; una segunda, los resurtidos confirmados de las últimas 24 horas. En este momento ${n(x.storesNow)} de ${tiendas(x.stores)}${where(x.c)} ${v(x.storesNow, "tiene", "tienen")} uno y se ${x.restocks24 === 1 ? "ha confirmado 1 resurtido" : `han confirmado ${reposiciones(x.restocks24)}`} en las últimas 24 horas. Abajo: los endpoints, ejemplos que funcionan en curl, Python y JavaScript, la referencia de campos, los límites, y por qué un script que consulta con el intervalo de caché de 30 segundos sigue siendo más lento que una notificación push.`,
  updated: (x: ApiView, stamp: string) => `Actualizado ${stamp} · ${apples(x.stores)}${where(x.c)} · revisiones cada ${SPEED.checkSec} segundos · API con caché de 30 s`,
  nav: { endpoints: "Endpoints", examples: "Ejemplos", fields: "Campos", limits: "Límites y condiciones", script: "¿Script o alerta?", apple: "Rastrear apple.com", method: "De dónde salen los datos" },
  h2: (x: ApiView) => ({
    endpoints: `¿Qué devuelve la API de disponibilidad del iPhone Duo${where(x.c)}?`,
    examples: "¿Cómo la llamo desde curl, Python o JavaScript?",
    fields: "¿Qué significan los campos?",
    limits: "¿Con qué frecuencia puedo consultar y cuáles son las condiciones?",
    script: "¿Escribo mi propio script o simplemente uso las alertas?",
    apple: "¿Puedo consultar apple.com yo mismo en vez de usarla?",
    method: "De dónde salen los datos",
  }),
  hero: {
    stores: ((one: boolean) => (one ? "Apple Store cubierto" : "Apple Store cubiertos")) as unknown as D["api"]["hero"]["stores"],
    now: "con un iPhone Duo ahora",
    restocks24: "resurtidos confirmados, últimas 24 h",
    cache: "segundos de caché de la API",
  },
  perMinute: "peticiones por minuto y dirección",
  keysNeeded: "claves de API necesarias",
  endpointsLead: (x: ApiView) => `Tres endpoints GET, todos JSON, todos bajo https://pickupchecker.com/api/v1: \`stock\` devuelve cada Apple Store${deWhere(x.c)} con las configuraciones que tiene ahora para recolección y cuándo se revisó por última vez; \`restocks\` devuelve los resurtidos confirmados de las últimas 1–168 horas, los más recientes primero, indicando si cada uno sigue disponible; \`iphone-duo\` es un atajo a \`stock?model=duo\`. El código de país va en la ruta (${x.c.cc}${x.c.cc === "uk" ? ", también se acepta gb" : ""}); los modelos son duo, 18-pro y 18-pro-max.`,
  endpointsCaption: "Endpoints (sustituye {country} por us, ca, uk, au, de, fr, it, es, jp, kr, hk, sg, ae, ch, nl, se, tw, at, be, mx o tr)",
  endpointsHead: ["Endpoint", "Devuelve", "Parámetros"],
  endpointsRows: (x: ApiView) => [
    { path: `/api/v1/${x.c.cc}/stock`, returns: "Cada tienda: in_stock, las configuraciones disponibles, last_checked_at, last_in_stock_at; un resumen con stores_in_stock.", params: "model (duo | 18-pro | 18-pro-max), storage (p. ej. 512GB), color (p. ej. night-sky)" },
    { path: `/api/v1/${x.c.cc}/restocks`, returns: "Resurtidos confirmados, los más recientes primero: at, store, configuration, still_listed.", params: "model, hours (1–168, por defecto 24), limit (1–200, por defecto 100)" },
    { path: `/api/v1/${x.c.cc}/iphone-duo`, returns: "Redirige a stock?model=duo.", params: "—" },
    { path: "/api/v1", returns: "Esta lista, los países y modelos, los límites.", params: "—" },
  ],
  examplesLead: "Copia uno de estos; cada uno imprime las tiendas que tienen un iPhone Duo en este momento. Sin clave, sin más encabezado que un User-Agent que identifique tu script (para poder escribirte si se porta mal).",
  exampleTitles: { curl: "curl (cualquier shell)", python: "Python 3, solo biblioteca estándar", node: "JavaScript (Node 18+ o un navegador)" },
  fieldsLead: "Todos los campos van en snake_case y todas las horas en ISO 8601 en UTC. Los identificadores de tienda son los de Apple (números R), así que coinciden con las páginas de tienda de Apple y con las URL de este sitio.",
  fieldsCaption: "Referencia de campos",
  fieldsHead: ["Campo", "Tipo", "Significado"],
  fieldsRows: () => [
    { f: "generated_at", t: "string", m: "Cuándo se calculó esta respuesta; la CDN puede servirla hasta 30 s." },
    { f: "country.code / name / currency", t: "string", m: "El país de las tiendas." },
    { f: "configurations[]", t: "object", m: "Los números de parte que cubre la consulta, con storage y color tal como los escribe Apple." },
    { f: "summary.stores_in_stock", t: "integer", m: "Tiendas con al menos una configuración cubierta disponible para recolección ahora." },
    { f: "stores[].store_number", t: "string", m: "El identificador de tienda de Apple, p. ej. R085." },
    { f: "stores[].in_stock", t: "boolean", m: "Al menos una configuración cubierta está disponible para recolección." },
    { f: "stores[].available[]", t: "object", m: "Las configuraciones disponibles: part_number, storage, color." },
    { f: "stores[].last_checked_at", t: "string | null", m: `Cuándo leímos por última vez la página de recolección de Apple de esta tienda (normalmente hace menos de ${SPEED.checkSec} s).` },
    { f: "stores[].last_in_stock_at", t: "string | null", m: "El último momento en que esta tienda tuvo una configuración cubierta." },
    { f: "restocks[].at", t: "string", m: "Cuándo la configuración pasó de agotada a disponible (confirmado por dos revisiones)." },
    { f: "restocks[].still_listed", t: "boolean | null", m: "Si esa tienda la sigue teniendo en el momento de la respuesta." },
    { f: "attribution", t: "object", m: "La fuente, la línea de licencia y esta página." },
  ],
  limitsLead: `Consulta con un intervalo de 30 segundos o más por endpoint (las respuestas se guardan en caché ese tiempo en el borde de la red, así que un intervalo más corto devuelve el mismo JSON) y no pases de 60 peticiones por minuto desde una misma dirección, que es el límite que llega a nuestros servidores. Los datos son de uso libre, también comercial, con una condición: muestra «Fuente: PickupChecker» con un enlace a pickupchecker.com (o a la página de la tienda o del país) ahí donde aparezcan las cifras. Sin clave, sin registro, CORS abierto, así que una página en el navegador puede llamarla directamente.`,
  limitsKeys: () => [
    "Una respuesta 429 significa más de 60 peticiones en un minuto desde tu dirección; espera los segundos de Retry-After.",
    "Los cambios incompatibles tendrán una ruta de versión nueva (/api/v2); bajo v1 los campos se agregan, nunca se renombran.",
    "Pon un User-Agent con el nombre de tu proyecto y un contacto; nunca hemos bloqueado un script educado.",
  ],
  scriptLead: (x: ApiView) => `Si quieres un panel, un bot de Discord, una hoja de cálculo o investigar, escribe el script: para eso está la API. Si lo que quieres es comprar un iPhone Duo, el script es la herramienta lenta: ve un resurtido en su siguiente consulta, hasta 30 segundos después, y luego tiene que avisarte; nuestra alerta push lee las mismas tiendas cada ${SPEED.fastSec} segundos, confirma el resurtido y sale unos ${SPEED.alertSec} segundos después, ${x.storesNow !== undefined ? "dentro de la disponibilidad mediana de alrededor de un minuto" : "dentro de la disponibilidad mediana"}. Mucha gente hace las dos cosas: la alerta para comprar y la API para mirar.`,
  scriptCaption: "Un script que consulta frente a una notificación push",
  scriptHead: ["", "Tu script sobre esta API", "Alerta de PickupChecker"],
  scriptRows: () => [
    { k: "Ve un resurtido al cabo de", a: "hasta 30 s (caché) + tu intervalo", b: `alerta enviada unos ${SPEED.alertSec} s después de que nuestra revisión lo vea` },
    { k: "Llega a tu celular", a: "lo que tú armes (correo, bot, SMS)", b: "una notificación de la app de la pantalla de inicio" },
    { k: "Tiendas vigiladas", a: "todas, en cada llamada", b: `tus tiendas cada ${SPEED.fastSec} s, todas cada ${SPEED.checkSec} s` },
    { k: "Costo", a: "gratis", b: "un plan para las alertas; leer este sitio es gratis" },
  ],
  appleLead: `Puedes, con límites: la página de recolección de apple.com responde por tienda y configuración, que es exactamente lo que leemos. Lo que a un script hecho con prisa le falta es el cuidado: rotación de IPv6 para que Apple siga respondiendo, una regla de dos observaciones para que un «No está disponible por el momento» intermitente no se convierta en un falso resurtido, el manejo de la zona horaria de cada tienda y un registro guardado desde el día del lanzamiento. Si solo quieres la respuesta, la API es ese trabajo ya hecho; si quieres aprender, nuestra página de método explica cada pieza.`,
  appleKeys: () => [
    "La página de Apple es una instantánea: te dice el ahora, nunca cuánto duró una disponibilidad ni cuándo fue la última.",
    `Nuestras revisiones van separadas ${SPEED.checkSec} segundos por tienda y nunca menos de ${SPEED.fastSec}; un script que consulte apple.com más rápido acaba bloqueado y no aprende nada.`,
  ],
  methodLead: (x: ApiView) => `Cada cifra sale de que PickupChecker lee la propia disponibilidad para recolección en la tienda de Apple en ${storesPhrase(x)} cada ${SPEED.checkSec} segundos (cada ${SPEED.fastSec} en las tiendas con alertas). Un cambio solo se da por bueno tras dos observaciones coincidentes; la primera vez que vemos algo tras una interrupción no es un resurtido. La API sirve las mismas tablas que leen las páginas de este sitio; nada se muestrea ni se estima.`,
  methodKeys: () => ["El método completo: la página de cómo funciona.", "La atribución es todo el precio; un enlace de regreso mantiene esto gratis."],
  faq: (x: ApiView): Faq[] => [
    { q: `¿Hay una API gratis para la disponibilidad del iPhone Duo en los Apple Store${deWhere(x.c)}?`, a: `Sí, la de PickupChecker, en https://pickupchecker.com/api/v1/${x.c.cc}/stock: cada Apple Store${deWhere(x.c)} con las configuraciones que tiene ahora para recolección, en JSON, sin clave, con caché de 30 s. Un segundo endpoint devuelve los resurtidos confirmados de las últimas 24 horas.` },
    { q: "¿Apple tiene una API de disponibilidad oficial?", a: "Pública, no. La página de recolección de apple.com se puede leer por tienda y configuración, que es lo que hace este sitio con cuidado (rotación, confirmación, zonas horarias); la API de aquí es ese trabajo expuesto como JSON." },
    { q: "¿Qué tan actualizados están los datos?", a: `Cada tienda se revisa cada ${SPEED.checkSec} segundos (cada ${SPEED.fastSec} en las tiendas con alertas) y la respuesta de la API se guarda en caché 30 segundos, así que una cifra tiene cuando mucho unos 45 segundos; last_checked_at te lo dice con exactitud.` },
    { q: "¿Puedo usarla en un producto comercial?", a: "Sí, con atribución: «Fuente: PickupChecker» enlazado a pickupchecker.com ahí donde se muestren los datos, y un intervalo de consulta de 30 segundos o más. No hace falta clave." },
    { q: "¿Un script me conseguirá un iPhone Duo antes que una alerta?", a: `No: un script ve un resurtido en su siguiente consulta, hasta 30 segundos después; la alerta lo confirma y sale unos ${SPEED.alertSec} segundos después de que lo veamos. Usa el script para mirar y la alerta para comprar.` },
  ],
  sources: { pickup: "Apple: recolección en la tienda", method: "PickupChecker: cómo funcionan las revisiones", log: "PickupChecker: el registro de resurtidos" },
  ld: (x: ApiView) => ({
    description: `API JSON gratis de la disponibilidad para recolección del iPhone Duo en ${storesPhrase(x)}: estado actual por tienda y configuración, resurtidos confirmados de las últimas 24 horas.`,
  }),
  related: "Sigue leyendo",
  sameData: "Los mismos datos, otras preguntas",
  otherCountries: "Esta página para otros países",
  questions: { alerts: "La forma más rápida de enterarte", howItWorks: "Cómo funcionan las revisiones", restockTimes: "¿Cuándo resurte Apple el iPhone Duo?", shortage: "¿Mejora la escasez?", configs: "¿Qué configuración se resurte más?", stockChecker: "Verificador de disponibilidad del iPhone Duo" },
  setUpAlert: "Crear alertas",
  tryIt: "Abrir el JSON en vivo",
  faqTitle: "Preguntas frecuentes",
  onThisPage: "En esta página",
};

export const decide: DecideDict = { configs, supply, channels, api };
