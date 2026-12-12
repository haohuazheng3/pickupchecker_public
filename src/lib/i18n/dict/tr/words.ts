/**
 * Turkish word helpers shared by the tr server dictionaries: case suffixes on names (vowel harmony, the
 * apostrophe proper nouns take), country phrases ("Türkiye'de", "ABD'nin"), region nouns, the tax inside a
 * price, hours ("09:00") and Apple's colour names inside an English product name. Polite "siz" throughout,
 * Apple Türkiye's wording («Mağaza İçinde Teslim Alma», «Mevcut», «stokta yok»).
 */
import { COUNTRIES, type Country, type CountryCode } from "@/lib/apple/countries";
import { includedRate, taxName } from "@/content/country-tax";
import { num, price } from "@/lib/i18n/format";
import { colorLabel, countryLabel } from "@/lib/i18n/places";

export const L = "tr" as const;

/** A number as Turkey writes it ("1.234"). */
export const n = (x: number): string => num(L, x);
/** "%20": the percent sign goes first in Turkish. */
export const pc = (x: number): string => `%${num(L, x)}`;
/** A price in the store country's currency, as Turkey writes it ("₺229.999"). */
export const money = (c: Country | CountryCode, v: number): string => price(L, typeof c === "string" ? COUNTRIES[c] : c, v);
/** First letter upper-cased the Turkish way ("istanbul" → "İstanbul", never "Istanbul"). */
export const cap = (s: string): string => (s ? s[0].toLocaleUpperCase("tr-TR") + s.slice(1) : s);

/* ---------------------------------------------------------------- case suffixes */

export type Case = "loc" | "abl" | "dat" | "gen" | "acc";

/**
 * How a name is said, where its spelling would give the wrong vowel: English names take their suffix by
 * pronunciation ("Apple Store'da": "stor"; "iPhone'da": "ayfon"; "Pro Max'te": "meks").
 * The Mac Studio's names need no row of their own: "Mac Studio'nun" / "Mac Studio'yu" and "M5 Ultra'nın" /
 * "M5 Ultra'yı" follow from the spelling (a final o, a final a), "Mac Studio M5 Max'in" / "M5 Max'te" from the
 * "max" row (front vowel, as Apple Türkiye writes "Pro Max'e"). No name ends in a bare "Mac"; one that did would
 * need a row ("mek": "Mac'te"), since the spelling gives "Mac'da".
 */
const SAID: [RegExp, string][] = [
  [/apple store$/i, "stor"], [/store$/i, "stor"], [/center$/i, "sentır"], [/iphone$/i, "ayfon"], [/apple$/i, "epıl"],
  [/pro max$/i, "meks"], [/max$/i, "meks"], [/pickupchecker$/i, "çekır"], [/mall$/i, "mol"], [/plus$/i, "plas"],
  [/abd$/i, "abede"], [/bae$/i, "beae"], [/kdv$/i, "kadeve"], [/gb$/i, "bayt"], [/tb$/i, "bayt"], [/avm$/i, "aveme"],
  [/safari$/i, "safari"], [/android$/i, "androyd"], [/stripe$/i, "strayp"], [/chrome$/i, "krom"],
];
/** A final digit as it is read. */
const DIGIT = ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
/** Round numbers read differently from their last digit: 10 "on", 20 "yirmi", 30 "otuz"… 00 "yüz". */
const TENS: Record<string, string> = { "10": "on", "20": "yirmi", "30": "otuz", "40": "kırk", "50": "elli", "60": "altmış", "70": "yetmiş", "80": "seksen", "90": "doksan", "00": "yüz" };
/** Compound names that end in a possessive suffix take a buffer n: "Bağdat Caddesi'nde", "Birleşik Devletleri'nin". */
const POSSESSIVE = /(caddesi|meydanı|merkezi|adası|bulvarı|sokağı|mağazası|devletleri|emirlikleri|krallığı|cumhuriyeti|bölgesi|eyaleti|ili|rengi|sayfası|uygulaması)$/i;

const VOWELS = "aeıioöuü";
const BACK = "aıou";
const ROUND = "oöuü";
const VOICELESS = "çfhkpsşt";

function said(word: string): string {
  const w = word.trim().toLocaleLowerCase("tr-TR").replace(/[’'"”»)\]]+$/, "");
  for (const [re, s] of SAID) if (re.test(w)) return s;
  const d = w.match(/(\d)(\d)?$/);
  if (d) return d[2] != null ? (d[2] === "0" ? TENS[`${d[1]}0`] ?? DIGIT[0] : DIGIT[Number(d[2])]) : DIGIT[Number(d[1])];
  return w;
}

/** The bare suffix a name takes ("da", "nin", "ya"…), by its last vowel and last sound. */
export function suffix(word: string, k: Case): string {
  const w = said(word);
  let v = "e";
  for (let i = w.length - 1; i >= 0; i--) if (VOWELS.includes(w[i])) { v = w[i]; break; }
  const last = w[w.length - 1] ?? "";
  const endsVowel = VOWELS.includes(last);
  const back = BACK.includes(v);
  const a = back ? "a" : "e";
  const i4 = back ? (ROUND.includes(v) ? "u" : "ı") : ROUND.includes(v) ? "ü" : "i";
  const buf = POSSESSIVE.test(word.trim());
  if (k === "loc" || k === "abl") {
    const d = buf ? "nd" : VOICELESS.includes(last) ? "t" : "d";
    return `${d}${a}${k === "abl" ? "n" : ""}`;
  }
  if (k === "dat") return `${buf ? "n" : endsVowel ? "y" : ""}${a}`;
  if (k === "gen") return `${buf || endsVowel ? "n" : ""}${i4}n`;
  return `${buf ? "n" : endsVowel ? "y" : ""}${i4}`;
}
/** A proper name with its case suffix after an apostrophe: "İstanbul'da", "Apple Zorlu Center'ın". */
export const withCase = (name: string, k: Case): string => `${name}'${suffix(name, k)}`;
/** "İstanbul'da", "Türkiye'de", "Apple Akasya'da": in / at. */
export const da = (name: string): string => withCase(name, "loc");
/** "İstanbul'dan": from. */
export const dan = (name: string): string => withCase(name, "abl");
/** "İstanbul'a", "Türkiye'ye": to. */
export const ya = (name: string): string => withCase(name, "dat");
/** "İstanbul'un", "Türkiye'nin": of. */
export const nin = (name: string): string => withCase(name, "gen");
/** "İstanbul'u", "Türkiye'yi": the object of a verb. */
export const yi = (name: string): string => withCase(name, "acc");

/* ---------------------------------------------------------------- countries */

/** "Türkiye", "ABD", "Birleşik Krallık" (places.ts shortens the long official names). */
export const ulke = (cc: CountryCode): string => countryLabel(cc, L);
/** "Türkiye'de", "ABD'de", "Birleşik Krallık'ta". */
export const ulkede = (cc: CountryCode): string => da(ulke(cc));
/** "Türkiye'nin", "ABD'nin". */
export const ulkenin = (cc: CountryCode): string => nin(ulke(cc));
/** "Türkiye'deki" (the stores in Turkey: "Türkiye'deki Apple Store'lar"). */
export const ulkedeki = (cc: CountryCode): string => `${ulkede(cc)}ki`;
/** "Türkiye genelinde": across the whole country. */
export const ulkeGenelinde = (cc: CountryCode): string => `${ulke(cc)} genelinde`;
/** "İstanbul'daki" for any place or store name. */
export const daki = (name: string): string => `${da(name)}ki`;

/** A country's word for its regions (countries.ts regionNoun). Turkish nouns do not change after a number. */
export const NOUNS: Record<string, string> = {
  state: "eyalet", province: "eyalet", area: "bölge", department: "il", prefecture: "bölge", emirate: "emirlik",
  canton: "kanton", region: "bölge", county: "il", city: "şehir",
};
/** "il" for Turkey's own provinces, the table above elsewhere. */
export const noun = (c: Country, us = false): string => (us ? NOUNS.state : c.cc === "tr" ? "il" : NOUNS[c.regionNoun ?? "area"] ?? NOUNS.area);

/* ---------------------------------------------------------------- tax */

/** "KDV", "GST", "tüketim vergisi": the tax inside Apple's price. */
export function vergi(c: Country): string {
  const t = taxName(c);
  return t === "VAT" ? "KDV" : t === "consumption tax" ? "tüketim vergisi" : t === "sales tax" ? "satış vergisi" : t;
}
/** What a price holds: "KDV dahil (%20)"; the US and Canada: before tax; Hong Kong: none. */
export function taxNote(c: Country): string {
  if (c.cc === "us") return "eyalete göre değişen satış vergisi hariç";
  if (c.cc === "ca") return "vergiler hariç (GST/HST ve eyalet vergileri ayrıca eklenir)";
  const r = includedRate(c);
  return r == null ? "KDV veya satış vergisi yok" : `${vergi(c)} dahil (${pc(r)})`;
}

/* ---------------------------------------------------------------- hours and days */

/** "09:00" for a local hour, "00:00" at midnight. */
export const h = (x: number): string => `${String(((x % 24) + 24) % 24).padStart(2, "0")}:00`;
/** "09:00–11:00". */
export const range = (from: number, to: number): string => `${h(from)}–${h(to)}`;
/** "09:00–11:00 arasında". */
export const between = (from: number, to: number): string => `${range(from, to)} arasında`;
/** "saat 09:00 civarında": around an hour (no suffix on the figure to get wrong). */
export const around = (x: number): string => `saat ${h(x)} civarında`;

/** An English hour label that reached a Turkish sentence ("10 AM", "noon") → "10:00". */
export function fixHour(s: string): string {
  if (s === "noon") return "12:00";
  if (s === "midnight") return "00:00";
  const m = s.match(/^(\d{1,2}) (AM|PM)$/);
  if (!m) return s;
  return h(Number(m[1]) % 12 + (m[2] === "PM" ? 12 : 0));
}
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_TR = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
/** An English weekday that reached a Turkish sentence → "Pazartesi". */
export const fixDay = (s: string): string => (DAYS_EN.includes(s) ? DAYS_TR[DAYS_EN.indexOf(s)] : s);
/** "Pazartesi günleri": on Mondays. */
export const gunleri = (day: string): string => `${fixDay(day)} günleri`;

/* ---------------------------------------------------------------- counts (Turkish keeps the singular after a number) */

/** "1 Apple Store" / "12 Apple Store". */
export const apples = (x: number): string => `${n(x)} Apple Store`;
/** "5 mağaza". */
export const magaza = (x: number): string => `${n(x)} mağaza`;
/** "14 stok yenilemesi". */
export const yenileme = (x: number): string => `${n(x)} stok yenilemesi`;
/** "10 şehir". */
export const sehir = (x: number): string => `${n(x)} şehir`;
/** "3 gün". */
export const gun = (x: number): string => `${n(x)} gün`;
/** "3 kez": times. */
export const kez = (x: number): string => `${n(x)} kez`;

/** Apple's colour names inside an English product name: "iPhone Duo 256GB Night Sky" → "iPhone Duo 256GB Gece Rengi". */
export const tc = (s: string): string => s.replace(/Night Sky|Star White|Black|Burgundy|Glacier|Silver/g, (m) => colorLabel(m, L));

/** Other trackers' published check intervals (plans.ts OTHER_TRACKERS), in Turkish. */
export function otherTrackers(en: string): string {
  const m = en.match(/^(\d+) seconds to (\d+) minutes$/);
  return m ? `${m[1]} saniye ile ${m[2]} dakika arasında` : en;
}
/** A duration after "about": "yaklaşık 1 dk", but "bir dakikadan kısa" as it is. */
export const aprox = (d: string): string => (/kısa|az$/.test(d) ? d : `yaklaşık ${d}`);
