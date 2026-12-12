/**
 * Turkish (Türkiye): views — the product × place pages, the restock log, the live map, the iPhone Duo restock-times
 * page and the store index of /tr-tr/… Same arguments and shapes as English (dict/en/views.tsx). `Store` / `Place`
 * / `Product` objects are English data and are named here in Turkish (places.ts); hours read "09:00". Names and
 * numbers take their case suffix through helpers ("İstanbul'da", "Türkiye'deki", "19 günün 17'sinde"), never by hand.
 */
import type { ReactNode } from "react";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import type { Point } from "@/components/ui/Viz";
import type { Faq } from "@/lib/content/types";
import { catalogFor, stateCodeOf, storePath, type Store } from "@/lib/apple/catalog";
import { COUNTRIES, type Country, type CountryCode } from "@/lib/apple/countries";
import { faq as placeFaq, fmtDuration, peakOf, type FaqContext, type FaqItem } from "@/lib/seo/enrich";
import type { Place, Product } from "@/lib/seo/products";
import type { PlaceStats, RestockStats } from "@/lib/stock/queries";
import type { StoreLine } from "@/lib/seo/productData";
import { hourShare, type DayRow, type SelloutFacts } from "@/lib/content/restockTimes";
import { PATTERN_MIN, PATTERN_MIN_DAYS, WEEKDAY_MIN_SPAN, localStamp } from "@/lib/content/siteFacts";
import { SPEED } from "@/lib/plans";
import { distance, fitTitleW, list, monthDay, num, price, weekdays } from "@/lib/i18n/format";
import { appleStoreLabel, cityLabel, configLabel, regionLabel, storeLabel } from "@/lib/i18n/places";
import type { Dict } from "../en";
import type { RestockTimesMeta, RestockTimesPlace, RestockTimesView } from "../en/views";
import { L, n, pc, ulke, ulkede, ulkedeki, ulkeGenelinde, noun, NOUNS, cap, taxNote, h, range, between, tc, fixHour, fixDay, gunleri, apples, magaza, yenileme, kez, aprox, da, dan, daki, nin, suffix } from "./words";

/* ---------------------------------------------------------------- Turkish names of English data */

const apple = (s: Store): string => appleStoreLabel(s, L);
const cityOf = (s: Store): string => cityLabel(s.country ?? "us", s.city, L);
const ccOf = (p: { country?: CountryCode }): CountryCode => p.country ?? "us";
/** "iPhone Duo 256GB Gece Rengi". */
const pName = (p: Product): string => tc(p.name);
const pShort = (p: Product): string => tc(p.short);
/** A place's name in Turkish ("Türkiye", "ABD", "İstanbul", "Apple Akasya"). */
function placeTr(place: Place): string {
  const cc = ccOf(place);
  if (place.level === "country") return ulke(cc);
  if (place.level === "state") return regionLabel(cc, place.state!, L);
  if (place.level === "city") return cityLabel(cc, place.city!, L);
  return apple(place.store!);
}
/** "Türkiye'de" / "İstanbul'da" / "Apple Akasya'da". */
const yerde = (place: Place): string => da(placeTr(place));
/** "Türkiye'deki" / "İstanbul'daki" ("İstanbul'daki Apple Store'lar"). */
const yerdeki = (place: Place): string => daki(placeTr(place));
/** "3 yapılandırma": the noun stays singular after a number. */
const configs = (x: number) => `${n(x)} yapılandırma`;
/** "14 doğrulanmış stok yenilemesi". */
const confirmed = (x: number) => `${n(x)} doğrulanmış stok yenilemesi`;
const appleName = (name: string) => (/^apple\b/i.test(name) ? name : `Apple ${name}`);

/* ---------------------------------------------------------------- Turkish suffixes on our own nouns and on numbers */

/** Our region and unit nouns (il, eyalet, bölge, şehir, mağaza, kanton…) by vowel harmony. */
const backVowel = (w: string) => /[aıou][^aeıioöuü]*$/.test(w);
/** "iller", "mağazalar". */
const ler = (w: string) => `${w}${backVowel(w) ? "lar" : "ler"}`;
/** "illere göre", "mağazalara göre": by + the unit. */
const gore = (w: string) => `${ler(w)}${backVowel(w) ? "a" : "e"} göre`;
/**
 * The possessive a count takes as part of a whole, by how the number is read: "17'si", "3'ü", "40'ı", "2.000'i"
 * (words.ts gives the accusative, whose buffer y becomes s here; round thousands read "bin", millions "milyon").
 */
const possOf = (x: number): string => (x !== 0 && x % 1000 === 0 ? (x % 1000000 === 0 ? "u" : "i") : suffix(String(x), "acc").replace(/^y/, "s"));
/** "17'si": so many of a whole ("128 stok yenilemesinin 40'ı"). */
const si = (x: number): string => `${n(x)}'${possOf(x)}`;
/** "17'sinde": on / at so many of a whole ("19 günün 17'sinde", "3 mağazanın 2'sinde"). */
const sinde = (x: number): string => { const p = possOf(x); return `${n(x)}'${p}n${/[ıu]$/.test(p) ? "da" : "de"}`; };
/** "3 mağazanın 2'sinde var" / "3 mağazanın hiçbirinde yok" / one store: "mağazada var": how many of the stores have it. */
const haveIt = (k: number, total: number): string => (total === 1 ? (k > 0 ? "mağazada var" : "mağazada yok") : k === 0 ? `${n(total)} mağazanın hiçbirinde yok` : `${n(total)} mağazanın ${sinde(k)} var`);

/* ---------------------------------------------------------------- product × place copy */

function productTitle(product: Product, place: Place, inStock: number): string {
  const cc = ccOf(place);
  if (place.level === "country") {
    return fitTitleW([
      ...(inStock > 0 ? [`${pName(product)}: ${ulkede(cc)} ${n(inStock)} Apple Store'da stokta`] : []),
      `${pName(product)} stoku: ${ulkede(cc)} mağazadan teslim alma, canlı`,
      `${pShort(product)} teslim alma stoku: ${ulke(cc)}`,
      `${pShort(product)} stoku`,
    ]);
  }
  if (place.level === "store") {
    const s = place.store!;
    const now = inStock > 0 ? "şu an stokta" : "teslim alma stoku";
    return fitTitleW([`${pName(product)}: ${da(apple(s))} ${now}`, `${pShort(product)} stoku: ${apple(s)}, ${cityOf(s)}`, `${pShort(product)} stoku: ${apple(s)}`, `${pShort(product)} stoku: ${storeLabel(s, L)}`, `${pShort(product)} · ${storeLabel(s, L)}`]);
  }
  const w = placeTr(place);
  return fitTitleW([
    // "3 mağazanın 2'sinde stokta": only with stock, a zero reads badly there.
    ...(inStock > 0 ? [`${pName(product)}: ${da(w)} ${n(place.stores.length)} mağazanın ${sinde(inStock)} stokta`] : []),
    `${pName(product)}: ${da(w)} mağazadan teslim alma stoku`,
    `${pShort(product)} stoku: ${w}`,
    `${pShort(product)} · ${w}`,
  ]);
}

function productDescription(product: Product, place: Place, inStock: number, stats: PlaceStats): string {
  const week = `bu hafta ${yenileme(stats.week)}`;
  if (place.level === "store") {
    const s = place.store!;
    const locality = ccOf(place) === "us" ? `${s.city} ${stateCodeOf(s)}` : cityOf(s);
    const now = inStock > 0 ? "şu an stokta" : "şu an stokta yok";
    return fitTitleW([
      `${pName(product)} mağazadan teslim alma stoku, ${apple(s)} (${locality}): ${now}, ${week}. Canlı durum, stok yenileme saatleri ve bildirimler.`,
      `${pName(product)}, ${apple(s)}: ${now}, ${week}. Canlı durum ve bildirimler.`,
    ], 155);
  }
  const k = place.stores.length;
  // "İstanbul'daki 3 Apple Store'un 2'sinde şu an stokta" / "… hiçbirinde şu an stokta yok".
  const have = `${yerdeki(place)} ${n(k)} Apple Store'un ${inStock === 0 ? "hiçbirinde şu an stokta yok" : `${sinde(inStock)} şu an stokta`}`;
  return fitTitleW([
    `${pName(product)} mağazadan teslim alma stoku: ${have}, ${week}. Mağaza bazında canlı durum, stok yenileme saatleri ve bildirimler.`,
    `${pName(product)}: ${have}, ${week}. Mağaza bazında canlı durum ve bildirimler.`,
    `${pName(product)}: ${have}, ${week}. Canlı durum ve bildirimler.`,
  ], 155);
}

function productFaq(product: Product, place: Place, lines: StoreLine[], stats: PlaceStats, clock: RestockStats, nearest: { name: string; city: string; distance: number } | null): FaqItem[] {
  const out: FaqItem[] = [];
  const at = yerde(place);
  const cc = ccOf(place);
  const inStock = lines.filter((l) => l.available.length > 0);
  // "İstanbul'daki Apple Akasya (12 km uzakta)".
  const near = nearest ? `${daki(nearest.city)} ${appleName(nearest.name)} (${distance(L, cc, nearest.distance)} uzakta)` : "";
  if (place.level === "store") {
    const l = lines[0];
    out.push({
      q: `${at} ${pName(product)} stokta mı?`,
      // Each version as the page names it: "256GB Siyah", "Tabletop Gümüş"; a Mac Studio by its chip alone ("M5 Max").
      a: l && l.available.length > 0
        ? `Evet, son kontrolde stoktaydı${product.parts.length > 1 ? `: ${list(L, l.available.map((i) => configLabel(i, L)), 4, (x) => `${n(x)} yapılandırma daha`)}` : ""}.`
        : `Son kontrolde stokta yoktu${nearest ? `; stokta olan en yakın mağaza: ${near}` : ""}.`,
    });
  } else {
    out.push({
      q: `${yerdeki(place)} hangi Apple Store'larda ${pName(product)} var?`,
      a: inStock.length === 0
        ? `Son kontrolde hiçbirinde yoktu${nearest ? `; stokta olan en yakın mağaza: ${near}` : ""}.`
        : `Son kontrolde ${n(inStock.length)} mağazada vardı: ${list(L, inStock.map((x) => apple(x.store)), 4, (x) => `${n(x)} mağaza daha`)}.`,
    });
  }
  const peak = peakOf(clock, L);
  out.push({
    q: `${at} ${pName(product)} ne sıklıkla stoklara giriyor?`,
    a: stats.month === 0
      ? `Son ${n(stats.days)} günde ${at} hiç stok yenilemesi kaydedilmedi.`
      : `Son ${n(stats.days)} günde ${yenileme(stats.month)}, bu hafta ${n(stats.week)}${peak ? `; çoğu yerel saatle ${peak.hour} civarında` : ""}.`,
  });
  if (stats.medianMs != null) out.push({ q: `${at} stok ne kadar dayanıyor?`, a: `Yeniden tükenmeden önce ${aprox(fmtDuration(stats.medianMs, L))} süreyle stokta kalıyor (medyan, yani ortanca değer).` });
  return out;
}

/** "₺229.999–₺289.999": the price range of the page's configurations. */
function priceLabel(product: Product): string {
  const cc = ccOf(product);
  const prices = catalogFor(product.model, cc).filter((c) => product.parts.includes(c.partNumber)).map((c) => c.price);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const f = (x: number) => price(L, COUNTRIES[cc], x);
  return lo === hi ? f(lo) : `${f(lo)}–${f(hi)}`;
}

/* ---------------------------------------------------------------- restock-times helpers */

const rtN = (x: number) => num(L, x);
const rtPct = (x: number) => (x > 0 && x < 0.005 ? "<%1" : pc(Math.round(x * 100)));
/** "%43'ü", "%2'si", "%1'den azı": a share as the subject of its sentence ("yenilemelerin %43'ü"). */
const payi = (x: number): string => (x > 0 && x < 0.005 ? "%1'den azı" : `${pc(Math.round(x * 100))}'${possOf(Math.round(x * 100))}`);
const dtf = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", o);
/** "29 Eki Per" / "29 Eki". */
const dateLabel = (ymd: string, weekday = true) => dtf({ timeZone: "UTC", month: "short", day: "numeric", ...(weekday ? { weekday: "short" as const } : {}) }).format(new Date(`${ymd}T12:00:00Z`));
/** "2 Kasım 2026". */
const longDate = (ymd: string) => dtf({ timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));
/** "27 Eki 09:30 GMT+3". */
const zoneStamp = (iso: string, c: Country) => dtf({ timeZone: c.timeZone, month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(new Date(iso));
/** "21 Kasım'dan beri": since a day; the month is written out so the suffix follows how it is read. */
const beri = (ymd: string) => `${dan(monthDay(L, ymd))} beri`;
/** "2 Kasım 2026'dan beri". */
const beriLong = (ymd: string) => `${dan(longDate(ymd))} beri`;
/** "21 Kasım'dan bugüne": from a day to today (table captions). */
const bugune = (ymd: string) => `${dan(monthDay(L, ymd))} bugüne`;
const wd = (d: number) => weekdays(L)[d];
const rn = (x: { us: boolean; c: Country }) => noun(x.c, x.us);
/** "Türkiye'de" on a country page; "İstanbul'da" on a place page. */
const rtDa = (x: { c: Country; place?: RestockTimesPlace }) => (x.place ? da(x.place.name) : ulkede(x.c.cc));
/** "Türkiye'deki" / "İstanbul'daki" ("İstanbul'daki Apple Store'lar"). */
const rtDaki = (x: { c: Country; place?: RestockTimesPlace }) => (x.place ? daki(x.place.name) : ulkedeki(x.c.cc));
/** What the "where" section breaks a page down by: the country's regions, a region's cities, a city's stores. */
const rnu = (x: { us: boolean; c: Country; place?: RestockTimesPlace }) => (x.place ? (x.place.kind === "region" ? NOUNS.city : "mağaza") : rn(x));


/* ---------------------------------------------------------------- views */

export const views: Dict["views"] = {
  common: {
    inCountry: (c: Country) => ulkede(c.cc),
    liveMap: "Canlı harita",
    restockLog: "Stok yenileme kaydı",
    alertMe: "Bana haber ver",
    lastDays: (days: number) => <>Son {n(days)} gün</>,
    since: "2 Kasım 2026",
    // A bare noun phrase ("Türkiye'deki 3 Apple Store"): the sources line builds its sentence around it.
    sourcesWhere: (k: number, c: Country) => (k === 1 ? `${ulkedeki(c.cc)} Apple Store` : `${ulkedeki(c.cc)} ${apples(k)}`),
    checker: (c: Country) => `${ulkede(c.cc)} iPhone stok sorgulama`,
    appleStoresIn: (c: Country) => `${ulkedeki(c.cc)} Apple Store'lar`,
    storesWithIt: "stoku olan mağaza",
    more: "Daha fazla",
  },

  product: {
    title: productTitle,
    description: productDescription,
    faq: productFaq,
    priceLabel,
    // "İstanbul'da" / "Apple Akasya'da": the locative, which the entries below put before the product name.
    inPlace: (name: string) => da(name),
    h1Country: (model: string, c: Country) => `${tc(model)} ${ulkede(c.cc)} mağazadan teslim alma stoku`,
    h1Place: (model: string, where: string) => `${where} ${tc(model)}`,
    inStockNow: "Şu an stokta",
    yes: "Evet",
    no: "Hayır",
    pickup: "teslim alma",
    configurations: "yapılandırma",
    ofStores: (k: number) => `${magaza(k)} içinden`,
    restocks24h: "Stok yenilemesi (24 sa)",
    restocksHint: (week: number, month: number, days: number) => `7 günde ${n(week)} · ${n(days)} günde ${n(month)}`,
    sellOuts: (days: number) => `Tükenme (${n(days)} gün)`,
    // "~5 dk dayanıyor"; under a minute: "bir dakikadan kısa sürede tükeniyor".
    stays: (ms: number) => { const d = fmtDuration(ms, L); return /kısa|az$/.test(d) ? `${d} sürede tükeniyor` : `~${d} dayanıyor`; },
    noPairs: "henüz ölçüm yok",
    lastRestock: "Son stok yenilemesi",
    noneYet: "henüz yok",
    thisConfig: "bu yapılandırma",
    inDays: (days: number) => `${n(days)} günde`,
    notInStockNow: "Şu an stokta yok",
    configsInStock: (k: number, of: number) => (k === 0
      ? <span>{n(of)} yapılandırmanın <b className="text-ink">hiçbiri</b> stokta değil</span>
      : <span>{n(of)} yapılandırmanın <b className="text-ink">{si(k)}</b> stokta</span>),
    inStockAt: (k: number, of: number) => (k === 0
      ? <span>{n(of)} mağazanın <b className="text-ink">hiçbirinde</b> stokta yok</span>
      : <span>{n(of)} mağazanın <b className="text-ink">{sinde(k)}</b> stokta</span>),
    checked: (live: ReactNode, p: string, tax: string) => <>Son kontrol: {live} · {p}{tax}</>,
    taxNote: (c: Country) => taxNote(c),
    beforeTax: "vergiler hariç",
    buyOnApple: "apple.com'dan satın alın",
    allStoresIn: (c: Country) => `${ulkedeki(c.cc)} tüm mağazalar`,
    everyIphoneHere: "Buradaki tüm iPhone'lar",
    // `where` is inPlace's locative ("İstanbul'da"): + ki = "İstanbul'daki".
    everyIphone: (where: string) => `${where}ki tüm iPhone'lar`,
    panel: (model: string, where: string | null) => `${where ? `${where} ` : ""}${tc(model)} için: yapılandırmaları ve mağazaları işaretleyin`,
    // After "Sayılar = şu anda stoku olan …" (content.numbersAre).
    unitConfigs: "yapılandırmalar",
    unitStores: "mağazalar",
    otherConfigsHere: "Buradaki diğer yapılandırmalar",
    byStorageColor: "Depolama alanı ve renge göre",
    nearestStores: "En yakın mağazalar",
    closest: (link: ReactNode, dist: string) => <>Şu an stokta olan en yakın mağaza: {link} · {dist}</>,
    storeCity: (store: string, city: string) => <>{store}, {city}</>,
    mostRecentlyInStock: "En son stokta olan mağazalar",
    storesWithItNow: "Şu an stokta olan mağazalar",
    storesIn: (where: string) => `${where}ki mağazalar`,
    colStatus: "durum",
    colConfigs: "stoktaki yapılandırmalar",
    noStoreHasIt: "Şu an hiçbir mağazada stokta yok.",
    noStoreHereHasIt: "Şu an buradaki hiçbir mağazada stokta yok.",
    moreStores: (k: number) => <>+{n(k)} mağaza daha: bölgelere göre inceleyin.</>,
    byRegion: (c: Country) => cap(gore(noun(c))),
    byCity: "Şehirlere göre",
    nearbyStores: "Yakındaki mağazalar",
    latestChanges: "Son değişiklikler",
    nothingLogged: "Henüz kaydedilmiş bir şey yok.",
    whenRestocks: "Ne zaman stoklara giriyor",
    howFast: "Ne kadar sürede tükeniyor",
    restocksByConfig: "Yapılandırmaya göre stok yenilemeleri",
    faqTitleCountry: (model: string, c: Country) => `${ulkede(c.cc)} ${tc(model)}: sık sorulan sorular`,
    faqTitle: (model: string, where: string) => `${where} ${tc(model)}`,
    buySource: (model: string, c: Country) => `Apple: ${tc(model)} satın alın (${ulke(c.cc)})`,
    nearby: "Yakınlarda",
    otherRegions: (c: Country) => `Diğer ${ler(noun(c))}`,
    elsewhereIn: (region: string) => `${nin(region)} geri kalanı`,
    everyAppleStoreIn: (c: Country) => `${ulkedeki(c.cc)} tüm Apple Store'lar`,
    across: (model: string, c: Country) => `${ulkeGenelinde(c.cc)} ${tc(model)}`,
    itemList: (model: string, where: string) => `${where} ${tc(model)}`,
    nearLead: (c: Country, model: string, inStock: number, k: number, have: { store: string; city: string; configs: number }[]) =>
      inStock === 0
        ? `Şu an ${ulkedeki(c.cc)} hiçbir Apple Store'da ${tc(model)} mağazadan teslim alınamıyor; bu yüzden «yakınımda» sorusunun cevabı, hangi mağazanın önce stok yenileyeceğine bağlı. Gidebileceğiniz mağazalar için bildirim kurun; biri listeledikten saniyeler sonra anlık bildirim gönderilir.`
        : `Şu an ${n(k)} mağazanın ${sinde(inStock)} ${tc(model)} var: ${list(L, have.slice(0, 5).map((l) => `${l.store}, ${l.city} (${configs(l.configs)})`), 5)}.`,
    nearHead: (c: Country) => [cap(noun(c)), "Şu an stokta olan mağazalar"],
    nearCaption: (c: Country, model: string) => `${tc(model)} mağazadan teslim alma stoku, ${gore(noun(c))} (son kontrol itibarıyla)`,
    nearMe: (_c: Country, model: string, alert: string) => `Tüm mağazaları bulunduğunuz yere göre sıralamak için bu sayfadaki bildirim ayarlarını açın ve «Yakınımda» seçeneğine dokunun: mesafeler kara yoluna göre, kilometre cinsinden ve tahminidir; her mağazada yol tarifi bağlantısı vardır. [${tc(model)} bildirimi kurun](${alert}).`,
    modelFaq: (c: Country, model: string, low: number, high: number, inStock: number): { price: FaqItem; reserve: FaqItem } => ({
      price: { q: `${ulkede(c.cc)} ${tc(model)} fiyatı ne kadar?`, a: `apple.com'da ${price(L, c, low)} ile ${price(L, c, high)} arasında, ${taxNote(c)}; fiyat depolama alanına göre değişir.` },
      reserve: { q: `${ulkede(c.cc)} ${tc(model)} için mağazadan teslim almak üzere ayırtma yapabilir miyim?`, a: `Hayır; bir mağaza bir yapılandırmayı listelediğinde apple.com'da Mağaza İçinde Teslim Alma seçeneğiyle satın alırsınız ve ürün, seçtiğiniz zaman aralığı için sizin adınıza ayrılır.${inStock === 0 ? " Şu an hiçbir mağazada stokta yok; ilk öğrenen olmanın yolu bir bildirim kurmak." : ""}` },
    }),
  },

  restocks: {
    metaTitle: (c: Country, k: number) => {
      const stores = k === 1 ? `${ulkedeki(c.cc)} Apple Store` : `${ulkede(c.cc)} ${apples(k)}`;
      return fitTitleW([`iPhone stok yenileme kaydı: ${stores}, canlı`, `iPhone stok yenilemeleri: ${stores}, canlı`, `${ulkede(c.cc)} iPhone stok yenilemeleri, canlı`]);
    },
    metaDescription: (c: Country, k: number) => `${ulkedeki(c.cc)} ${k === 1 ? "Apple Store'da" : "Apple Store'larda"} iPhone Duo, 18 Pro ve Pro Max için her mağazadan teslim alma stok yenilemesi: tam saati, yapılandırması ve haritasıyla.`,
    h1: (c: Country) => `${ulkede(c.cc)} stok yenileme kaydı`,
    summary: (day: number, week: number, model?: string, region?: string) => <>24 saatte {yenileme(day)} · bu hafta {n(week)}{model ? ` · ${model}` : ""}{region ? ` · ${region}` : ""}. Saatler sizin saat diliminize göre.</>,
    allModels: "Tüm iPhone'lar",
    restocks: "Stok yenilemeleri",
    withSoldOut: "Stok yenilemeleri + tükenenler",
    regionLabel: (c: Country) => cap(noun(c)),
    allRegions: (c: Country) => `Tüm ${ler(noun(c))}`,
    filter: "Filtrele",
    page: (k: number) => <>{n(k)}. sayfa</>,
    newer: "← Daha yeni",
    older: "Daha eski →",
    getAlerts: "Bildirim alın",
    byPlace: "Yere göre stok yenilemeleri",
    byRegion: (c: Country) => cap(gore(noun(c))),
    datasetName: (c: Country) => `${ulkedeki(c.cc)} Apple Store'larda iPhone mağazadan teslim alma stok yenileme kaydı`,
    datasetDescription: (c: Country) => `${c.cc === "us" ? "ABD'deki 269 Apple Store'un tamamında" : `${ulkedeki(c.cc)} Apple Store'larda`} iPhone Duo, iPhone 18 Pro ve iPhone 18 Pro Max için doğrulanmış her mağazadan teslim alma stok yenilemesi ve tükenmesi; mağazası, tam yapılandırması ve saatiyle. Bir stok yenilemesi ancak apple.com'dan gelen, birbiriyle uyuşan iki yanıttan sonra kaydedilir; apple.com 15 saniyede bir (bildirim kurulu mağazalarda 5 saniyede bir) kontrol edilir.`,
    datasetMeasured: ["Apple Store", "iPhone modeli, depolama alanı ve rengi", "stok yenileme saati", "tükenme saati"],
  },

  map: {
    metaTitle: (c: Country, k: number) => fitTitleW([
      `iPhone Duo stok haritası: ${ulkedeki(c.cc)} ${k === 1 ? "Apple Store" : "tüm Apple Store'lar"}, canlı`,
      `iPhone Duo stok haritası: ${ulkede(c.cc)} ${k === 1 ? "Apple Store" : "tüm mağazalar"}, canlı`,
      `iPhone Duo stok haritası: ${ulke(c.cc)}, canlı`,
    ]),
    metaDescription: (c: Country, k: number) => `${ulkedeki(c.cc)} ${k === 1 ? "Apple Store'un" : `${n(k)} Apple Store'un`} canlı haritası: iPhone Duo, 18 Pro ve Pro Max için şu anki mağazadan teslim alma stoku, depolama alanı ve renge göre.`,
    // regionNoun stays the country data's key: the map looks its Turkish words up in cdict map.nouns.
    country: (c: Country) => ({ name: ulke(c.cc), inName: ulkede(c.cc), regionNoun: c.regionNoun, regionNounPlural: c.regionNounPlural }),
    everyStore: "Tüm mağazalar",
    storeCity: (store: string, city: string) => `${store} · ${city}`,
  },

  storesIndex: {
    metaDescription: (c: Country, k: number, regions: number, cities: number, duo: number, max: number) => {
      const by = c.regionNoun && regions > 1 ? `, ${noun(c)} ve şehre göre` : cities > 1 ? ", şehre göre" : "";
      return `${ulkedeki(c.cc)} ${apples(k)}${by}; iPhone Duo, 18 Pro ve Pro Max için canlı mağazadan teslim alma stoku: şu an Duo ${n(duo)}, Pro Max ${n(max)} mağazada var.`;
    },
    // `spread` is place.spreadPhrase ("tamamı İstanbul'da", "10 şehirde"): joined with a comma, it needs no suffix of its own.
    countAnswer: (k: number, spread: string, top: { name: string; count: number }[]) => `${n(k)}, ${spread}${top.length ? `. En çok mağaza ${da(top[0].name)} (${n(top[0].count)})${top[1] ? `, ardından ${da(top[1].name)} (${n(top[1].count)})` : ""}` : ""}.`,
    howMany: (c: Country) => <>{ulkede(c.cc)} kaç Apple Store var?</>,
    duoNow: (c: Country, k: number, have: Store[]): FaqItem => ({
      q: `${ulkedeki(c.cc)} hangi Apple Store'larda şu an iPhone Duo var?`,
      a: have.length === 0
        ? `Son kontrolde ${n(k)} mağazanın hiçbirinde yoktu. Biri listelediği anda bu sayfa ve harita güncellenir; bildirim kurarsanız ilk siz öğrenirsiniz.`
        : `Son kontrolde ${n(k)} mağazanın ${sinde(have.length)} vardı: ${list(L, have.map(apple), 6, (x) => `${n(x)} mağaza daha`)}.`,
    }),
    faq: (ctx: FaqContext) => placeFaq({ ...ctx, peak: ctx.peak ? { ...ctx.peak, hour: fixHour(ctx.peak.hour), day: ctx.peak.day ? fixDay(ctx.peak.day) : null } : ctx.peak, omit: [...(ctx.omit ?? []), "count", "stock", "lasts"] }, L),
    duoBlock: (alert: string) => `Bir tane almanın en hızlı yolu, gidebileceğiniz mağazalar için bildirim kurmaktır: [iPhone Duo bildirimi kurun](${alert}). Her mağaza × tam yapılandırma bir bildirimdir; bir mağaza listeledikten saniyeler sonra anlık bildirim gönderilir.`,
    intro: (c: Country, k: number, spread: string, now: { duo: number; max: number; pro: number }, tax: string) => `${ulkede(c.cc)} **${apples(k)}** var, ${spread}. Şu an iPhone Duo **${n(now.duo)}**, iPhone 18 Pro Max **${n(now.max)}**, 18 Pro ise **${n(now.pro)}** mağazada teslim alınabiliyor. ${tax}`,
    crumb: "Apple Store'lar",
    panel: (c: Country) => `iPhone'ları seçin ve ${ulkede(c.cc)} gidebileceğiniz mağazaları işaretleyin`,
    matrixLabel: "Mağazaya göre stok",
    matrixH2: (c: Country) => <>{ulkedeki(c.cc)} tüm Apple Store&apos;larda stok</>,
    matrixHint: "Şu an stokta / takip edilen, modele göre.",
    topCaption: (c: Country) => <>En çok Apple Store bulunan {ler(noun(c))} (Apple&apos;ın resmî mağaza listesi, burada takip edildiği hâliyle)</>,
    regionHead: (c: Country) => cap(noun(c)),
    colStores: "Apple Store",
    colCities: "Şehir",
    locationsBy: (c: Country) => `${cap(gore(noun(c)))} Apple Store'lar`,
    locationsIn: (c: Country) => `${ulkedeki(c.cc)} Apple Store'lar`,
    storeCount: (k: number) => <>{magaza(k)}</>,
    storeCountAll: (k: number) => <>{n(k)} mağaza</>,
    whenRestock: (c: Country) => <>{ulkedeki(c.cc)} mağazalarda stoklar ne zaman yenileniyor?</>,
    howFast: (c: Country) => <>{ulkede(c.cc)} yenilenen stoklar ne kadar sürede tükeniyor?</>,
    faqTitle: (c: Country) => `${ulkedeki(c.cc)} Apple Store'lar: sık sorulan sorular`,
    getApp: "Uygulamayı yükleyin",
    howItWorks: "Nasıl çalışır",
    pricing: "Fiyatlandırma",
  },

  restockTimes: {
    fmt: {
      n: rtN,
      pct: rtPct,
      date: dateLabel,
      longDate,
      zoneStamp,
      local: (iso: string, store: Parameters<typeof localStamp>[1]) => localStamp(iso, store, L),
      hour: (x: number) => h(x),
      range,
      weekday: (d: number) => wd(d),
      store: (s: Store) => apple(s),
      storeWithPlace: (s: Store) => `${apple(s)} (${cityOf(s)})`,
    },
    // The search phrase first: "iPhone Duo Türkiye'de ne zaman stoklara giriyor?".
    title: (c: Country, place?: RestockTimesPlace) => `iPhone Duo ${place ? da(place.name) : ulkede(c.cc)} ne zaman stoklara giriyor?`,
    metaDescription: (x: RestockTimesMeta) => {
      const { c, t, w, pattern } = x;
      const own = c.cc === "us" ? NOUNS.state : c.regionNoun ? noun(c) : "mağaza";
      /** A region page lists its cities; a city page has no unit before "mağaza". */
      const region = x.place ? (x.place.kind === "region" ? NOUNS.city : "mağaza") : own;
      const by = x.place?.kind === "city" ? "mağaza" : `${region}, mağaza`;
      const since = beri(t.since);
      return t.n > 0 && pattern
        ? fitTitleW([
          `${rtDa(x)} ${since} ${rtN(t.n)} iPhone Duo stok yenilemesi: ${payi(w.share)} ${between(w.from, w.to)}${t.sellout ? `; ${payi(t.sellout.within2min)} 2 dk içinde tükendi` : ""}. Saat, gün, ${region} ve yapılandırmaya göre tablolar.`,
          `${rtDa(x)} ${since} ${rtN(t.n)} iPhone Duo stok yenilemesi: ${payi(w.share)} ${between(w.from, w.to)} (yerel saat). Saat, gün, ${region} ve yapılandırmaya göre tablolar.`,
          `${rtDa(x)} iPhone Duo stok yenileme saatleri: ${since} ${yenileme(t.n)}; saat, gün, ${region} ve yapılandırmaya göre.`,
        ], 158)
        : t.n > 0
          ? fitTitleW([
            `${rtDaki(x)} Apple Store'larda ${since} ${rtN(t.n)} doğrulanmış iPhone Duo stok yenilemesi, ${SPEED.checkSec} saniyede bir yapılan kontrollerle: yerel saat, gün, ${by} ve yapılandırmaya göre; her birinin ne kadar sürdüğüyle birlikte.`,
            `${rtDa(x)} iPhone Duo stok yenileme saatleri: ${since} ${confirmed(t.n)}; saat, gün, ${region} ve yapılandırmaya göre.`,
          ], 158)
          : fitTitleW([
            `${rtDaki(x)} Apple Store'larda iPhone Duo ne zaman stoklara giriyor? ${since} ${SPEED.checkSec} saniyede bir yaptığımız kontrollere göre: saat saat, gün gün, mağaza ve yapılandırmaya göre.`,
            `${rtDaki(x)} Apple Store'larda iPhone Duo ne zaman stoklara giriyor: ${since} ${SPEED.checkSec} saniyede bir kontrol; saat saat ve mağazaya göre.`,
          ], 158);
    },
    h1: (x: RestockTimesView) => x.t.unknown
      ? `iPhone Duo ${rtDa(x)} ne zaman stoklara giriyor?`
      : x.t.n > 0
        ? `iPhone Duo ${rtDa(x)} hâlâ stoklara giriyor mu? Evet: işte saat saat dökümü`
        : `iPhone Duo ${rtDa(x)} stoklara giriyor mu? Kontrollerimize göre henüz hayır: işte takip ettiklerimiz`,
    intro: (x: RestockTimesView) => {
      const { t, one, tracked, pattern, w } = x;
      const deki = rtDaki(x);
      return t.unknown ? (
        <>Stok yenileme kaydını şu an okuyamadık; {deki} mağazalar {SPEED.checkSec} saniyede bir kontrol edilmeye devam ediyor ve bu sayfa bir sonraki yüklemede rakamlarıyla geri gelecek.</>
      ) : t.n > 0 ? (
        <>
          <b className="text-ink">Evet.</b> {deki} {one ? "Apple Store'da" : "Apple Store'larda"} iPhone Duo <b className="text-ink">{beriLong(t.since)} {kez(t.n)}</b> stoklara girdi{tracked > 1 ? <>: takip edilen {rtN(tracked)} günün {sinde(t.days)}</> : <> (şimdilik yalnızca bir günlük takip var)</>}
          {pattern && <>; bunların <b className="text-ink">{payi(w.share)} {between(w.from, w.to)}</b>, mağazanın yerel saatiyle</>}.
        </>
      ) : (
        <>
          <b className="text-ink">Kontrollerimize göre henüz hayır.</b> PickupChecker {beriLong(t.since)} {deki} {one ? "Apple Store'u" : `${rtN(x.stores)} Apple Store'u`} {SPEED.checkSec} saniyede bir kontrol ediyor ve mağazadan teslim alma için henüz hiçbir iPhone Duo stok yenilemesi doğrulamadı.
        </>
      );
    },
    // The tiles: a large figure with its label under it ("128 · 21 Kasım'dan beri doğrulanmış stok yenilemesi").
    hero: {
      restocks: (x: RestockTimesView) => `${beri(x.t.since)} doğrulanmış stok yenilemesi`,
      window: (x: RestockTimesView) => `${between(x.w.from, x.w.to)}, mağazanın yerel saatiyle`,
      days: "en az bir stok yenilemesi olan gün",
      // Under "2/3": the noun does not change with the count in Turkish.
      now: (): string => "mağazada şu an teslim alınabilir",
      today: (x: RestockTimesView, today: DayRow) => `bugün (${dateLabel(today.date)})${x.one ? "" : `, ${rtN(today.stores)} mağazada`}, şu ana kadar`,
      weekday: "şu ana kadar en yoğun gün",
    },
    heroPoints: (x: RestockTimesView, latest: { config: string; store: Store; at: string } | null): Point[] => [
      ...(latest ? [{ text: <>Son yenileme: <b className="text-ink">{latest.config}</b>{x.one ? null : <>, <Link href={storePath(latest.store)} className="underline underline-offset-2">{apple(latest.store)}</Link></>}, {localStamp(latest.at, latest.store, L)} (yerel saat)</> }] : []),
      ...(x.t.peakWeekday != null ? [{ text: <>En çok <b className="text-ink">{gunleri(wd(x.t.peakWeekday))}</b></> }] : []),
      { text: <>Apple <b className="text-ink">stok yenileme takvimi yayımlamıyor</b>; bunlar kendi doğrulanmış kontrollerimizdir ve yaklaşık beş dakikada bir güncellenir</>, no: true },
    ],
    emptyPoints: (x: RestockTimesView): Point[] => [
      { text: x.one
        ? <>Şu an mağazada <b className="text-ink">{x.duoNow > 0 ? "teslim alınabiliyor" : "teslim alınamıyor"}</b></>
        : x.duoNow === 0
          ? <>Şu an <b className="text-ink">{rtN(x.stores)} mağazanın hiçbirinde</b> teslim alınamıyor</>
          : <>Şu an <b className="text-ink">{rtN(x.stores)} mağazanın {sinde(x.duoNow)}</b> teslim alınabiliyor</> },
      { text: <>Aşağıdaki tablolar, doğrulanan ilk stok yenilemesiyle birlikte dolmaya başlar</>, step: true },
      { text: <>Saat ve haftanın günü örüntüleri, en çok verimizin olduğu yerde: <Link href="/iphone-duo-restock-times" className="underline underline-offset-2">ABD sayfası (İngilizce)</Link></>, step: true },
    ],
    keyFactsTitle: "Temel bilgiler",
    keyFacts: (x: RestockTimesView, k: { top: { label: string; restocks: number } | null; latest: { config: string; store: Store; at: string } | null }): string[] => {
      const { t, w, sell } = x;
      const where = rtDa(x);
      const since = beri(t.since);
      const peak = t.peakHour;
      return [
        `PickupChecker, ${beriLong(t.since)} ${rtDaki(x)} ${x.one ? "Apple Store'da" : `${rtN(x.stores)} Apple Store'da`} ${rtN(t.n)} iPhone Duo stok yenilemesi doğruladı; takip edilen ${rtN(x.tracked)} günün ${sinde(t.days)} stok yenilemesi oldu.`,
        ...(x.pattern
          ? [`${where} ${since} gerçekleşen ${rtN(t.n)} iPhone Duo stok yenilemesinin ${payi(w.share)}, mağazanın yerel saatiyle ${between(w.from, w.to)} geldi.`]
          : [`PickupChecker, ${where} iPhone Duo için olağan bir stok yenileme saatini ancak ${PATTERN_MIN_DAYS} farklı günde ${PATTERN_MIN} stok yenilemesi olduktan sonra belirtir; şu ana kadarki ${rtN(t.n)} stok yenilemesi bu eşiği karşılamıyor.`]),
        ...(x.pattern && peak != null ? [`${where} iPhone Duo stok yenilemelerinin en yoğun olduğu saat, yerel saatle ${range(peak, peak + 1)} oldu: ${rtN(t.n)} stok yenilemesinin ${si(t.byHour[peak])} (${rtPct(t.byHour[peak] / t.n)}).`] : []),
        ...(sell ? [`${where} stoklara giren bir iPhone Duo, Apple'ın teslim alma sayfasında medyan (ortanca) ${rtN(sell.medianSec)} saniye listelendi (${since} süresi ölçülen ${rtN(sell.n)} stok yenilemesi); bu, sayfada listelenme süresidir, satılan adet değildir.`] : []),
        ...(k.top && k.top.restocks > 0 ? [`${where} en çok stoklara giren iPhone Duo yapılandırması ${k.top.label}: ${since} ${rtN(t.n)} stok yenilemesinin ${si(k.top.restocks)} (${rtPct(k.top.restocks / t.n)}).`] : []),
        ...(k.latest ? [`${where} doğrulanan son iPhone Duo stok yenilemesi: ${k.latest.config}${x.one ? "" : `, ${apple(k.latest.store)}`}; mağazanın yerel saatiyle ${localStamp(k.latest.at, k.latest.store, L)}.`] : []),
        `${zoneStamp(t.at, x.c)} itibarıyla, ${where} bir stok yenilemesi ancak Apple'ın teslim alma sayfasının birbiriyle uyuşan iki kontrolünden sonra sayılır; takipteki bir boşluktan sonraki ilk görünüm ise hiçbir zaman sayılmaz.`,
      ];
    },
    setUpAlert: "iPhone Duo bildirimi kurun",
    logLive: "Stok yenileme kaydı, canlı",
    onThisPage: "Bu sayfada",
    nav: (x: RestockTimesView): Record<string, string> => ({
      "time-of-day": "Günün saati",
      "day-by-day": "Gün gün",
      where: cap(gore(rnu(x))),
      configuration: "Yapılandırma",
      "how-long": "Ne kadar dayanıyor",
      unavailable: "Neden «kullanılamıyor»",
      reddit: "Reddit ve veriler",
      method: "Nasıl sayıyoruz",
    }),
    h2: (x: RestockTimesView): Record<string, string> => ({
      "time-of-day": `iPhone Duo ${rtDa(x)} günün hangi saatinde stoklara giriyor?`,
      "day-by-day": `iPhone Duo ${rtDa(x)} hangi günlerde stoklara girdi?`,
      where: `iPhone Duo ${rtDa(x)} en çok hangi Apple Store'larda stoklara giriyor?`,
      configuration: `${rtDa(x)} en çok hangi iPhone Duo yapılandırması stoklara giriyor?`,
      "how-long": `iPhone Duo stok yenilemesi ${rtDa(x)} ne kadar dayanıyor?`,
      unavailable: "Neden tüm Apple Store'larda «Şu anda kullanılamıyor» yazıyor?",
      reddit: "Reddit iPhone Duo stok yenilemeleri hakkında ne diyor, veriler ne diyor?",
      method: "PickupChecker bir stok yenilemesini nasıl sayıyor?",
    }),
    faq: (x: RestockTimesView): Faq[] => {
      const { t, w, pattern, sell, us, weekend, tracked } = x;
      const where = rtDa(x);
      return [
        { q: `iPhone Duo ${where} ne zaman stoklara giriyor?`, a: t.n > 0 && pattern
          ? `${w.from < 12 ? "Çoğunlukla sabah saatlerinde: " : ""}${beriLong(t.since)} doğrulanan ${rtN(t.n)} stok yenilemesinin ${payi(w.share)} mağazanın yerel saatiyle ${between(w.from, w.to)}, ${payi(hourShare(t.byHour, 8, 12))} ise ${between(8, 12)} geldi. Apple bir takvim yayımlamıyor; bu, PickupChecker'ın gözlemlediği ve yaklaşık beş dakikada bir güncellenen örüntüdür.`
          : `Apple bir takvim yayımlamıyor; PickupChecker ${beriLong(t.since)} ${where}${t.days ? ` ${rtN(t.days)} günde` : ""} ${t.n > 0 ? `${confirmed(t.n)} kaydetti` : "henüz doğrulanmış bir stok yenilemesi kaydetmedi"}. Olağan saati, ${PATTERN_MIN_DAYS} farklı günde ${PATTERN_MIN} stok yenilemesi olduğunda belirtiyoruz; bu sayfa kendiliğinden dolar.` },
        { q: `iPhone Duo${us ? "" : ` ${where}`} hafta sonları stoklara giriyor mu?`, a: t.n > 0
          ? `${weekend > 0
            ? `Şimdilik evet: ${rtN(t.n)} stok yenilemesinin ${si(weekend)} Cumartesi veya Pazar gününe denk geldi (${rtPct(weekend / t.n)}).`
            : `Verilerimizde henüz yok: ${rtN(t.n)} stok yenilemesinin hiçbiri Cumartesi veya Pazar gününe denk gelmedi (${rtPct(weekend / t.n)}).`} ${t.peakWeekday != null ? `En çok stok yenilemesi ${wd(t.peakWeekday)} günü oldu.` : `Haftanın hangi gününün en yoğun olduğunu, veriler ${WEEKDAY_MIN_SPAN} günü kapsayana kadar belirtmiyoruz; bizimkiler ${rtN(tracked)} günü kapsıyor.`}`
          : `${where} henüz hafta sonu verisi yok; bu sayfadaki gün gün tablosu, stok yenilemeleri doğrulandıkça dolar.` },
        { q: "Kontrol etmeye saat kaçta başlamalıyım?", a: t.n > 0 && pattern
          ? `Elle kontrol ediyorsanız, yerel saatle ${h(w.from)} itibarıyla apple.com'da Mağaza İçinde Teslim Alma seçili olarak hazır olun: stok yenilemelerinin ${payi(w.share)} bu iki saatlik aralıkta geldi. Tipik bir stok yenilemesi ${sell ? `${rtN(sell.medianSec)} saniyede tükendi (medyan)` : "yaklaşık bir dakika sürüyor"}; bu yüzden ${SPEED.fastSec} saniyede bir kontrol eden bir bildirim ([bildirimler nasıl çalışır, İngilizce](/iphone-duo-stock-alerts)) hiçbir sayfa yenilemenin yapamayacağını yapar.`
          : `${where} net bir örüntü ortaya çıkana kadar izleme işini bir bildirime bırakın: seçtiğiniz mağazalar günün her saatinde ${SPEED.fastSec} saniyede bir kontrol edilir ([bildirimler nasıl çalışır, İngilizce](/iphone-duo-stock-alerts)).` },
        { q: "Neden tüm Apple Store'lar iPhone Duo için «Şu anda kullanılamıyor» diyor?", a: sell
          ? `Çünkü bir stok yenilemesi kısa sürer: ${where} ölçtüğümüz, tükenen ${rtN(sell.n)} stok yenilemesinin ${payi(sell.within2min)} 2 dakika içinde, ${payi(sell.within20min)} ise 20 dakika içinde kayboldu. Şu an ${haveIt(x.duoNow, x.stores)}; neredeyse başka her an, onlarca stok yenilemesinin olduğu bir günde bile, apple.com'un dürüst cevabı «kullanılamıyor» olur ([«kullanılamıyor» ne anlama geliyor, İngilizce](/apple-store-pickup-availability-explained)).`
          : `Çünkü teslim alma stoku bir seferde yalnızca birkaç dakikalığına görünür. Şu an ${where} ${haveIt(x.duoNow, x.stores)} ([«kullanılamıyor» ne anlama geliyor, İngilizce](/apple-store-pickup-availability-explained)).` },
        { q: "Apple Store'umda iPhone Duo stoklara girdiğinde nasıl haber alırım?", a: `Mağaza, depolama alanı ve renk için tam eşleşen bir bildirim kurun: o andan itibaren o mağaza ${SPEED.fastSec} saniyede bir kontrol edilir ve anlık bildirim, stok yenilemesi doğrulandıktan yaklaşık ${SPEED.alertSec} saniye sonra gönderilir; telefonunuzda ne zaman görüneceği cihaza ve bağlantısına bağlıdır ([bildirim kurun](${x.alert}); [nasıl çalışır, İngilizce](/how-it-works)).` },
      ];
    },
    sources: {
      applePickup: "Apple: Teslimat ve Teslim Alma (Mağaza İçinde Teslim Alma uygunluğu nasıl çalışır)",
      newsroom: "Apple Newsroom: iPhone Duo dünya genelindeki Apple Store'lara geliyor (23 Ekim 2026)",
      macRumors: "MacRumors: iPhone Duo için Apple Store teslim alma sistemi ABD ve Kanada'da yeniden devrede (24 Ekim 2026)",
      reports: (tracker: string) => `${tracker}: lansman haftasına ait iPhone Duo stok yenilemesi raporları (kendi gözlemleri; ayrı gösterilir, hiçbir zaman sayılmaz)`,
    },
    ld: (x: RestockTimesView) => ({
      datasetName: `${rtDaki(x)} Apple Store'larda iPhone Duo stok yenileme saatleri`,
      description: `${rtDaki(x)} Apple Store'larda ${x.t.since} tarihinden beri doğrulanan her iPhone Duo mağazadan teslim alma stok yenilemesi; mağazası, yapılandırması ve saatiyle, PickupChecker'ın ${SPEED.checkSec} saniyede bir yaptığı kontrollere dayanır; yerel saat, gün, ${x.place?.kind === "city" ? "" : `${rnu(x)}, `}mağaza ve yapılandırmaya göre özetlenmiştir.`,
      spatial: `${rtDaki(x)} Apple Store'lar`,
      measured: ["stok yenileme saati (mağazanın yerel saati)", "Apple Store", "iPhone Duo depolama alanı ve rengi", "tükenene kadar geçen saniye"],
      size: `${rtN(x.t.stores)} mağazada ${yenileme(x.t.n)}`,
    }),
    crumb: "iPhone Duo stok yenileme saatleri",

    timeLead: (x: RestockTimesView) => <b>{rtN(x.t.n)} stok yenilemesinin {payi(x.w.share)} mağazanın yerel saatiyle {between(x.w.from, x.w.to)}, {payi(hourShare(x.t.byHour, 8, 12))} ise {between(8, 12)} geldi.</b>,
    busiestHour: (count: number) => `en yoğun saat: ${yenileme(count)}`,
    morning: between(8, 12),
    evening: "17:00'den sonra: akşamlar da boş geçmiyor",
    night: between(0, 6),
    tooFew: (x: RestockTimesView) => <b>Bir saat belirtmek için henüz çok az gün var: {beriLong(x.t.since)} {rtN(x.t.days)} günde {confirmed(x.t.n)}.</b>,
    tooFewKeys: (): Point[] => [
      { text: <>Olağan bir saat için <b className="text-ink">{PATTERN_MIN_DAYS} farklı günde {PATTERN_MIN} stok yenilemesi</b> gerekir</> },
      { text: <>Bir anda gelen on stok yenilemesi = tek bir olay, alışkanlık değil</>, no: true },
      { text: <>Günler biriktikçe sayfa kendini yeniden yazar</>, step: true },
    ],
    hourCaption: (x: RestockTimesView) => `${rtDa(x)} mağazanın yerel saatine göre iPhone Duo stok yenilemeleri, ${bugune(x.t.since)} (${yenileme(x.t.n)})`,
    hourHead: ["Yerel saat", "Stok yenilemesi", "Oran"],
    morningKeys: (x: RestockTimesView): Point[] => [
      { text: <>Sabah yoğunluğu <b className="text-ink">kapıların açılması değil</b>{x.us ? ": ABD'deki Apple Store'ların çoğu 10:00'da açılıyor" : ""}</> },
      { text: <>Teslim alma stoku, kepenkler açılmadan önce <b className="text-ink">çevrimiçi</b> olarak açılır</> },
      { text: <>Elle: bir hafta içi sabahı <b className="text-ink">{range(x.w.from, x.w.to)}</b> arasını izleyin</>, step: true },
      { text: <><b className="text-ink">Kalan 22 saati</b>, yani kimsenin sayfayı yenilemediği saatleri bir <Link href={x.alert}>bildirim</Link> izlesin</>, step: true },
    ],
    storeChartKeys: (x: RestockTimesView): Point[] => [{ text: <>Her mağaza sayfasının, kendi saat diliminde kendi grafiği var (<Link href={x.storesHref}>{x.us ? "eyaletlere göre Apple Store'lar" : `${rtDaki(x)} mağazalar`}</Link>): diğerleri 09:00&apos;da yenilerken 08:00&apos;de yenileyen bir mağaza, bilmeye değer bir bilgidir</>, step: true }],

    dayLead: (x: RestockTimesView) => {
      const { t, tracked, one } = x;
      return t.n > 0 && tracked === 1 ? (
        <b>Şimdilik yalnızca bir günlük takip var: {dateLabel(t.daily[t.daily.length - 1]?.date ?? t.since, false)} günü{one ? "" : `, ${rtN(t.stores)} mağazada`} {confirmed(t.n)}.</b>
      ) : t.n > 0 ? (
        <b>{t.days === tracked ? `Takip ettiğimiz her gün (${rtN(t.days)} günün ${sinde(t.days)})` : `${beriLong(t.since)} geçen ${rtN(tracked)} günün ${sinde(t.days)}`} en az bir doğrulanmış stok yenilemesi oldu{t.peakWeekday != null ? `; haftanın en yoğun günü ${wd(t.peakWeekday)} oldu` : ""}.</b>
      ) : (
        <b>{beriLong(t.since)} {rtDa(x)} doğrulanmış hiçbir stok yenilemesi yok.</b>
      );
    },
    daysTracked: "en az bir stok yenilemesi olan takip günü",
    busiestDay: (x: RestockTimesView, day: DayRow) => `en yoğun gün: ${dateLabel(day.date)}${x.one ? "" : `, ${rtN(day.stores)} mağazada`}`,
    busiestDayNone: "en yoğun gün",
    drop: (x: RestockTimesView, drop: { at: string; restocks: number }) => `mağaza aynı yarım saat içinde stok yeniledi, ${zoneStamp(drop.at, x.c)} (${configs(drop.restocks)}): dışarıdan görülen ülke çapında bir dalga`,
    weekend: (x: RestockTimesView) => `Cumartesi veya Pazar günü (${yenileme(x.weekend)})`,
    dayCaption: (x: RestockTimesView) => `${rtDa(x)} gün gün iPhone Duo stok yenilemeleri${x.t.reports.length ? "; «bildiren: …» diye işaretli satırlar, kendi takibimiz başlamadan önceki günler için diğer takip sitelerinin yayımladığı gözlemlerdir ve yalnızca zaman çizelgesi için gösterilir" : ""}`,
    dayHead: { date: "Tarih", restocks: "Stok yenilemesi", stores: "Mağaza", busiest: "En yoğun saat", source: "Kaynak" },
    soFar: " · şu ana kadar",
    // "bildiren: X / Y": the names take no suffix.
    reportedBy: (names: string[]) => <>bildiren: {names.join(" / ")}</>,
    dayKeys: (x: RestockTimesView, launch: string, resumed: string): Point[] => [
      { text: <><b className="text-ink">{dateLabel(launch)}</b>: lansman günü, çevrimiçi siparişler için ilk ürünler</> },
      { text: <><b className="text-ink">{dateLabel(resumed)}</b>: mağazadan teslim alma rezervasyonları yeniden açıldı{x.us ? " (MacRumors)" : ""}</> },
      x.t.reports.length
        ? { text: <><b className="text-ink">bildiren: …</b> diye işaretli satırlar: {x.reportNames.join(" ve ")} tarafından lansman haftasında yapılan gözlemler; hiçbir zaman sayılmaz</> }
        : { text: <>{rtDaki(x)} tüm mağazalara ait kaydımız <b className="text-ink">{longDate(x.t.since)}</b> tarihinde başlıyor</> },
      ...(x.t.n > 0 && x.t.peakWeekday == null ? [{ text: <>Haftanın en yoğun günü: veriler <b className="text-ink">{WEEKDAY_MIN_SPAN} günü</b> kapsadığında belirtiyoruz (bizimkiler {rtN(x.tracked)} günü kapsıyor)</>, no: true }] : []),
      { text: <><b className="text-ink">Mağaza</b> sütununa bakın: aynı sayıda stok yenilemesinin daha çok mağazaya yayılması, sizin için daha iyi bir gün demektir</>, step: true },
    ],

    whereLead: (x: RestockTimesView, hit: { name: string; restocks: number; stores: number; storesTotal: number }[], total: number) => (
      <b>{hit[0].name}: {beri(x.t.since)} {rtN(hit[0].storesTotal)} mağazasının {sinde(hit[0].stores)} {yenileme(hit[0].restocks)}{hit[1] ? <>; ardından {hit[1].name} ({rtN(hit[1].restocks)})</> : null}{hit[2] ? <> ve {hit[2].name} ({rtN(hit[2].restocks)})</> : null}; {rtN(total)} {rnu(x)} içinden {sinde(hit.length)} en az bir stok yenilemesi oldu{total - hit.length > 0 ? `, ${sinde(total - hit.length)} henüz olmadı` : ""}.</b>
    ),
    whereNone: (x: RestockTimesView) => <b>{rtDaki(x)} hiçbir {rnu(x)} için henüz doğrulanmış bir stok yenilemesi yok; tablo ilkinden itibaren dolmaya başlar.</b>,
    regionCaption: (x: RestockTimesView) => `${rtDa(x)} ${gore(rnu(x))} doğrulanmış iPhone Duo stok yenilemeleri, ${bugune(x.t.since)}`,
    regionHead: (x: RestockTimesView) => [cap(rnu(x)), "Stok yenilemesi", "Stok yenileyen mağaza", "Son stok yenilemesi (yerel saat)"],
    // "3/5": stores restocked of the region's stores, under "Stok yenileyen mağaza".
    ofN: (a: number, b: number) => <>{rtN(a)}/{rtN(b)}</>,
    storesCaption: (x: RestockTimesView) => `${rtDa(x)} en çok iPhone Duo stok yenilemesi olan mağazalar, ${bugune(x.t.since)}`,
    storesHead: ["Mağaza", "Stok yenilemesi", "Gün", "Olağan saat", "Son (yerel saat)"],
    swaps: (x: RestockTimesView) => [
      { no: "Nerede olursa olsun, en çok stok yenilemesi olan mağaza", yes: `Bir saat içinde ulaşabileceğiniz iki üç mağaza; ${x.pattern ? `${h(x.w.from)} itibarıyla` : "sabahın erken saatlerinden itibaren"} hazır olun`, why: "Ulaşamayacağınız bir stok yenilemesi, stok yenilemesi değildir; en hareketli mağaza bile günün birkaç dakikası dışında «kullanılamıyor» gösterir." },
      { no: "Tek bir mağaza ve beklemek", yes: "Her birine bir bildirim; ilk hangisi haber verirse ona gidin", why: "Sayım tablosu yalnızca mağazalarınızdan hangisine önce gideceğinizi söyler." },
    ],
    nearMe: "Yakınımda şu an Duo bulunan mağazalar",

    configLead: (x: RestockTimesView, top: { label: string; restocks: number }, rarest: { label: string; restocks: number } | null) => (
      <b>{top.label}: {rtN(x.t.n)} stok yenilemesinin {si(top.restocks)} ({rtPct(top.restocks / x.t.n)}){rarest ? `; en az stoklara giren ${rarest.label} oldu: ${yenileme(rarest.restocks)}` : ""}.</b>
    ),
    mostRestocked: (config: string) => `${config}: en çok stoklara giren yapılandırma`,
    // Under the first one's count: "512GB stok yenilemesi; 256GB için 40".
    versus: (a: string, bCount: number, b: string) => `${a} stok yenilemesi; ${b} için ${rtN(bCount)}`,
    restocksOf: (a: string) => `${a} stok yenilemesi`,
    byStorage: "depolama alanına göre",
    byColour: "renge göre",
    configNone: (x: RestockTimesView) => <b>{rtDa(x)} hiçbir yapılandırma için henüz doğrulanmış bir stok yenilemesi yok; ilk stok yenilemesinin düşeceği bir satır olsun diye sekiz yapılandırmayı listeliyoruz.</b>,
    configCaption: (x: RestockTimesView) => `${rtDa(x)} yapılandırmaya göre doğrulanmış iPhone Duo stok yenilemeleri, ${bugune(x.t.since)}`,
    configHead: ["Yapılandırma", "Stok yenilemesi", "Oran", "Son stok yenilemesi (yerel saat)"],
    configKeys: (x: RestockTimesView): Point[] => [
      { text: <>Yapılandırma seçimi, <b className="text-ink">mağaza seçiminden daha önemli</b></> },
      x.storageRatio != null
        ? { text: <>En çok stoklara giren depolama alanı, bir sonrakine göre yaklaşık <b className="text-ink">{rtN(x.storageRatio)}×</b> daha sık geri geldi: bu, geçmişte daha çok teslim alma penceresi demek; bir söz değil</> }
        : { text: <>En çok stoklara giren depolama alanında geçmişte daha çok teslim alma penceresi oldu; tablo <b className="text-ink">ne kadar daha çok</b> olduğunu gösteriyor</> },
      { text: <><b className="text-ink">2TB</b>: adrese teslimatla sipariş edilip beklenen bir telefon</>, no: true },
      { text: <>Fiyatlar ve şu an stokta olanlar: <Link href="/which-iphone-duo-restocks-most">Hangi iPhone Duo en çok stoklara giriyor? (İngilizce)</Link></>, step: true },
    ],

    howLongLead: (x: RestockTimesView, sell: SelloutFacts) => <b>{rtDa(x)} tükenen {rtN(sell.n)} stok yenilemesinin yarısı {rtN(sell.medianSec)} saniye içinde kayboldu; {payi(sell.within2min)} 2 dakika, {payi(sell.within20min)} ise 20 dakika içinde.</b>,
    secUnit: "sn",
    medianListing: "tipik listelenme süresi, göründüğü andan tükendiği ana (medyan)",
    within2: "2 dakika içinde tükenen",
    within20: "20 dakika içinde tükenen",
    fastest: "ölçülen en hızlı tükenme",
    howLongNone: (x: RestockTimesView) => <b>{rtDa(x)} ölçüm yapmak için henüz çok az sayıda tükenen stok yenilemesi var; bu rakamları on stok yenilemesinden itibaren veriyoruz, resmin tamamı ise ABD sayfasında.</b>,
    howLongKeys: (x: RestockTimesView): Point[] => [
      { text: <>İki dakikalık bir fırsat, apple.com sayfasını yenileyerek değil <b className="text-ink">bildirimle</b> yakalanır</> },
      { text: <>Bu sayfadaki her şeyi açıklayan rakam budur</> },
      { text: <>Her stok yenilemesi, kaç saniye sürdüğüyle birlikte, yapılandırma ve {rn(x)} bazında: <Link href="/iphone-duo-sell-out-times">Bir iPhone Duo stok yenilemesi ne kadar sürede tükeniyor? (İngilizce)</Link></>, step: true },
    ],
    measured: "Her rakam, yapılandırmanın ilk kez listelendiğini gören kontrol ile tükendiğini gören kontrol arasındaki süredir; yani bir üst sınırdır, gerçek süre daha kısadır. Bu, Apple'ın teslim alma sayfasının yapılandırmayı ne kadar süre listelediğini gösterir; satılan adet sayısını değil.",

    unavailableLead: (x: RestockTimesView) => <b>Çünkü stok yenilemesi kalıcı bir durum değil, göz açıp kapayıncaya kadar süren bir andır: {x.one ? "bir mağaza" : `${rtN(x.stores)} mağaza`} × {rtN(x.configs)} yapılandırma = {rtDa(x)} stokta olabilecek {rtN(x.pairs)} kombinasyon; şu an ise {x.duoNow === 0 ? "hiçbir mağazada iPhone Duo yok" : `${rtN(x.duoNow)} mağazada iPhone Duo var`}.</b>,
    pairs: "stokta olabilecek mağaza × yapılandırma kombinasyonu",
    listingNow: "mağazada şu an teslim alınabilir bir iPhone Duo var",
    goneIn2: "iki dakikadan kısa sürede tükenen stok yenilemelerinin oranı",
    last24: "son 24 saatte doğrulanmış stok yenilemesi",
    unavailableKeys: (x: RestockTimesView, today: number): Point[] => [
      x.recent.restocks > 0
        ? { text: <>Son 24 saat: {rtDa(x)} {rtN(x.recent.stores)} mağazada <b className="text-ink">{confirmed(x.recent.restocks)}</b></> }
        : today > 0
          ? { text: <>Bugün: {rtDa(x)} <b className="text-ink">{confirmed(today)}</b></> }
          : { text: <>Yukarıdaki gün gün tablosu, gerçekleşen stok yenilemelerini gösteriyor</> },
      { text: <>Her biri apple.com üzerinde <b className="text-ink">bir iki dakika</b> göründü</> },
      { text: <>Dördüncü ya da on dördüncü günde «hiçbir yerde kullanılamıyor» görmek, Apple&apos;ın stok yenilemeyi bıraktığı anlamına <b className="text-ink">gelmez</b></>, no: true },
    ],
    unavailableLinks: { explained: "Teslim alma için «Şu anda kullanılamıyor» ne anlama geliyor? (İngilizce)", howToGet: "iPhone Duo nasıl alınır? (İngilizce)" },

    redditLead: (x: RestockTimesView) => <b><a href="https://www.reddit.com/r/applestore/" target="_blank" rel="noopener nofollow">r/applestore</a> ve <a href="https://www.reddit.com/r/iphone/" target="_blank" rel="noopener nofollow">r/iphone</a> topluluklarındaki kulaktan dolma bilgilerin çoğu samimi, tek bir mağazaya dayanıyor ve bir gün içinde eskiyor; işte en sık gördüğümüz dört iddia ve karşılarında {rtDa(x)} doğrulanmış {rtN(x.t.n)} stok yenilemesi.</b>,
    redditCaption: "Reddit'te iPhone Duo stok yenilemeleri hakkında sık görülen iddialar ve PickupChecker'ın doğruladığı stok yenilemeleriyle karşılaştırması",
    redditHead: ["İddia", "Veriler ne diyor"],
    claims: (x: RestockTimesView): { claim: string; answer: ReactNode }[] => {
      const { t, w, tracked, recent } = x;
      return [
        { claim: "«Mağazalar gece yarısından sonra stok yeniliyor: saat 03:00'te bakın.»", answer: t.n > 0 ? <>Stok yenilemelerinin {payi(hourShare(t.byHour, 0, 6))} yerel saatle {between(0, 6)}, {payi(w.share)} ise {between(w.from, w.to)} geldi.</> : "Bunu sınayabileceğimiz kayıtlı bir stok yenilemesi henüz yok." },
        { claim: "«Apple haftada yalnızca bir gün stok yeniliyor.»", answer: t.n > 0 ? (t.peakWeekday != null ? <>Şimdilik en yoğun gün {wd(t.peakWeekday)} ({rtN(t.n)} stok yenilemesinin {si(t.byWeekday[t.peakWeekday])}), ama {rtN(tracked)} günün {sinde(t.days)} stok yenilemesi oldu.</> : <>Takip ettiğimiz {rtN(tracked)} günün {sinde(t.days)} stok yenilemesi oldu{t.days === tracked ? "; boş geçen gün yok" : ""}; en yoğun gün, veriler {WEEKDAY_MIN_SPAN} günü kapsadığında belirtilir.</>) : "Bunu sınayabileceğimiz kayıtlı bir stok yenilemesi henüz yok." },
        { claim: "«Mağazayı arayıp kamyonun ne zaman geleceğini sorun.»", answer: "Apple stok yenileme takvimi yayımlamıyor; apple.com'a düşen şey, çevrimiçi olarak açılan teslim alma stokudur ve mağaza bunu herkesle aynı anda görür." },
        { claim: "«Kullanılamıyor yazıyorsa temelli tükenmiştir.»", answer: recent.restocks > 0 ? <>Son 24 saatte {rtN(recent.stores)} mağazadaki {confirmed(recent.restocks)} bunun tersini söylüyor; hepsi dakikalar içinde yeniden «kullanılamıyor» oldu.</> : t.n > 0 ? <>{beri(t.since)} {confirmed(t.n)} bunun tersini söylüyor; hepsi dakikalar içinde yeniden «kullanılamıyor» oldu.</> : "Bunu sınayabileceğimiz bir veri henüz yok." },
      ];
    },
    redditKeys: (): Point[] => [
      { text: <>Söylenti, <b className="text-ink">veri olmadığında</b> başvurulan şeydir; bu sayfa verinin kendisi ve okuması ücretsiz</> },
      { text: <>Reddit&apos;in haklı olduğu konu: <b className="text-ink">ödeme ipuçları</b>; giriş yapılmış ve Apple Pay hazır olsun (<Link href="/how-to-grab-an-iphone-duo-restock">bizim 20 saniyelik sürümümüz, İngilizce</Link>)</> },
    ],

    methodLead: <b>Bir stok yenilemesini, apple.com bir yapılandırmayı daha önce listelenmediği bir mağazada Mağaza İçinde Teslim Alma için listelediğinde ve bu, birbiriyle uyuşan iki kontrolle doğrulandığında sayıyoruz.</b>,
    methodKeys: (x: RestockTimesView): Point[] => [
      { text: <>{rtDaki(x)} {x.one ? "Apple Store" : "tüm Apple Store'lar"} <b className="text-ink">{SPEED.checkSec} saniyede bir</b>; bildirim kurulu mağazalar <b className="text-ink">{SPEED.fastSec} saniyede bir</b></> },
      { text: <>Diğer takip siteleri kendi sitelerinde <b className="text-ink">5 saniye ile 15 dakika arasında</b> aralıklar belirtiyor; bunları ölçmedik, bu yüzden yalnızca beyan edilenleri karşılaştırıyoruz</> },
      { text: <>İlk «mevcut» yanıtı, sayılmadan önce <b className="text-ink">yaklaşık bir saniye sonra</b> yeniden sorgulanır</> },
      { text: <>Kaybolan bir listeleme <b className="text-ink">bir sonraki turda</b> doğrulanır</> },
      { text: <>Bir mağazayı ilk kez görmemiz ya da başarısız olan veya zaman aşımına uğrayan bir istek: <b className="text-ink">hiçbir zaman</b> stok yenilemesi ya da «stokta yok» sayılmaz</>, no: true },
      { text: <>Saatler ve tarihler her mağazanın <b className="text-ink">yerel saatiyle</b>; «dalgalar» = farklı saat dilimlerinde aynı yarım saat</> },
      { text: <>Diğer takip sitelerinin raporları{x.t.reports.length ? ` (${x.reportNames.join(", ")})` : ""}: kendi işaretli satırlarında, <b className="text-ink">hiçbir zaman toplamda değil</b></> },
      { text: <>Yaklaşık beş dakikada bir güncellenir; <Link href={x.logHref}>stok yenileme kaydının</Link> kendisi ise canlıdır</>, step: true },
    ],
    quote: "Bu rakamları, bu sayfaya bağlantı vererek alıntılayabilirsiniz; PickupChecker bağımsızdır, Apple ile bir bağlantısı yoktur ve herkesin apple.com'da görebildiği aynı teslim alma uygunluğunu okur; yalnızca çok daha sık.",
    alertIn: (x: RestockTimesView) => <>{x.one ? "" : `${rtDa(x)} `}iPhone Duo bildirimi kurun</>,

    related: "iPhone Duo hakkındaki diğer sorular",
    sameData: "Aynı verilerle yanıtlandı",
    questions: {
      sellOut: "Bir stok yenilemesi ne kadar sürede tükeniyor?",
      alerts: "Haber almanın en hızlı yolu",
      howToGet: "Gerçekten bir tane nasıl alınır",
      whichConfig: "En çok hangi yapılandırma stoklara giriyor",
      nearMe: "Yakınımda şu an stokta olan mağazalar",
      unavailable: "«Kullanılamıyor» ne anlama geliyor",
    },
    otherCountries: (us: boolean): string => (us ? "Diğer ülkeler için aynı sayfa" : "Diğer ülkeler"),
    place: {
      byCity: "Şehirlere göre",
      storesLive: (x: RestockTimesView) => `${rtDaki(x)} Apple Store'lar, canlı`,
      countryPage: (c: Country) => `${ulkede(c.cc)} iPhone Duo stok yenileme saatleri`,
      sourcesWhere: (x: RestockTimesView) => (x.stores === 1 ? `${rtDaki(x)} Apple Store` : `${rtDaki(x)} ${rtN(x.stores)} Apple Store`),
    },
    faqTitle: "Sorular",
  },
};
