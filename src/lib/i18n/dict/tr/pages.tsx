/**
 * Turkish (Türkiye): pages — the home board and the region, city and store pages of /tr-tr/… Place names arrive in
 * Turkish. Labels handed to the restock modules read "İstanbul'da" / "Apple Akasya'da" / "burada". A name takes
 * its suffix through ./words (da, daki) or stands before a word that needs none ("… mağazasında", "… dışındaki").
 */
import type { Dict } from "../en";
import { COUNTRIES, type CountryCode } from "@/lib/apple/countries";
import { n, apples, da, daki, magaza, noun, sehir, ulke, ulkede, ulkedeki, yenileme } from "./words";

const CHECK_NOTE = "15 saniyede bir; bildirim varsa 5 saniyede bir";

/** A region noun in the plural, by vowel harmony: "iller", "eyaletler", "kantonlar". */
const ler = (word: string): string => `${word}${/[aıou][^aeıioöuü]*$/.test(word) ? "lar" : "ler"}`;
/** A bare store name with its brand: "Bağdat Caddesi" alone reads as the street. */
const appleOf = (name: string): string => (/^apple\b/i.test(name) ? name : `Apple ${name}`);
/** "Türkiye'deki Apple Store" / "Türkiye'deki 3 Apple Store": where the live data comes from. */
const storesOfCountry = (k: number, cc: CountryCode): string => (k === 1 ? `${ulkedeki(cc)} Apple Store` : `${ulkedeki(cc)} ${apples(k)}`);
/** The currency prices are in, as Turkish says it. */
const currencyWord = (cc: CountryCode): string => {
  const cur = COUNTRIES[cc].currency;
  return cur === "TRY" ? "Türk lirası" : cur === "EUR" ? "euro" : cur;
};

export const pages: Dict["pages"] = {
  common: {
    checkNote: CHECK_NOTE,
    appleStores: "Apple Store'lar",
    showOnMap: "Haritada gösterin",
    restockLogs: "Stok yenileme kayıtları",
    fullLog: "Kaydın tamamı →",
    restocksBy: "Yapılandırmaya göre stok yenilemeleri",
    lastDays: (days: number) => `Son ${n(days)} gün, gün gün`,
    nearbyCities: "Apple Store bulunan yakın şehirler",
    neighboringStates: "Komşu eyaletler",
    acrossStateLine: "Eyalet sınırının ötesinde",
    allUsRestocks: "ABD'deki tüm stok yenilemeleri",
    allRestocksIn: (cc: CountryCode) => `${ulkedeki(cc)} tüm stok yenilemeleri`,
    regionRestocks: (place: string) => `${place} stok yenilemeleri`,
    onTheMap: (place: string) => `Haritada ${place}`,
    allOf: (place: string) => `Tüm ${place}`,
    allOfArrow: (place: string) => `Tüm ${place} →`,
    storeAndCity: (store: string, city: string) => `${store} · ${city}`,
    appleStorePage: (store: string) => `Apple: ${store} mağaza sayfası`,
    sourcesWhere: (k: number, cc: CountryCode) => storesOfCountry(k, cc),
    inPlace: (place: string) => da(place),
    atPlace: (place: string) => da(place),
    here: "burada",
    storesWithIt: "stoku olan mağaza",
    whenRestock: (place: string) => `${daki(place)} mağazalar stoklarını ne zaman yeniliyor?`,
    /** The Duo-only clock on place pages (2026-11-08). */
    whenDuoRestocks: (place: string) => `${da(place)} iPhone Duo stokları ne zaman yenileniyor?`,
    howFast: (place: string) => `${da(place)} yenilenen stoklar ne kadar sürede tükeniyor?`,
    latestIn: (place: string) => `${daki(place)} son stok yenilemeleri`,
    noneIn: (place: string) => `${da(place)} henüz kaydedilmiş bir stok yenilemesi yok.`,
    faqTitle: (place: string) => `${daki(place)} Apple Store'lar: sık sorulan sorular`,
    itemList: (place: string) => `${daki(place)} Apple Store'lar`,
    alertIn: (place: string) => `${da(place)} bana haber ver`,
    panelPick: (place: string) => `iPhone'ları seçin ve ${da(place)} gidebileceğiniz mağazaları işaretleyin`,
    matrixH2: "Mağazaya ve modele göre stok",
    matrixHint: "Model bazında: şu anda stokta / takip edilen.",
    matrixLabel: "Mağazaya göre stok",
    cityPage: "Şehir sayfası →",
    storePage: "Mağaza sayfası →",
    since: "2 Kasım 2026",
  },
  home: {
    storesWith: (short: string) => `${short} bulunan mağaza`,
    restocks24: "stok yenilemesi (24 sa)",
    week: (k: number) => ` · 7 günde ${n(k)}`,
    lastCheck: "son kontrol",
    more: (k: number) => `+${n(k)} tane daha`,
    latest: (short: string) => `Son ${short} stok yenilemeleri`,
    none: (short: string) => `Henüz ${short} stok yenilemesi yok.`,
    allRestocks: "Tüm stok yenilemeleri",
    modelMap: (short: string) => `${short} haritası`,
    buy: "apple.com'dan satın alın",
    liveStock: (short: string) => `Canlı ${short} stoku`,
    live: "Canlı",
    alsoTracking: "Şunları da takip ediyoruz:",
    liveMap: "Canlı harita",
    allStores: "Tüm mağazalar",
    questions: "Sorular",
  },
  region: {
    counts: (stores: number, cities: number) => `${magaza(stores)} · ${sehir(cities)} · ${CHECK_NOTE} kontrol edilir`,
    nearbyOutside: (place: string) => `${place} dışındaki en yakın Apple Store'lar`,
    nearbyHint: (place: string) => `Mesafe, ${daki(place)} mağazaların merkez noktasından ölçülür.`,
    beyond: (place: string) => `${place} ve ötesi`,
    everyStore: (place: string) => `${daki(place)} tüm mağazalar`,
    nearestRegions: (cc: CountryCode) => `${ulkedeki(cc)} en yakın ${ler(noun(COUNTRIES[cc]))}`,
  },
  city: {
    counts: (stores: number) => `${magaza(stores)} · ${CHECK_NOTE} kontrol edilir`,
    storeHeading: (name: string) => `Apple ${name}`,
    details: "Mağaza bilgileri",
    outside: (place: string) => `${place} dışındaki en yakın mağazalar`,
    outsideRegion: (region: string) => `${region} dışındaki en yakın mağazalar`,
    around: (place: string) => `${place} çevresi`,
    otherCities: (region: string) => `${daki(region)} diğer şehirler`,
  },
  store: {
    description: (a: { place: string; street: string; city: string; where: string; duo: number; pro: number; pm: number }) => [
      `${a.place} (${a.street}, ${a.city}): şu anda mağazadan teslim alınabilen iPhone Duo (${n(a.duo)}), 18 Pro (${n(a.pro)}) ve Pro Max (${n(a.pm)}) yapılandırmaları; çalışma saatleri ve stok yenilemeleri.`,
      `${a.place}, ${a.where}: mağazadan teslim için canlı stok (Duo ${n(a.duo)}, 18 Pro ${n(a.pro)}, Pro Max ${n(a.pm)}); bugünkü çalışma saatleri ve stok yenilemeleri.`,
      `${a.place}, ${a.city}: canlı stok (Duo ${n(a.duo)}, 18 Pro ${n(a.pro)}, Pro Max ${n(a.pm)}), çalışma saatleri ve stok yenilemeleri.`,
    ],
    where: (city: string, cc: CountryCode) => `${city}, ${ulke(cc)}`,
    taxQ: (place: string) => `${place} mağazasında iPhone Duo vergiler dahil ne kadar?`,
    pickupQ: (place: string) => `apple.com siparişimi ${place} mağazasından teslim alabilir miyim?`,
    pickupA: (place: string) => `Evet. Ödeme adımında «Mağaza İçinde Teslim Alma» seçeneğini ve ${place} mağazasını seçin, Apple'ın siparişinizin hazır olduğunu bildirmesini bekleyin; yanınızda sipariş numaranızı, resmî makamlarca verilmiş fotoğraflı bir kimlik belgesini ve QR kodunu ya da Cüzdan kartını getirin. Ekran görüntüleri kabul edilmez.`,
    storeWord: (name: string) => (/^apple\b/i.test(name) ? name.replace(/^apple\s*/i, "Apple Store ") : `Apple Store ${name}`),
    hoursH2: (storeWord: string) => `${storeWord}: çalışma saatleri, adres ve teslim alma`,
    hoursLead: (place: string, address: string, phone: string | undefined, today: string, week: string) => `${place} adresi: ${address}${phone ? ` (tel. ${phone})` : ""}. Bugünkü çalışma saatleri: ${today}; haftanın tamamı: ${week}.`,
    pickupRules: (helpUrl: string) => [
      `**Apple'ın siparişinizin hazır olduğunu bildirmesini bekleyin**, ardından mağazaya gidin ([Apple'ın teslim alma kuralları](${helpUrl}))`,
      "**Yanınızda getirin:** sipariş numarası · resmî makamlarca verilmiş fotoğraflı kimlik belgesi · QR kodu veya Cüzdan kartı",
      "**Kabul edilmez:** kodun ekran görüntüsü",
      "**Siparişi başka biri mi teslim alacak?** Yalnızca ödeme sırasında belirttiğiniz kişi",
    ],
    directions: (place: string, dirUrl: string, appleUrl?: string) => `[${place} için yol tarifi](${dirUrl})${appleUrl ? ` · [Apple'ın bu mağaza için sayfası](${appleUrl})` : ""}`,
    onlyH2: (where: string, place: string) => `Apple Store ${where}: tek mağaza ${place}`,
    onlyInCountry: (place: string, cc: CountryCode) => `${place}, ${ulkedeki(cc)} tek Apple Store; bu yüzden ${ulkede(cc)} mağazadan teslim alınan her sipariş buradan geçer. Bir yapılandırma listelendiğinde deneyebileceğiniz ikinci bir mağaza yoktur: o yapılandırma için kuracağınız bir bildirim, stratejinin tamamıdır.`,
    onlyInCity: (city: string, place: string, backups: string) => `${da(city)} tek bir Apple Store var: ${place}.${backups ? ` Sonraki en yakın mağazalar: ${backups}.` : ""}`,
    backup: (apple: string, city: string, dist: string) => `${apple} (${city}, ${dist})`,
    onlyBlockCountry: (place: string) => `Bir bildirim, bir mağazayı ve tam olarak bir yapılandırmayı kapsar; ${place} o yapılandırmayı mağazadan teslim alınabilir olarak listeledikten saniyeler sonra anlık bildirim gelir.`,
    onlyBlock: (place: string) => `${place} mağazasında istediğiniz yapılandırma yoksa, bunlar da takip etmeye değer alternatiflerdir: bir bildirim, bir mağazayı ve tam olarak bir yapılandırmayı kapsar; anlık bildirim, mağaza o yapılandırmayı listeledikten saniyeler sonra gelir.`,
    // "8 yapılandırmadan 2": the count needs no suffix this way.
    intro: (a: { place: string; street: string; duo: number; duoOf: number; pro: number; proOf: number; pm: number; pmOf: number; peak: string | null }) => (
      <>{a.place} mağazasında{a.street ? ` (${a.street})` : ""} şu anda mağazadan teslim alınabilenler: iPhone Duo için <b className="text-ink">{n(a.duoOf)} yapılandırmadan {n(a.duo)}</b>, iPhone 18 Pro için <b className="text-ink">{n(a.proOf)} yapılandırmadan {n(a.pro)}</b>, iPhone 18 Pro Max için <b className="text-ink">{n(a.pmOf)} yapılandırmadan {n(a.pm)}</b>.{a.peak ? <> Burada stoklar genellikle yerel saatle <b className="text-ink">{a.peak}</b> civarında yenileniyor.</> : null}</>
    ),
    restocks30: (k: number) => `${yenileme(k)} · son 30 gün`,
    lookupOff: "Apple şu anda bu mağaza için mağazadan teslim alma sorgusu sunmuyor. 30 dakikada bir yeniden soruyor, Apple yanıt verir vermez mağazanın stokunu gösteriyoruz.",
    // Followed by the ticking "7 sn önce".
    checked: "Son kontrol:",
    alertHere: (short: string) => `Burada ${short} için bana haber ver`,
    panel: (name: string) => `${appleOf(name)} için: iPhone'ları seçin, bu mağazayı ve yakındaki mağazaları işaretleyin`,
    configsInStock: "stokta olan yapılandırma",
    stockNowH2: "Şu anki mağazadan teslim alma stoku",
    whenRestock: (name: string) => `${appleOf(name)} stoklarını ne zaman yeniliyor?`,
    whenDuoRestocks: (name: string) => `${appleOf(name)} mağazasında iPhone Duo stokları ne zaman yenileniyor?`,
    howFast: (name: string) => `${appleOf(name)} mağazasında yenilenen stoklar ne kadar sürede tükeniyor?`,
    history: "Stok yenileme geçmişi",
    historyEmpty: "Burada henüz kaydedilmiş bir stok yenilemesi veya tükenme yok.",
    nearby: "Yakındaki mağazalar",
    elsewhereIn: (region: string) => `${daki(region)} diğer mağazalar`,
    faqTitle: (place: string) => `${place}: sık sorulan sorular`,
    applePage: (place: string) => `Apple: ${place} mağaza sayfası (çalışma saatleri, etkinlikler)`,
    sourcesWhere: (k: number, cc: CountryCode) => storesOfCountry(k, cc),
    around: (place: string) => `${place} çevresi`,
    otherInCity: (city: string) => `${daki(city)} diğer Apple Store'lar`,
    cityPage: (city: string) => `${city} sayfası`,
    moreIn: (region: string) => `${da(region)} daha fazla Apple Store`,
    everyIn: (cc: CountryCode) => `${ulkedeki(cc)} tüm Apple Store'lar`,
    allIn: (cc: CountryCode) => `${ulkedeki(cc)} tüm Apple Store'lar`,
    countryHome: (cc: CountryCode) => `Ana sayfa: ${ulke(cc)}`,
    footnote: "Stok durumu, son kontrol itibarıyla apple.com'da Mağaza İçinde Teslim Alma için gösterildiği şekildedir.",
    footnoteIntl: (cc: CountryCode) => ` Fiyatlar ${currencyWord(cc)} cinsinden, mesafeler kilometre cinsindendir. Bağımsız bir sitedir: Apple'a veya herhangi bir satıcıya ait değildir.`,
  },
};
