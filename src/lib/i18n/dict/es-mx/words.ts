/**
 * Spanish (Mexico) word helpers shared by the es-MX server dictionaries: country phrases ("en México", "del Reino
 * Unido"), region nouns with their gender, the tax inside a price, hours ("las 9:00") and Apple's colour names
 * inside an English product name. Mexican Spanish, "tú" / "ustedes", Apple México's wording («Recolección en la
 * tienda», «Disponible», «No está disponible por el momento»), a 12-hour clock ("9:00 a.m.") and Mexico's figures
 * ("1,234", "16%").
 */
import { COUNTRIES, type Country, type CountryCode } from "@/lib/apple/countries";
import { includedRate, taxName } from "@/content/country-tax";
import { num, price } from "@/lib/i18n/format";
import { colorLabel, countryLabel } from "@/lib/i18n/places";

export const L = "es-MX" as const;

/** A number as Mexico writes it ("1,234"). */
export const n = (x: number): string => num(L, x);
/** "16%" (no space, a decimal point: "14.975%"). */
export const pc = (x: number): string => `${num(L, x)}%`;
/** A price in the store country's currency, as Mexico writes it ("$47,999"; other currencies with their code: "USD 1,999"). */
export const money = (c: Country | CountryCode, v: number): string => price(L, typeof c === "string" ? COUNTRIES[c] : c, v);

/** Short Spanish names where Intl's are long. */
const NAME: Partial<Record<CountryCode, string>> = { us: "Estados Unidos", hk: "Hong Kong" };
/** Names that take an article in Spanish. */
const ART: Partial<Record<CountryCode, string>> = { uk: "el Reino Unido", nl: "los Países Bajos", ae: "los Emiratos Árabes Unidos" };
/** "España", "Reino Unido". */
export const pais = (cc: CountryCode): string => NAME[cc] ?? countryLabel(cc, L);
const withArt = (cc: CountryCode): string => ART[cc] ?? pais(cc);
/** "en España", "en el Reino Unido". */
export const enPais = (cc: CountryCode): string => `en ${withArt(cc)}`;
/** "de España", "del Reino Unido", "de los Países Bajos". */
export const dePais = (cc: CountryCode): string => {
  const a = withArt(cc);
  return a.startsWith("el ") ? `del ${a.slice(3)}` : `de ${a}`;
};

/** A country's word for its regions (countries.ts regionNoun), with its gender. */
export interface Noun { one: string; other: string; f: boolean }
export const NOUNS: Record<string, Noun> = {
  state: { one: "estado", other: "estados", f: false },
  province: { one: "provincia", other: "provincias", f: true },
  area: { one: "zona", other: "zonas", f: true },
  department: { one: "departamento", other: "departamentos", f: false },
  prefecture: { one: "prefectura", other: "prefecturas", f: true },
  emirate: { one: "emirato", other: "emiratos", f: false },
  canton: { one: "cantón", other: "cantones", f: false },
  region: { one: "región", other: "regiones", f: true },
  // Sweden's län: "provincias" in Spanish.
  county: { one: "provincia", other: "provincias", f: true },
  city: { one: "ciudad", other: "ciudades", f: true },
};
export const noun = (c: Country, us = false): Noun => (us ? NOUNS.state : NOUNS[c.regionNoun ?? "area"] ?? NOUNS.area);
export const cap = (s: string): string => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "IVA", "GST", "impuesto sobre el consumo": the tax inside Apple's price. */
export function impuesto(c: Country): string {
  const t = taxName(c);
  return t === "VAT" ? "IVA" : t === "consumption tax" ? "impuesto sobre el consumo" : t === "sales tax" ? "impuesto sobre las ventas" : t;
}
/** What a price holds: "IVA incluido (21 %)"; Canada: before tax; Hong Kong: none. */
export function taxNote(c: Country): string {
  if (c.cc === "us") return "sin el impuesto sobre las ventas, que varía según el estado";
  if (c.cc === "ca") return "sin impuestos (GST/HST y los provinciales se suman aparte)";
  const r = includedRate(c);
  return r == null ? "sin IVA ni impuesto sobre las ventas" : `${impuesto(c)} incluido (${pc(r)})`;
}

/** "9:00 a.m." for a local hour (format.hour's Mexican form), "12:00 a.m." at midnight. */
export const h = (x: number): string => { const k = ((x % 24) + 24) % 24; return `${k % 12 === 0 ? 12 : k % 12}:00 ${k < 12 ? "a.m." : "p.m."}`; };
/** "las 9:00 a.m." / "la 1:00 p.m.". */
export const lasH = (x: number): string => `${((x % 24) + 24) % 12 === 1 ? "la" : "las"} ${h(x)}`;
/** "9:00–11:00". */
export const range = (from: number, to: number): string => `${h(from)}–${h(to)}`;
/** "entre las 9:00 y las 11:00". */
export const between = (from: number, to: number): string => `entre ${lasH(from)} y ${lasH(to)}`;

/** Apple's colour names inside an English product name: "iPhone Duo 256GB Night Sky" → "iPhone Duo 256GB Cielo nocturno". */
export const tc = (s: string): string => s.replace(/Night Sky|Star White|Black|Burgundy|Glacier|Silver/g, (m) => colorLabel(m, L));

/**
 * A product's gender, read from its name. Apple México treats the Mac as feminine ("la Mac Studio", "la nueva Mac
 * Studio", apple.com/mx/mac-studio, 2026-12-11); every other product the site names is masculine ("el iPhone Duo",
 * "el Apple TV 4K", "el Apple HomeView", and the short names "el Duo", "el 18 Pro"). Spain's dictionary needs none
 * of this: Apple España writes "el Mac Studio".
 */
export const fem = (name: string): boolean => /^Mac/.test(name);
/**
 * The word before a product name, alone: "el" / "la", "del" / "de la", "al" / "a la", and the pronoun that stands
 * for the product ("lo tiene" / "la tiene"). JSX sentences use these inside the text that precedes the name
 * ({` tiene ${elW(name)} `}{name}), so the name stays the text node it was and a masculine name renders the same HTML as before.
 */
export const elW = (name: string): string => (fem(name) ? "la" : "el");
export const delW = (name: string): string => (fem(name) ? "de la" : "del");
export const alW = (name: string): string => (fem(name) ? "a la" : "al");
export const loW = (name: string): string => (fem(name) ? "la" : "lo");
/** "el Apple TV 4K" / "la Mac Studio". */
export const el = (name: string): string => `${elW(name)} ${name}`;
/** "del Apple TV 4K" / "de la Mac Studio". */
export const del = (name: string): string => `${delW(name)} ${name}`;
/** "al Apple TV 4K" / "a la Mac Studio". */
export const al = (name: string): string => `${alW(name)} ${name}`;
/**
 * A version label that stands for a Mac: the product itself ("Mac Studio M5 Max") or its chip alone ("M5 Max",
 * "M5 Ultra"), which is how a Mac Studio's versions are labelled where another product's read "128GB Negro".
 */
export const femVersion = (label: string): boolean => fem(label) || /^M\d/.test(label);

/** An English hour label that reached a Spanish sentence ("10 AM", "noon") → "10:00". */
export function fixHour(s: string): string {
  if (s === "noon") return "12:00 p.m.";
  if (s === "midnight") return "12:00 a.m.";
  const m = s.match(/^(\d{1,2}) (AM|PM)$/);
  if (!m) return s;
  const x = Number(m[1]) % 12 + (m[2] === "PM" ? 12 : 0);
  return h(x);
}
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_ES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
/** An English weekday that reached a Spanish sentence → "lunes". */
export const fixDay = (s: string): string => (DAYS_EN.includes(s) ? DAYS_ES[DAYS_EN.indexOf(s)] : s);

/** "1 Apple Store" / "12 Apple Store": the brand stays invariable in Spanish, as Apple España writes it ("los Apple Store"). */
export const apples = (x: number): string => `${n(x)} Apple Store`;
/** "1 tienda" / "5 tiendas". */
export const tiendas = (x: number): string => `${n(x)} ${x === 1 ? "tienda" : "tiendas"}`;
/** "1 resurtido" / "14 resurtidos": what Mexico calls a restock (masculine: "un resurtido confirmado"). */
export const reposiciones = (x: number): string => `${n(x)} ${x === 1 ? "resurtido" : "resurtidos"}`;
/** "1 ciudad" / "10 ciudades". */
export const ciudades = (x: number): string => `${n(x)} ${x === 1 ? "ciudad" : "ciudades"}`;
/** "1 día" / "3 días". */
export const dias = (x: number): string => `${n(x)} ${x === 1 ? "día" : "días"}`;
/** Verb agreement: "tiene" / "tienen". */
export const v = (x: number, one: string, many: string): string => (x === 1 ? one : many);

/** Countries Spanish treats as feminine ("toda España") vs masculine ("todo Japón"). */
const FEM_COUNTRIES = new Set<CountryCode>(["es", "fr", "it", "de", "ch", "se", "at", "be", "au", "kr", "tr"]);
/** "toda España", "todo Japón", "todo el Reino Unido", "todos los Países Bajos". */
export function todoPais(cc: CountryCode): string {
  const a = withArt(cc);
  if (a.startsWith("los ")) return `todos ${a}`;
  if (a.startsWith("el ")) return `todo ${a}`;
  return `${FEM_COUNTRIES.has(cc) ? "toda" : "todo"} ${a}`;
}
/** "los lunes", "los sábados". */
export const losDias = (day: string): string => { const d = fixDay(day); return /o$/.test(d) ? `los ${d}s` : `los ${d}`; };
/** Other trackers' published check intervals (plans.ts OTHER_TRACKERS), in Spanish. */
export function otherTrackers(en: string): string {
  const m = en.match(/^(\d+) seconds to (\d+) minutes$/);
  return m ? `de ${m[1]} segundos a ${m[2]} minutos` : en;
}
/** A duration after "about": "alrededor de 1 min", but "menos de un minuto" as it is. */
export const aprox = (d: string): string => (/^menos /.test(d) ? d : `alrededor de ${d}`);
