/**
 * Turkish (Türkiye): place — the copy builders of the country pages (/tr-tr/…): titles, Answer-First intros,
 * keyword sections, price/KDV sections and FAQs, built from the country's live numbers. Same functions, arguments
 * and return shapes as English (lib/seo/countryCopy.ts). Titles lead with what Turkey types: "Apple Store İstanbul",
 * "Apple Zorlu Center", "iPhone Duo stok", "iPhone Duo Türkiye fiyatı". Names take their case suffix through the
 * words.ts helpers ("İstanbul'da"); counted nouns stay singular ("3 mağaza"); "k of n stores" reads
 * "n mağazanın k'sinde".
 */
import type { Dict } from "../en";
import { MODELS, catalogFor, citiesWithStores, statesWithStores, storesOf, modelByKey, type ModelKey, type Store } from "@/lib/apple/catalog";
import { COUNTRIES, type CountryCode } from "@/lib/apple/countries";
import { INTL_TRACKING_SINCE, priceOf, priceRange, scarcest, pairsPct, duoStoresNow, type IntlPlaceInput, type HomeCopyInput, type RestockTimesBrief } from "@/lib/seo/countryCopy";
import { CA_PROVINCE_TAX, TAX_SOURCES, beforeTax, includedRate, pickupHelp, storeListSource, withProvinceTax } from "@/content/country-tax";
import { alertHref, fmtDuration, type FaqItem } from "@/lib/seo/enrich";
import { fitTitleW, list, monthDay, stamp } from "@/lib/i18n/format";
import { appleStoreLabel, cityLabel, regionLabel } from "@/lib/i18n/places";
import type { Block, Faq, Source } from "@/lib/content/types";
import type { KeywordSection } from "@/components/content/KeywordSections";
import { content } from "./content";
import { L, n, pc, money, ulke, ulkede, ulkedeki, noun, cap, vergi, taxNote, h, apples, magaza, yenileme, sehir, kez, tc, aprox, da, daki, nin, suffix } from "./words";

/** "takibin başladığı 2 Kasım tarihinden bu yana" while the 30-day window still reaches back to the start. */
function sinceWhen(now = Date.now()): string {
  return sinceWhenIn(undefined, now);
}
/**
 * The same phrase for one country: Turkey and Mexico began on 21 November, the others on 2 November. The day is
 * followed by "tarihinden", so the date itself takes no case suffix.
 */
function sinceWhenIn(cc?: CountryCode, now = Date.now()): string {
  const since = cc ? COUNTRIES[cc].trackingSince : INTL_TRACKING_SINCE;
  return now - Date.parse(`${since}T00:00:00Z`) < 30 * 86400_000 ? `takibin başladığı ${monthDay(L, since)} tarihinden bu yana` : "son 30 günde";
}

/** "21 Kas 13:04 GMT+3" in the country's zone. */
const whenIn = (cc: CountryCode, iso: string | Date): string => stamp(L, iso, COUNTRIES[cc].timeZone, true);

/** The region or city of a place input, in Turkish ("İstanbul"). */
const nameOf = (i: IntlPlaceInput): string => (i.kind === "city" ? cityLabel(i.cc, i.name, L) : regionLabel(i.cc, i.name, L));
const apple = (s: Store): string => appleStoreLabel(s, L);

/** "mağazada" / "3 mağazada": at the stores of a place, for titles ("mağaza" always takes -da). */
const atStores = (x: number): string => (x === 1 ? "mağazada" : `${magaza(x)}da`);
/** "3 mağazanın": of the x stores ("mağaza" always takes -nın). */
const ofStores = (x: number): string => `${magaza(x)}nın`;
/**
 * The possessive a written figure takes, by how it is read: "2" → "si", "3" → "ü", "6" → "sı", "10" → "u"
 * (a round thousand reads "bin", a round million "milyon").
 */
function possSuffix(figure: string): string {
  if (/\.000\.000$/.test(figure)) return "u";
  if (/\.000$/.test(figure)) return "i";
  return suffix(figure, "acc").replace(/^y/, "s");
}
/** "2'sinde", "3'ünde", "6'sında"; none: "hiçbirinde" (at k of a group: "3 mağazanın 2'sinde"). */
function atNOf(x: number): string {
  if (x === 0) return "hiçbirinde";
  const p = possSuffix(n(x));
  return `${n(x)}'${p}nd${/[aıou]$/.test(p) ? "a" : "e"}`;
}
/** Without a verb (in brackets, after a colon): "3 mağazanın 2'sinde", "3 mağazanın hiçbirinde"; one store: "mağazada var" / "mağazada yok". */
const atKOf = (k: number, x: number): string => (x === 1 ? (k === 0 ? "mağazada yok" : "mağazada var") : `${ofStores(x)} ${atNOf(k)}`);
/** "**3 mağazanın 2'sinde** iPhone Duo var" / "**3 mağazanın hiçbirinde** iPhone Duo yok"; one store: "**Tek mağazada** …". */
const storesHave = (k: number, x: number, what: string): string => `**${x === 1 ? "Tek mağazada" : `${ofStores(x)} ${atNOf(k)}`}** ${what} ${k === 0 ? "yok" : "var"}`;
/** The subject of "… şu anda iPhone Duo yok": "**Tek mağazada**" / "**İki mağazada da**" / "**5 mağazanın hiçbirinde**". */
const noneOf = (x: number): string => (x === 1 ? "**Tek mağazada**" : x === 2 ? "**İki mağazada da**" : `**${ofStores(x)} hiçbirinde**`);
/** A region noun inside a name: "İstanbul ili", "Ontario eyaleti", "Dubai emirliği". */
const NOUN_OF: Record<string, string> = { il: "ili", eyalet: "eyaleti", bölge: "bölgesi", emirlik: "emirliği", kanton: "kantonu", şehir: "şehri" };
const regionOf = (cc: CountryCode, name: string): string => { const nn = noun(COUNTRIES[cc]); return `${name} ${NOUN_OF[nn] ?? nn}`; };

/* ------------------------------------------------------------------ tax */

function taxSentence(cc: CountryCode, region?: string): string {
  const c = COUNTRIES[cc];
  const duo = priceOf(cc, "duo");
  if (duo == null) return "";
  if (cc === "ca") {
    const t = region ? withProvinceTax(duo, region) : null;
    if (t) return `Apple'ın iPhone Duo 256GB için ${money(c, duo)} fiyatına vergi dahil değildir; ${region} eyaletinde ${pc(t.rate)} ${CA_PROVINCE_TAX[region!].label} eklenince yaklaşık ${money(c, t.total)} eder.`;
    return `Apple'ın iPhone Duo 256GB için ${money(c, duo)} fiyatına vergi dahil değildir: eyalete göre üzerine ${pc(5)} ile ${pc(15)} arasında vergi eklenir.`;
  }
  const r = includedRate(c);
  if (r == null) return `iPhone Duo 256GB fiyatı ${money(c, duo)}; Hong Kong'da satış vergisi olmadığı için mağazadan teslim alırken ödeyeceğiniz tutar da budur.`;
  return `${ulkede(cc)} iPhone Duo 256GB fiyatı ${money(c, duo)}; bu fiyata ${pc(r)} ${vergi(c)} dahildir: apple.com'daki fiyat, mağazadan teslim alırken ödeyeceğiniz tutarın aynısıdır.`;
}

const PRICE_ROWS: [ModelKey, string][] = [["duo", "256GB"], ["duo", "1TB"], ["18-pro-max", "256GB"], ["18-pro-max", "1TB"], ["18-pro", "256GB"]];

/**
 * Each country's tax page (TAX_SOURCES, same URLs) labelled in Turkish: the authority keeps its own name, what the
 * page holds is said in Turkish. Turkey's is the Gelir İdaresi Başkanlığı's KDV rates.
 */
const EU_TR = "Your Europe (Avrupa Birliği): AB üyesi ülkelerde uygulanan KDV oranları";
const TAX_LABELS: Partial<Record<Exclude<CountryCode, "us">, string>> = {
  tr: "Gelir İdaresi Başkanlığı: güncel KDV oranları",
  ca: "Canada Revenue Agency: eyaletlere göre GST/HST ve PST oranları",
  uk: "GOV.UK: KDV oranları",
  au: "Australian Taxation Office: mal ve hizmet vergisi (GST)",
  de: EU_TR, fr: EU_TR, it: EU_TR, es: EU_TR, nl: EU_TR, se: EU_TR, at: EU_TR, be: EU_TR,
  jp: "National Tax Agency (Japonya): tüketim vergisi",
  kr: "National Tax Service (Güney Kore)",
  hk: "Inland Revenue Department (Hong Kong): Hong Kong'da alınan vergiler",
  sg: "Inland Revenue Authority of Singapore: mal ve hizmet vergisi (GST)",
  ae: "Federal Tax Authority (BAE): katma değer vergisi",
  ch: "Swiss Federal Tax Administration (İsviçre): KDV oranları",
  tw: "Taxation Administration, Ministry of Finance (Tayvan)",
  mx: "Servicio de Administración Tributaria (Meksika): Ley del IVA, madde 1 (%16)",
};
const taxSource = (cc: Exclude<CountryCode, "us">): Source => ({ label: TAX_LABELS[cc] ?? TAX_SOURCES[cc].label, url: TAX_SOURCES[cc].url });

function priceSection(cc: CountryCode, placeName: string, region?: string, model: ModelKey = "duo"): KeywordSection {
  const c = COUNTRIES[cc];
  const m = modelByKey(model)!;
  const base = priceOf(cc, model) ?? 0;
  const src = taxSource(cc as Exclude<CountryCode, "us">);
  const rows: [string, number][] = PRICE_ROWS.flatMap(([k, st]) => { const p = priceOf(cc, k, st); return p == null ? [] : [[`${modelByKey(k)!.name} ${st}`, p] as [string, number]]; });
  if (cc === "ca") {
    const t = region ? CA_PROVINCE_TAX[region] : undefined;
    if (t) {
      return {
        id: "price-with-tax",
        h2: `${placeName} için vergiler dahil ${m.name} fiyatı`,
        lead: `${m.name} 256GB **vergiler hariç ${money(c, base)}**; ${region} eyaletinde ${t.hst ? `${pc(t.hst)} HST` : t.pst ? `${pc(t.gst)} GST ve ${pc(t.pst)} ${t.label.split(" + ")[1]}` : `${pc(t.gst)} GST (eyalet vergisi yok)`} eklenince ${daki(placeName)} bir mağazada yaklaşık **${money(c, withProvinceTax(base, region!)!.total)}** eder.`,
        blocks: [
          { t: "note", text: "**Vergi, teslim aldığınız yerde uygulanır:** oranı ev adresiniz değil, mağazanın bulunduğu eyalet belirler." },
          { t: "table", head: ["iPhone", "apple.com fiyatı", `${pc(t.total)} ${t.label} ile`], rows: rows.map(([label, p]) => [label, money(c, p), money(c, withProvinceTax(p, region!)!.total)]), caption: `${region}: Apple'ın Kanada fiyatı artı ${t.label} (${pc(t.total)})`, source: `[${src.label}](${src.url}); fiyatlar: apple.com/ca` },
        ],
      };
    }
    const provinces = Object.keys(CA_PROVINCE_TAX).filter((p) => storesOf("ca").some((s) => s.state === p));
    const cheapest = provinces.reduce((a, b) => (CA_PROVINCE_TAX[b].total < CA_PROVINCE_TAX[a].total ? b : a));
    const dearest = provinces.reduce((a, b) => (CA_PROVINCE_TAX[b].total > CA_PROVINCE_TAX[a].total ? b : a));
    return {
      id: "price-with-tax",
      h2: `${ulkede("ca")} vergiler dahil ${m.name} fiyatı, eyalete göre`,
      lead: `Apple'ın ${m.name} 256GB için **${money(c, base)}** fiyatına vergi dahil değildir; vergiyi teslim aldığınız mağazanın eyaleti ekler: toplam, ${cheapest} eyaletinde **${money(c, withProvinceTax(base, cheapest)!.total)}** (${pc(CA_PROVINCE_TAX[cheapest].total)}) ile ${dearest} eyaletinde **${money(c, withProvinceTax(base, dearest)!.total)}** (${pc(CA_PROVINCE_TAX[dearest].total)}) arasında değişir.`,
      blocks: [{
        t: "table",
        head: ["Eyalet", "Vergi", "Oran", `${m.short} 256GB, vergiler dahil`],
        rows: provinces.map((p) => [p, CA_PROVINCE_TAX[p].label, pc(CA_PROVINCE_TAX[p].total), money(c, withProvinceTax(base, p)!.total)]),
        caption: "Apple Store bulunan eyaletler: mağazadan teslim almada uygulanan vergiler",
        source: `[${src.label}](${src.url}); fiyatlar: apple.com/ca`,
      }],
    };
  }
  const r = includedRate(c);
  const tn = vergi(c);
  return {
    id: "price",
    // "iPhone Duo Türkiye fiyatı": the way Turkey searches a price, and the country takes no suffix.
    h2: `${m.name} ${ulke(cc)} fiyatı: ${money(c, base)}, ${taxNote(c)}`,
    lead: r == null
      ? `apple.com'da ${m.name} 256GB için yazan **${money(c, base)}**, ${da(placeName)} teslim alırken ödeyeceğiniz tutardır: Hong Kong'da **KDV yok**, satış vergisi de yok.`
      : `${ulkede(cc)} ${m.name} 256GB **${money(c, base)}**; fiyata **${pc(r)} ${tn} dahildir** (${tn} hariç ${money(c, beforeTax(c, base))}) ve ${da(placeName)} mağazadan teslim alırken üzerine hiçbir şey eklenmez.`,
    blocks: [{
      t: "table",
      head: r == null ? ["iPhone", "apple.com fiyatı"] : ["iPhone", "apple.com fiyatı", `${tn} hariç (${pc(r)})`],
      rows: rows.map(([label, p]) => (r == null ? [label, money(c, p)] : [label, money(c, p), money(c, beforeTax(c, p))])),
      caption: `Apple'ın ${ulke(cc)} fiyatları${r == null ? "" : `, ${tn} dahil`}`,
      source: `[${src.label}](${src.url}); fiyatlar: apple.com/${c.buyPath ?? c.shopPath}`,
    }],
  };
}

function taxFaq(cc: CountryCode, placeName: string, region?: string): FaqItem {
  const c = COUNTRIES[cc];
  const duo = priceOf(cc, "duo") ?? 0;
  if (cc === "ca") {
    const t = region ? withProvinceTax(duo, region) : null;
    return t
      ? { q: `${da(placeName)} iPhone Duo vergiler dahil ne kadar?`, a: `256GB için yaklaşık ${money(c, t.total)}: Apple'ın ${money(c, duo)} fiyatına ${region} eyaletindeki ${pc(t.rate)} ${CA_PROVINCE_TAX[region!].label} eklenir; vergi, teslim aldığınız yerde uygulanır.` }
      : { q: "Apple'ın Kanada fiyatına vergiler dahil mi?", a: `Hayır. iPhone Duo 256GB vergiler hariç ${money(c, duo)}; mağazanın bulunduğu eyalet GST, HST veya eyalet satış vergisini ekler: oran Alberta'da ${pc(5)}, Quebec'te ${pc(14.975)}.` };
  }
  const r = includedRate(c);
  return r == null
    ? { q: "Hong Kong'da iPhone için satış vergisi var mı?", a: `Hayır. Hong Kong'da KDV de satış vergisi de yoktur; bu yüzden iPhone Duo 256GB için teslim alırken ${money(c, duo)} ödersiniz: apple.com'daki fiyatın aynısı.` }
    : { q: `${ulkede(cc)} apple.com fiyatına ${vergi(c)} dahil mi?`, a: `Evet. iPhone Duo 256GB için ${money(c, duo)} fiyatına ${pc(r)} ${vergi(c)} dahildir; mağazadan teslim alırken üzerine hiçbir şey eklenmez.` };
}

/* ------------------------------------------------------------------ region / city pages */

function placeTitle(i: IntlPlaceInput): string {
  const k = i.stores.length;
  const w = nameOf(i);
  if (i.kind === "state" && i.regionSlug) {
    // "İstanbul ili": a region page names what it is, so it never reads like the city page ("Apple Store İstanbul").
    const r = regionOf(i.cc, w);
    return fitTitleW([
      `Apple Store ${r}: ${atStores(k)} canlı iPhone Duo stoku`,
      `Apple Store ${r}: canlı iPhone Duo stoku`,
      `Apple Store ${r}: iPhone Duo stoku`,
      `Apple Store ${w}: iPhone stoku`,
    ]);
  }
  return fitTitleW([
    `Apple Store ${w}: ${atStores(k)} canlı iPhone Duo stoku`,
    `Apple Store ${w}: canlı iPhone Duo stoku`,
    `Apple Store ${w}: bugünkü iPhone stoku`,
    `Apple Store ${w}: iPhone stoku`,
  ]);
}

/** The description's price clause: the 256GB Duo is the lowest price, so it is named instead of a "from". */
function priceBit(cc: CountryCode, region?: string): string {
  const c = COUNTRIES[cc];
  const duo = priceOf(cc, "duo");
  if (duo == null) return "";
  if (cc === "ca") { const t = region ? withProvinceTax(duo, region) : null; return t ? `; Duo 256GB ${region} vergileriyle yaklaşık ${money(c, t.total)}` : `; Duo 256GB vergiler hariç ${money(c, duo)}`; }
  const r = includedRate(c);
  return r == null ? `; Duo 256GB ${money(c, duo)}` : `; Duo 256GB ${money(c, duo)}, ${vergi(c)} dahil`;
}

function placeDescription(i: IntlPlaceInput): string {
  const k = i.stores.length;
  const w = nameOf(i);
  const duo = i.stockNow.duo, pm = i.stockNow["18-pro-max"];
  const head = `${da(w)} ${apples(k)}: ${duo === 0 ? "iPhone Duo şu anda yok" : `iPhone Duo ${n(duo)} mağazada`}, 18 Pro Max ${n(pm)} mağazada stokta.`;
  return fitTitleW([
    `${head} Mağaza bazında stok ve stok yenilemeleri${priceBit(i.cc, i.region)}.`,
    `${head} Mağaza bazında canlı stok ve stok yenileme saatleri.`,
  ], 155);
}

function placeIntro(i: IntlPlaceInput): string {
  const k = i.stores.length;
  const w = nameOf(i);
  const cities = i.kind === "state" && i.cities && i.cities > 1 ? ` ${sehir(i.cities)}de` : "";
  const duo = i.stockNow.duo;
  const head = duo === 0 ? "**hiçbirinde** teslim alınamıyor" : `**${n(duo)}** mağazada teslim alınabiliyor`;
  return `${da(w)}${cities} **${apples(k)}** var: iPhone Duo şu anda ${head}; 18 Pro Max **${n(i.stockNow["18-pro-max"])}**, 18 Pro **${n(i.stockNow["18-pro"])}** mağazada.`;
}

function duoLead(i: IntlPlaceInput): string {
  const k = i.stores.length;
  const have = duoStoresNow(i);
  const st = i.duo;
  if (have.length > 0) return `${storesHave(have.length, k, "şu anda iPhone Duo")}: ${list(L, have.map(apple), 4, (x) => `${n(x)} mağaza daha`)}.`;
  if (st.month > 0) return `${noneOf(k)} şu anda iPhone Duo yok; ancak ${sinceWhenIn(i.cc)} **${kez(st.month)}** yeniden stoka girdi.`;
  return `${noneOf(k)} şu anda iPhone Duo yok; ${sinceWhenIn(i.cc)} bir Duo stok yenilemesi de kaydedilmedi.`;
}

function duoPoints(i: IntlPlaceInput, w: string, alert: string): Block[] {
  const k = i.stores.length;
  const have = duoStoresNow(i);
  const st = i.duo;
  const last = st.lastRestock ? i.stores.find((s) => s.storeNumber === st.lastRestock!.storeNumber) : undefined;
  const items: string[] = [];
  if (have.length > 0 && st.month > 0) items.push(`**${cap(sinceWhenIn(i.cc))} kaydedilen:** buradaki mağazalarda Duo için ${yenileme(st.month)}`);
  if (st.lastRestock && last) items.push(`**Son stok yenilemesi:** ${whenIn(i.cc, st.lastRestock.at)}, ${apple(last)}`);
  if (st.medianMs != null) items.push(`**Tipik listelenme süresi:** yeniden stoka giren bir iPhone Duo, medyan (ortanca) değerle ${aprox(fmtDuration(st.medianMs, L))} süreyle listede kaldı`);
  items.push(`**En hızlı yol:** ulaşabileceğiniz ${k <= 3 ? (k === 1 ? "mağaza" : k === 2 ? "iki mağaza" : "üç mağaza") : `en yakın ${n(Math.min(k, 5))} mağaza`} için [${da(w)} iPhone Duo bildirimi kurun](${alert})`);
  items.push("**Bir bildirim** = bir mağaza × tam bir yapılandırma; anlık bildirim, mağaza ürünü listeledikten saniyeler sonra gelir");
  const blocks: Block[] = [];
  if (have.length === 0 && st.month === 0) blocks.push({ t: "note", text: "**Bu bir dakika içinde değişebilir:** bir tane almanın en hızlı yolu apple.com'u yenileyip durmak değil, bildirim kurmaktır." });
  blocks.push({ t: "ul", items });
  return blocks;
}

function placeSections(i: IntlPlaceInput): KeywordSection[] {
  const k = i.stores.length;
  const w = nameOf(i);
  const alert = alertHref({ model: "duo", state: i.regionSlug, city: i.kind === "city" ? i.citySlug : undefined, country: i.cc });
  const scarce = scarcest(i, "18-pro-max");
  const pmConfigs = catalogFor("18-pro-max", i.cc).length;
  const pm = i.stockNow["18-pro-max"];
  return [
    { id: "iphone-duo", h2: `${da(w)} iPhone Duo: şu anda hangi mağazalarda var?`, lead: duoLead(i), blocks: duoPoints(i, w, alert) },
    {
      id: "iphone-18-pro-max",
      h2: `${da(w)} iPhone 18 Pro Max: mağaza bazında stok`,
      lead: `${storesHave(pm, k, "iPhone 18 Pro Max")}; buradaki ${n(k * pmConfigs)} mağaza × yapılandırma çiftinde stok oranı **${pc(pairsPct(i, "18-pro-max"))}**.`,
      blocks: [{ t: "ul", items: [
        ...(scarce.length ? [`**Şu anda en az bulunan:** ${list(L, scarce.map((x) => `${tc(x.label)} (${atKOf(x.stores, k)})`))}`] : []),
        `**iPhone 18 Pro:** ${atKOf(i.stockNow["18-pro"], k)}; çiftlerde stok oranı ${pc(pairsPct(i, "18-pro"))}`,
        `**${cap(sinceWhenIn(i.cc))} kaydedilen:** ${i.max.month ? `18 Pro Max için ${yenileme(i.max.month)}` : "henüz 18 Pro Max stok yenilemesi yok"}`,
        ...(i.max.medianMs != null ? [`**Tipik listelenme süresi:** yeniden stoka giren bir Pro Max, medyan değerle ${aprox(fmtDuration(i.max.medianMs, L))} süreyle listede kaldı`] : []),
      ] }],
    },
    priceSection(i.cc, w, i.cc === "ca" ? i.region : undefined),
  ];
}

/* ------------------------------------------------------------------ country: store index and home */

function storesIndexTitle(cc: CountryCode): string {
  const k = storesOf(cc).length;
  const p = ulke(cc);
  return fitTitleW([
    `Apple Store ${p}: ${atStores(k)} canlı iPhone Duo stoku`,
    `Apple Store ${p}: ${magaza(k)}, canlı iPhone Duo stoku`,
    `Apple Store ${p}: canlı iPhone Duo stoku`,
    `Apple Store ${p}: iPhone stoku`,
  ], 70);
}

function homeTitle(cc: CountryCode): string {
  const k = storesOf(cc).length;
  const p = ulke(cc);
  return fitTitleW([
    `iPhone stok sorgulama ${p}: ${apples(k)}, 15 saniyede bir`,
    `iPhone stok sorgulama ${p}: ${magaza(k)}, 15 saniyede bir`,
    `iPhone stok sorgulama ${p}, 15 saniyede bir`,
  ]);
}

function homeH1(cc: CountryCode): string {
  const k = storesOf(cc).length;
  return k === 1 ? `iPhone stok sorgulama: ${ulkedeki(cc)} Apple Store` : `iPhone stok sorgulama: ${ulkedeki(cc)} ${apples(k)}`;
}

/** "Türkiye'deki 3 Apple Store" / "Avusturya'daki tek Apple Store" (no case: the sentence around it adds its own). */
function allStoresPhrase(cc: CountryCode): string {
  const k = storesOf(cc).length;
  return k === 1 ? `${ulkedeki(cc)} tek Apple Store` : `${ulkedeki(cc)} ${apples(k)}`;
}
/** The same in the locative: "Türkiye'deki 3 Apple Store'da". */
const allStoresAt = (cc: CountryCode): string => da(allStoresPhrase(cc));

/** "7 eyaletteki 10 şehirde" / "tamamı İstanbul'da". */
function spreadPhrase(cc: CountryCode): string {
  const c = COUNTRIES[cc];
  const regions = statesWithStores(cc);
  const cities = citiesWithStores(cc);
  const k = storesOf(cc).length;
  if (k === 1) return da(cityLabel(cc, cities[0].name, L));
  if (cities.length === 1) return `tamamı ${da(cityLabel(cc, cities[0].name, L))}`;
  if (!c.regionNoun || regions.length === 1) return `${sehir(cities.length)}de`;
  const nn = noun(c);
  return `${n(regions.length)} ${nn}${suffix(nn, "loc")}ki ${sehir(cities.length)}de`;
}

function modelPageTitles(cc: CountryCode, model: ModelKey): { title: string; h2: string[] } {
  const m = modelByKey(model)!;
  const k = storesOf(cc).length;
  const all = da(k === 1 ? "Apple Store" : apples(k));
  return {
    title: fitTitleW([`${m.name} stok durumu: ${ulkedeki(cc)} ${all} canlı`, `${ulkede(cc)} ${m.name} stok durumu, canlı`, `${ulkede(cc)} ${m.name} stok durumu`], 70),
    h2: [`${m.name} yakınımda: ${ulkede(cc)} şu anda stokta olan mağazalar`, priceSection(cc, ulke(cc), undefined, model).h2],
  };
}

/** "3 Apple Store'un 2'sinde teslim alınabiliyor" / "… hiçbirinde teslim alınamıyor"; one store: "tek Apple Store'da …". */
function pickupAt(inStock: number, k: number): string {
  if (k === 1) return `tek Apple Store'da teslim ${inStock === 0 ? "alınamıyor" : "alınabiliyor"}`;
  return `${nin(apples(k))} ${atNOf(inStock)} teslim ${inStock === 0 ? "alınamıyor" : "alınabiliyor"}`;
}

function modelIntro(cc: CountryCode, model: ModelKey, inStock: number): string {
  const c = COUNTRIES[cc];
  const m = modelByKey(model)!;
  const k = storesOf(cc).length;
  const r = priceRange(cc, model);
  const from = cc === "ca" ? `vergiler hariç **${money(c, r.low)}**` : `**${money(c, r.low)}**, ${taxNote(c)}`;
  const head = inStock === 0
    ? (k === 1 ? `${m.name} şu anda ${ulkedeki(cc)} Apple Store'da **mağazadan teslim alınamıyor**` : `${m.name} şu anda ${ulkedeki(cc)} ${nin(apples(k))} **hiçbirinde** mağazadan teslim alınamıyor`)
    : (k === 1 ? `${m.name} şu anda ${ulkedeki(cc)} Apple Store'da **mağazadan teslim alınabiliyor**` : `${m.name} şu anda ${ulkedeki(cc)} **${nin(apples(k))} ${atNOf(inStock)}** mağazadan teslim alınabiliyor`);
  return `${head} (**15 saniyede bir** kontrol edilir); başlangıç fiyatı ${from}.`;
}

function modelDescription(cc: CountryCode, model: ModelKey, inStock: number): string {
  const c = COUNTRIES[cc];
  const m = modelByKey(model)!;
  const k = storesOf(cc).length;
  const r = priceRange(cc, model);
  const now = pickupAt(inStock, k);
  return fitTitleW([
    `${ulkede(cc)} ${m.name} stokta mı? ${cap(now)}. Mağaza ve yapılandırma bazında canlı stok; başlangıç fiyatı ${money(c, r.low)}${cc === "ca" ? " (vergiler hariç)" : ""}.`,
    `${ulkede(cc)} ${m.name}: ${now}. Mağaza ve yapılandırma bazında canlı stok, stok yenilemeleri ve bildirimler.`,
    `${ulkede(cc)} ${m.name}: ${now}. Mağaza ve yapılandırma bazında canlı stok ve bildirimler.`,
  ], 155);
}

function modelRows(cc: CountryCode, storesNow: Record<ModelKey, number>, restocks: Record<ModelKey, number>): string[][] {
  const prefix = cc === "us" ? "" : `/${cc}`;
  return MODELS.map((m) => [`[${m.name}](${prefix}/stock/${m.slug})`, n(catalogFor(m.key, cc).length), n(storesNow[m.key] ?? 0), n(restocks[m.key] ?? 0)]);
}

function homeDescription(cc: CountryCode): string {
  const c = COUNTRIES[cc];
  const k = storesOf(cc).length;
  const cur = c.currency === "TRY" ? "TL" : c.currency === "EUR" ? "euro" : c.currency;
  return fitTitleW([
    `iPhone Duo, 18 Pro ve 18 Pro Max: ${allStoresAt(cc)} mağazadan teslim stoku, 15 saniyede bir. ${k === 1 ? `${cap(cur)} fiyatlar` : `Stok yenilemeleri, ${cur} fiyatlar`}; anlık bildirim.`,
    `iPhone Duo, 18 Pro ve 18 Pro Max stoku: ${allStoresAt(cc)}, 15 saniyede bir. Stok yenilemeleri, ${cur} fiyatlar ve bildirimler.`,
  ], 155);
}

function homeIntro(cc: CountryCode): string {
  const k = storesOf(cc).length;
  // The counts are live tokens, so they stay bare numbers: "3 Apple Store içinde 2 mağazada".
  return `Mağazadan teslim için iPhone Duo şu anda ${ulkedeki(cc)} ${apples(k)} içinde **{{duo.storesNow}}** mağazada stokta; iPhone 18 Pro **{{pro.storesNow}}**, iPhone 18 Pro Max **{{pm.storesNow}}** mağazada.`;
}

function homeSections(i: HomeCopyInput): KeywordSection[] {
  const cc = i.cc;
  const c = COUNTRIES[cc];
  const k = storesOf(cc).length;
  const stores = storesOf(cc);
  return [
    {
      id: "iphone-stock",
      h2: `${ulkede(cc)} iPhone stoku: mağaza bazında Duo, 18 Pro ve Pro Max`,
      lead: `PickupChecker, ${allStoresAt(cc)} her yapılandırma için apple.com'daki mağazadan teslim alma stok durumunu 15 saniyede bir okur: mağaza${k > 1 ? `, ${c.regionNoun ? noun(c) : "şehir"}` : ""} ve yapılandırma bazında.`,
      blocks: [
        { t: "table", head: ["Model", "Yapılandırma", "Şu anda stoklu mağaza", "Kaydedilen stok yenilemesi"], rows: modelRows(cc, i.storesNow, i.restocks), caption: `${ulkede(cc)} kontrolün kapsamı, {{asOf}} itibarıyla` },
        { t: "ul", items: [
          `**Kapsam:** ${spreadPhrase(cc)} · fiyatlar ve parça numaraları: apple.com/${c.buyPath ?? c.shopPath}`,
          "**Her mağaza 15 saniyede bir**; bildirim kurduğunuz mağazalar 5 saniyede bir",
          "**Saymak için iki kontrol:** apple.com'dan gelen tek bir hatalı yanıt asla sahte bir stok yenilemesine veya sahte bir tükenmeye dönüşmez",
          `**Doğrulanan her değişiklik** [stok yenileme kaydına](${i.restocksPath}) işlenir; bu kayıt ${i.index?.indexable ? `[mağaza sayfalarındaki](${i.index.path})` : "mağaza sayfasındaki"} stok yenileme grafiklerini besler`,
        ] },
        { t: "img", id: "phone-notification" },
      ],
    },
    priceSection(cc, ulke(cc)),
    {
      id: "alerts",
      h2: `${ulkedeki(cc)} Apple Store${k === 1 ? "" : "'lar"} için stok bildirimleri`,
      lead: `Stoka bakmak ücretsiz; ücretli olan, bakmak zorunda kalmamaktır. ${k === 1 ? "Apple Store'u" : "Ulaşabileceğiniz Apple Store'ları"} ve tam olarak istediğiniz iPhone'u seçin; ${k === 1 ? "mağaza" : "bu mağazalardan herhangi biri"} ürünü mağazadan teslim alınabilir olarak listeledikten saniyeler sonra telefonunuza anlık bildirim gelir.`,
      blocks: [
        { t: "ol", items: [
          "**Bana haber ver** düğmesine dokunun; iPhone'u, depolama alanını ve rengi seçin.",
          k === 1 ? `Mağazayı işaretleyin: ${apple(stores[0])}, ${cityLabel(cc, stores[0].city, L)}.` : "Ulaşabileceğiniz mağazaları işaretleyin; en yakınlar, karayoluyla kilometre ve arabayla süre bilgisiyle en üstte listelenir.",
          "iPhone'da PickupChecker'ı Ana Ekrana ekleyin ve bildirimlere izin verin ([nasıl kurulur](/install)).",
          "Bildirim geldiğinde apple.com'u bildirimin içinden açın ve o mağaza için «Mağaza İçinde Teslim Alma» seçeneğiyle ödemeyi tamamlayın.",
        ] },
        { t: "table", head: ["Plan", "Fiyat (USD)", "Bildirim"], rows: [["Plus", "aylık $5", "10"], ["Pro", "aylık $10", "20"], ["Max", "aylık $20", "50"]], caption: "Bir bildirim = bir mağaza × tam bir yapılandırma · stoka bakmak ücretsiz ([fiyatlar](/pricing))" },
        { t: "note", text: "**Bizim görüşümüz:** Duo için ulaşabileceğiniz her mağazaya bildirim kurmaya değer; 18 Pro ve Pro Max için önce canlı verilere bakın." },
        { t: "img", id: "apple-store-pickup-counter" },
      ],
    },
  ];
}

function homeFaq(cc: CountryCode, rt: RestockTimesBrief): Faq[] {
  const k = storesOf(cc).length;
  const p = cc === "us" ? "" : `/${cc}`;
  const since = monthDay(L, COUNTRIES[cc].trackingSince);
  const when = rt.n === 0
    ? `Takibin başladığı ${since} tarihinden bu yana henüz doğrulanmış bir stok yenilemesi yok. [Apple, ${ulkede(cc)} iPhone Duo stoklarını ne zaman yeniliyor?](${rt.path}) sayfası, geldikçe her birini yerel saate ve güne göre sayar.`
    : rt.peakHour != null
      ? `Çoğu **yerel saatle ${h(rt.peakHour)} civarında** geliyor: ${since} tarihinden bu yana ${ofStores(rt.storesTotal)} ${atNOf(rt.stores)} doğrulanmış ${yenileme(rt.n)}. [Saat saat, gün gün](${rt.path}).`
      : `${since} tarihinden bu yana ${ofStores(rt.storesTotal)} ${atNOf(rt.stores)} doğrulanmış ${yenileme(rt.n)} var; olağan bir saat söylemek için henüz çok az güne yayılıyor. [Saat saat, gün gün](${rt.path}).`;
  return [
    { q: `${ulkede(cc)} şu anda hangi Apple Store'larda iPhone Duo var?`, a: `Son kontrolde ({{asOf}}) ${n(k)} mağaza içinde {{duo.storesNow}} mağazada. [${ulkede(cc)} iPhone Duo stoku](${p}/stock/iphone-duo) sayfası her mağazayı ve yapılandırmayı gösterir; 15 saniyede bir güncellenir.` },
    { q: `Apple, ${ulkede(cc)} iPhone Duo stoklarını ne zaman yeniliyor?`, a: when },
    { q: "Bildirimler ne kadar hızlı?", a: `Bildirim kurduğunuz mağazalar 5 saniyede bir, ${ulkedeki(cc)} tüm Apple Store'lar 15 saniyede bir kontrol edilir. İlk «mevcut» yanıtı, Apple kaynaklı bir hata asla bildirime dönüşmesin diye bir saniye içinde yeniden kontrol edilir; anlık bildirim bundan yaklaşık 3 saniye sonra telefonunuza ulaşır.` },
    { q: "Ücreti ne kadar?", a: "Canlı stok, harita ve stok yenileme kaydı ücretsizdir. Bildirimler: Plus aylık $5 karşılığında 10, Pro $10 karşılığında 20, Max $20 karşılığında 50 bildirim; ücretler ABD doları olarak tahsil edilir. İstediğiniz zaman iptal edebilirsiniz ([fiyatlar](/pricing))." },
    taxFaq(cc, ulke(cc)),
    { q: "Telefonu benim için ayırtabilir misiniz?", a: `Hayır. Bir mağaza ürünü listelediği anda size haber veririz; siz apple.com'da «Mağaza İçinde Teslim Alma» seçeneğiyle satın alırsınız, Apple da ürünü sizin için ayırır ([Apple'ın teslim alma yardım sayfası](${pickupHelp(cc).url})).` },
  ];
}

const homeLabels: Dict["place"]["home"] = {
  appName: (cc: CountryCode) => `PickupChecker: ${ulke(cc)} iPhone stok sorgulama`,
  offer: "Canlı stok, harita ve stok yenileme kaydı ücretsiz; bildirimler aylık $5'ten başlar",
  itemList: (cc: CountryCode) => `${ulkedeki(cc)} Apple Store'lar`,
  restockTimesChip: "Stok ne zaman yenileniyor",
  storesByRegion: (cc: CountryCode) => `${cap(noun(COUNTRIES[cc]))} bazında mağazalar`,
  browse: (cc: CountryCode) => `${ulkede(cc)} stoklara göz atın`,
  selloutH2: (cc: CountryCode) => `${ulkede(cc)} iPhone stok yenilemeleri ne kadar sürede tükeniyor?`,
  /** Locative, like every label handed to the restock modules: "Türkiye'deki Apple Store'larda". */
  selloutLabel: (cc: CountryCode) => `${ulkedeki(cc)} Apple Store'larda`,
  last24Label: (cc: CountryCode) => ulkede(cc),
  newsroom: "Apple Newsroom: iPhone Duo dünya genelindeki Apple Store'lara geliyor (23 Ekim 2026)",
};

/** "Apple Zorlu Center: bugünkü iPhone stoku…"; a store named after its city reads "Apple Store İstanbul". */
function storeTitle(s: Store, region?: string): string {
  const city = cityLabel(s.country ?? "us", s.city, L);
  const own = apple(s);
  const name = own === `Apple ${city}` ? `Apple Store ${city}` : own;
  const lower = (x: string): string => x.toLocaleLowerCase("tr-TR");
  const shown = region && !lower(name).includes(lower(region)) ? region : null;
  return fitTitleW(content.titles.store(name, shown));
}

/** Apple's own pages (the same URLs: apple.com/tr serves Turkey's in Turkish) and the tax page, labelled in Turkish. */
function sources(code: Exclude<CountryCode, "us">) {
  const help = pickupHelp(code);
  const listSrc = storeListSource(code);
  return {
    pickupHelp: { label: `Apple: Gönderim ve Teslim Alma yardımı (${ulke(code)}): teslim alırken yanınızda olması gerekenler`, url: help.url },
    storeList: { label: `Apple: mağaza listesi (${ulke(code)})`, url: listSrc.url },
    tax: taxSource(code),
  };
}

export const place: Dict["place"] = {
  sinceWhen,
  /** Turkish readers know which city is meant: no country suffix. */
  placeLabel: (_cc: CountryCode, name: string) => name,
  whenIn,
  taxSentence,
  priceSection,
  taxFaq,
  placeTitle,
  placeDescription,
  placeIntro,
  placeSections,
  storesIndexTitle,
  homeTitle,
  homeH1,
  allStoresPhrase,
  spreadPhrase,
  modelPageTitles,
  modelIntro,
  modelDescription,
  modelRows,
  homeDescription,
  homeIntro,
  homeSections,
  homeFaq,
  home: homeLabels,
  storeTitle,
  sources,
};
