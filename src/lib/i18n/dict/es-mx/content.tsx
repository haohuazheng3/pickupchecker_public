/**
 * Spanish (Mexico): content — the SEO building blocks (FAQ, browse rows, stat strips, product parts, sources), the
 * enrich helpers' words (hours, durations, FAQ answers, titles), live tokens, the restock-pattern sentence and
 * photo alt text. Arguments arrive formatted for Mexican Spanish (numbers, durations, "9:00 a.m." hours, colour names).
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import type { Forms } from "@/lib/i18n/format";
import { aprox, fixDay, fixHour, el, del, loW } from "./words";

const f = (x: Forms): Forms => x;

type Kind = "state" | "city" | "store" | "model";

/** "las 9:00 a.m." / "la 1:00 p.m." for an hour label. */
const lasS = (hour: string): string => { const x = fixHour(hour); return /^1:/.test(x) ? `la ${x}` : `las ${x}`; };
/** "los lunes", "los sábados". */
const losDays = (day: string): string => { const d = fixDay(day); return /o$/.test(d) ? `los ${d}s` : `los ${d}`; };
/** "Todas las provincias" / "Todos los estados". */
const FEM = new Set(["provincias", "zonas", "prefecturas", "regiones", "ciudades"]);

export const content: Dict["content"] = {
  hours: {
    closed: "Cerrado",
    everyDay: (hours: string) => `Todos los días ${hours}`,
    tomorrow: "mañana",
    dayAt: (day: string, time: string) => `${day} a ${lasS(time)}`,
    closedTodayOpens: (next: string) => `Cerrado hoy · abre ${next}`,
    closedToday: "Cerrado hoy",
    opensAt: (time: string) => `Abre a ${lasS(time)}`,
    openNow: (closes: string) => `Abierto ahora · cierra a ${lasS(closes)}`,
    closedNowOpens: (next: string) => `Cerrado ahora · abre ${next}`,
    closedNow: "Cerrado ahora",
  },

  duration: {
    underAMinute: "menos de un minuto",
    pair: (a: string, b: string) => `${a} ${b}`,
  },
  listMore: (n: string) => `${n} más`,
  nearLine: (place: string, distance: string) => `${place} (${distance})`,

  faq: {
    where: (kind: Kind, place: string) => (kind === "model" ? del(place) : `en ${place}`),
    nRestocks: f({ one: "# resurtido", other: "# resurtidos" }),
    restockA: ({ count, where, days, week, peak }: { count: string | null; where: string; days: string; week: string; peak: { hour: string; day: string | null } | null }) =>
      `${count == null ? `No se ha registrado ningún resurtido ${where} en los últimos ${days} días` : `${count} ${where} en los últimos ${days} días, ${week} esta semana`}${peak ? `, la mayoría hacia ${lasS(peak.hour)}, hora local${peak.day ? `, y sobre todo ${losDays(peak.day)}` : ""}` : ""}; Apple no publica ningún calendario.`,
    lastsNone: (where: string) => `Aún hay muy pocos pares de resurtido y agotamiento ${where} para medirlo.`,
    lasts: (days: string, duration: string) => `En los últimos ${days} días, una configuración resurtida siguió disponible ${aprox(duration)} (mediana) antes de volver a agotarse.`,
    storeIn: (store: string, line: string) => `${store} en ${line}`,
    nearestA: (stores: string) => `${stores}.`,

    modelStockQ: (model: string) => `¿Qué Apple Store tienen ${el(model)} disponible ahora?`,
    modelStockNone: (model: string) => `Ninguno en la última revisión; la lista de esta página se actualiza en cuanto un Apple Store de EE. UU. pone ${el(model)} disponible para recolección en la tienda.`,
    nUsStores: f({ one: "# Apple Store de EE. UU.", other: "# Apple Store de EE. UU." }),
    modelStockSome: (count: string) => `${count} en la última revisión, cada uno con sus configuraciones en esta página.`,
    priceQ: (model: string) => `¿Cuánto cuesta ${el(model)}?`,
    priceA: (low: string, high: string, storages: string, colors: string) => `De ${low} a ${high}, desbloqueado, según la capacidad (${storages}), en ${colors}.`,
    modelRestockQ: (model: string) => `¿Cada cuánto se resurte ${el(model)}?`,
    modelLastsQ: (model: string) => `¿Cuánto dura la disponibilidad ${del(model)} cuando aparece?`,
    reserveQ: (model: string) => `¿Puedo reservar ${el(model)} para recoger${loW(model)}?`,
    reserveA: "No; cuando una tienda pone disponible una configuración, la compras en apple.com eligiendo «Recolección», y te la guardan para el horario que elijas.",

    storeStockQ: (store: string, model: string) => `¿Tiene ${store} ${el(model)} disponible?`,
    nConfigs: f({ one: "# configuración", other: "# configuraciones" }),
    storeStockYes: (count: string) => `Sí, ${count} en la última revisión; la tabla de esta página indica la capacidad y el color.`,
    storeStockNo: (other: { pro: string; proMax: string } | null) => `No en la última revisión${other ? `, aunque tiene ${other.pro} configuraciones del iPhone 18 Pro y ${other.proMax} del 18 Pro Max` : ", y tampoco ninguna configuración del 18 Pro ni del 18 Pro Max"}.`,
    hoursQ: (store: string) => `¿Qué horario tiene ${store}?`,
    hoursA: ({ hours, today, address, phone }: { hours: string | null; today: string | null; address: string; phone: string | null }) =>
      `${hours ?? "El horario aparece en esta página"}${today ? `; hoy, ${today}` : ""}; ${address}${phone ? `, tel. ${phone}` : ""}.`,
    storeRestockQ: (store: string) => `¿Cada cuánto resurte ${store} el iPhone?`,
    storeLastsQ: (store: string) => `¿Cuánto dura la disponibilidad en ${store}?`,
    storeNearestQ: (store: string) => `¿Cuál es el otro Apple Store más cercano a ${store}?`,

    placeStockQ: (place: string, model: string) => `¿Qué Apple Store de ${place} tienen ${el(model)} disponible ahora?`,
    placeStockNone: (place: string, model: string) => `Ninguno en la última revisión; esta página se actualiza en cuanto una tienda de ${place} pone ${el(model)} disponible para recolección en la tienda.`,
    nStores: f({ one: "# tienda", other: "# tiendas" }),
    placeStockSome: (count: string, stores: string) => `${count} en la última revisión: ${stores}.`,
    countQ: (place: string) => `¿Cuántos Apple Store hay en ${place}?`,
    nAppleStores: f({ one: "# Apple Store", other: "# Apple Store" }),
    countMany: (count: string, stores: string) => `${count}, entre ellos ${stores}.`,
    countOne: (count: string, store: string) => `${count}: ${store}.`,
    placeRestockQ: (place: string) => `¿Cada cuánto resurten el iPhone los Apple Store de ${place}?`,
    placeLastsQ: (place: string) => `¿Cuánto dura la disponibilidad en ${place}?`,
    placeNearestQ: (place: string) => `¿Cuál es el Apple Store más cercano fuera de ${place}?`,
  },

  explainer: (kind: Kind, place: string) => {
    const at = kind === "store" ? place : kind === "model" ? "todos los Apple Store de EE. UU." : `los Apple Store de ${place}`;
    return [
      "El inventario para recolección en la tienda se vende en apple.com: al pagar eliges una configuración y una tienda, pagas en línea y lo recoges en la tienda, a menudo el mismo día. No es el inventario de los anaqueles ni el de las tiendas de los operadores.",
      `PickupChecker revisa cada configuración seguida en ${at} cada 15 segundos, y cada 5 cuando una alerta apunta a ella; un cambio solo cuenta tras una segunda revisión que lo confirme, así que una falla nunca se convierte en un resurtido o un agotamiento falsos.`,
      "Cada cambio confirmado queda registrado, y ese registro alimenta la gráfica y el historial de resurtidos de esta página.",
    ];
  },
  alertRule: "Una alerta = una tienda, un modelo, una capacidad y un color; la notificación (o el correo) sale segundos después de que apple.com lo marque como disponible.",

  titles: {
    state: (name: string, duoNow: string, stores: string) => [
      `Apple Store en ${name}: ${duoNow} de ${stores} ${duoNow === "1" ? "tiene" : "tienen"} el iPhone Duo`,
      `Apple Store en ${name}: disponibilidad del iPhone Duo en vivo`,
      `Apple Store en ${name}: disponibilidad del iPhone Duo`,
      `Apple Store ${name}: disponibilidad de iPhone`,
    ],
    city: (city: string, code: string, duoNow: string, stores: string) => [
      `Apple Store en ${city}, ${code}: ${duoNow} de ${stores} ${duoNow === "1" ? "tiene" : "tienen"} el iPhone Duo`,
      `Apple Store en ${city}, ${code}: disponibilidad del iPhone Duo`,
      `Apple Store ${city}, ${code}: disponibilidad del iPhone Duo`,
      `Apple Store ${city}: disponibilidad de iPhone`,
    ],
    store: (name: string, region: string | null) => {
      const r = region ? ` (${region})` : "";
      return [
        `${name}${r}: disponibilidad de iPhone hoy, recolección y horario`,
        `${name}${r}: disponibilidad de iPhone hoy y horario`,
        `${name}${r}: disponibilidad de iPhone y horario`,
        `${name}: disponibilidad de iPhone hoy, recolección y horario`,
        `${name}: disponibilidad de iPhone hoy y horario`,
        `${name}: disponibilidad de iPhone y horario`,
        `${name}: disponibilidad de iPhone`,
        `${name} – disponibilidad`,
      ];
    },
    model: (name: string, storesNow: string) => [
      `Disponibilidad ${del(name)}: ${storesNow} Apple Store ${loW(name)} ${storesNow === "1" ? "tiene" : "tienen"} ahora`,
      `${name}: ${storesNow} Apple Store ${loW(name)} ${storesNow === "1" ? "tiene" : "tienen"} disponible ahora`,
      `${name}: disponibilidad para recolección, en vivo`,
    ],
  },

  tokens: {
    tooFewToMeasure: "aún hay muy pocos datos para medirlo",
    noneLoggedYet: "aún no hay ninguno registrado",
    noneYet: "aún ninguno",
  },

  pattern: {
    none: (days: string) => `Ningún resurtido confirmado en los últimos ${days} días.`,
    nConfirmed: f({ one: "# resurtido confirmado", other: "# resurtidos confirmados" }),
    countIn: (count: string, days: string) => `${count} en los últimos ${days} días`,
    stay: (minutes: string) => `; normalmente sigue disponible ~${minutes} min antes de agotarse`,
    nDays: f({ one: "# día", other: "# días" }),
    tooFew: (count: string, onDays: string | null, stay: string) => `${count}${onDays ? ` en ${onDays}` : ""}: aún muy pocos para hablar de un patrón${stay}.`,
    usual: (hour: string, weekday: string | null, count: string, stay: string) => `Resurte sobre todo hacia ${lasS(hour)}, hora local${weekday ? `, y el día con más resurtidos es el ${fixDay(weekday)}` : ""}; ${count}${stay}.`,
  },

  regionNouns: {
    state: f({ one: "estado", other: "estados" }),
    province: f({ one: "provincia", other: "provincias" }),
    area: f({ one: "zona", other: "zonas" }),
    department: f({ one: "departamento", other: "departamentos" }),
    prefecture: f({ one: "prefectura", other: "prefecturas" }),
    emirate: f({ one: "emirato", other: "emiratos" }),
    canton: f({ one: "cantón", other: "cantones" }),
    region: f({ one: "región", other: "regiones" }),
    county: f({ one: "provincia", other: "provincias" }),
    city: f({ one: "ciudad", other: "ciudades" }),
  } as Record<string, Forms>,

  measured: "Cómo se mide",

  faqTitle: "Preguntas frecuentes",
  breadcrumb: "Ruta de navegación",
  keepExploring: "Sigue explorando",
  browse: {
    storesByState: "Tiendas por estado",
    allStatesCities: "Todos los estados y ciudades →",
    liveByModel: "Disponibilidad en vivo por modelo",
    modelStock: (model: string) => `Disponibilidad ${del(model)}`,
    thisPage: "esta página",
    restockLog: (short: string) => `Registro de resurtidos ${del(short)}`,
    liveMap: "Mapa en vivo",
    mostStores: "Más tiendas",
    allStates: "Todos los estados",
    bigCities: "Grandes ciudades",
    cities: "Ciudades",
    storesBy: (region: string) => `Tiendas por ${region}`,
    allStoresIn: ({ country }: { inName: string; country: string }) => <>Todos los Apple Store de {country} →</>,
    allRegions: (regions: string) => `${FEM.has(regions) ? "Todas las" : "Todos los"} ${regions}`,
  },
  modelCards: "Por iPhone",
  narrative: {
    lastRestock: (config: ReactNode, at: ReactNode, ago: ReactNode) => <>{" "}Último resurtido: {config}{at}, {ago}.</>,
    at: (store: ReactNode) => <> en {store}</>,
  },
  statStrip: {
    inStockNow: "Disponible ahora",
    ofStores: (n: string) => `de ${n} tiendas`,
    stores: "Tiendas",
    nCities: f({ one: "# ciudad", other: "# ciudades" }),
    tracked: "seguidas",
    modelNow: (short: string) => `${short} ahora`,
    configsInStock: "configuraciones disponibles",
    storesWithStock: f({ one: "tienda con disponibilidad", other: "tiendas con disponibilidad" }),
    restocks24h: "Resurtidos 24 h",
    scoped: (label: string, model: string) => `${label} · ${model}`,
    restocksHint: (week: string, month: string, days: string) => `${week} en 7 d · ${month} en ${days} d`,
    sellOuts: (days: string) => `Agotamientos ${days} d`,
    stays: (duration: string) => `dura ~${duration}`,
    noPairs: "aún sin pares",
    lastRestock: "Último resurtido",
    noneYet: "aún ninguno",
    inLastDays: (days: string) => `en los últimos ${days} días`,
  },
  product: {
    chooseIphone: "Elige el iPhone",
    storage: "Capacidad",
    color: "Color",
    all: "Todos",
    numbersAre: (unit: ReactNode) => <>Cifras = {unit} con disponibilidad ahora.</>,
    seen: (ago: ReactNode) => <>visto {ago}</>,
    last: (ago: ReactNode) => <>última vez {ago}</>,
    notSeenYet: "aún no visto",
    firstCheckPending: "primera revisión pendiente",
    inStock: "Disponible",
    inStockLower: "disponible",
    none: "ninguno",
    here: "aquí",
    notAvailable: "No disponible",
    notCheckedYet: "Aún sin revisar",
    availableForPickup: "Disponible para recolección",
    since: (ago: ReactNode) => <> · desde {ago}</>,
    lastInStock: (ago: ReactNode) => <>Disponible por última vez {ago}</>,
    neverSeen: "Aún no se ha visto disponible aquí",
    firstCheckSoon: "Primera revisión en menos de un minuto",
    buy: "Comprar en apple.com",
    checked: (checked: ReactNode, note: ReactNode) => <>Revisado {checked} · {note}</>,
    checkNote: "cada 15 s; 5 s con alerta",
  },

  source: (source: ReactNode) => <>Fuente: {source}</>,
  photoCredit: (link: ReactNode) => <>Foto: {link}</>,
  sources: "Fuentes",
  allUsStores: "los 269 Apple Store de EE. UU.",
  trackerSource: (where: ReactNode, since: ReactNode, asOf: ReactNode) => <>Seguimiento en vivo de PickupChecker: cada configuración del iPhone Duo, 18 Pro y 18 Pro Max en {where}, revisada cada 15 segundos (cada 5 en las tiendas con alertas) desde el {since}; cifras de esta página al {asOf}.</>,
  live: {
    configsCaption: (stores: ReactNode, model: ReactNode) => <>Apple Store (de {stores}) con cada configuración del {model} para recolección ahora · en vivo</>,
    storage: "Capacidad",
    pricesCaption: (model: ReactNode) => <>Precios del {model} en apple.com (desbloqueado, sin impuestos) y disponibilidad para recolección en vivo</>,
    price: "Precio",
    bestColor: "Mejor color, tiendas ahora",
    noRestock: (model: string) => `Aún no hay ningún resurtido ${del(model)} registrado.`,
    clockLabel: (model: string) => `${del(model)} en todo el país`,
    storesWithIt: "Tiendas con disponibilidad ahora",
    pairsInStock: "Pares tienda × configuración disponibles",
    restocksLogged: "Resurtidos registrados",
    medianTime: "Tiempo mediano disponible",
    underOneMin: (min: string) => `< ${min}`,
  },

  photos: {
    "apple-store-pickup-counter": { alt: "Mostrador de recolección de madera con el letrero Pickup dentro de un Apple Store", caption: "Los pedidos con recolección en la tienda se entregan en un mostrador como este." },
    "phone-map": { alt: "Manos usando una app de mapas en un celular al aire libre", caption: "La distancia importa más de lo que parece cuando un resurtido dura un minuto." },
    "phone-card-payment": { alt: "Una mujer con un iPhone y una tarjeta de crédito pagando en línea", caption: "Pagar en línea para recoger en la tienda." },
    "phone-on-box": { alt: "Un celular nuevo apoyado sobre su caja blanca", caption: "Un celular nuevo, recién sacado de la caja." },
    "city-map-phone": { alt: "Dos personas consultando un mapa de la ciudad en un celular", caption: "Planear la ruta hasta la tienda." },
    "phone-notification": { alt: "Mano sosteniendo un celular con notificaciones en la pantalla de bloqueo", caption: "Una alerta llega a la pantalla de bloqueo." },
    "apple-store-crowd-inside": { alt: "Gente haciendo fila dentro de un Apple Store lleno en un centro comercial", caption: "Filas en un Apple Store la semana del lanzamiento: el inventario que llega a la tienda vuela en minutos." },
    "apple-store-glass-canopy": { alt: "Apple Store con fachada de cristal y marquesina de madera de noche", caption: "Un Apple Store con fachada de cristal al caer la noche." },
    "apple-store-night-vancouver": { alt: "Un Apple Store iluminado de noche en Vancouver", caption: "Apple Store de noche: la disponibilidad para recolección puede aparecer a cualquier hora, pero llega mucho más a menudo por la mañana." },
    "phone-hand-camera": { alt: "Persona sosteniendo un iPhone con triple cámara", caption: "Los modelos Pro son por los que se hace fila." },
    "place-es-spain": { alt: "La Ciudad de las Artes y las Ciencias de Valencia bajo un cielo azul", caption: "La Ciudad de las Artes y las Ciencias, Valencia." },
    "place-es-madrid-region": { alt: "Los rascacielos de las Cuatro Torres, en el norte de Madrid, con la sierra al fondo", caption: "Las Cuatro Torres, el distrito de negocios de Madrid." },
    "place-es-madrid": { alt: "El edificio Metrópolis en la Gran Vía de Madrid bajo un cielo despejado", caption: "El edificio Metrópolis, en la Gran Vía de Madrid." },
    "place-es-barcelona": { alt: "Vista aérea de la Sagrada Família sobre el Eixample de Barcelona al atardecer", caption: "La Sagrada Família, Barcelona, al atardecer." },
  },
};
