/**
 * Turkish (Türkiye): modules — the restock, store and stock modules. `label` arrives in the locative
 * ("İstanbul'da", "Apple Akasya'da", "burada") and opens the clause it belongs to; numbers raw (formatted here),
 * durations and times formatted. Counted nouns stay singular ("3 mağaza"); "k of n" reads "n mağazanın k'sinde",
 * the figure's suffix following how it is read. Passed-in nodes (links, live times) never take a suffix.
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import { n, cap, yenileme, gun, magaza, kez, da, dan, daki, suffix } from "./words";

/** "3 tükenme": sell-outs. */
const tukenme = (x: number) => `${n(x)} tükenme`;
/** "16 yapılandırma". */
const configs = (x: number) => `${n(x)} yapılandırma`;
const CHECK_NOTE = "15 saniyede bir; bildirim varsa 5 saniyede bir";
/** "12 bildirim". */
const bildirim = (x: number) => `${n(x)} bildirim`;

/** "İstanbul'da" → "İstanbul'daki" in front of a noun ("İstanbul'daki 3 Apple Store"); "burada" → "buradaki". */
const ki = (label: string) => (/[dt][ae]$/.test(label) ? `${label}ki` : label);
/**
 * The possessive a written figure takes, by how it is read: "2" → "si", "3" → "ü", "6" → "sı", "%58" → "i"
 * (a round thousand reads "bin", a round million "milyon").
 */
function possSuffix(figure: string): string {
  if (/\.000\.000$/.test(figure)) return "u";
  if (/\.000$/.test(figure)) return "i";
  return suffix(figure, "acc").replace(/^y/, "s");
}
/** "3'ü", "2'si", "%58'i": that many of a group, as a subject ("16 yapılandırmadan 3'ü"). */
const nOf = (figure: string | number): string => { const f = typeof figure === "number" ? n(figure) : figure; return `${f}'${possSuffix(f)}`; };
/** "2'sinde", "3'ünde", "6'sında"; none: "hiçbirinde" (at k of a group: "3 mağazanın 2'sinde"). */
function atNOf(x: number): string {
  if (x === 0) return "hiçbirinde";
  const p = possSuffix(n(x));
  return `${n(x)}'${p}nd${/[aıou]$/.test(p) ? "a" : "e"}`;
}
/** "16 yapılandırmadan 3'ü stokta" / "16 yapılandırmanın hiçbiri stokta değil". */
const configsInStock = (k: number, total: number, now = ""): string => (k === 0 ? `${configs(total)}nın hiçbiri ${now}stokta değil` : `${configs(total)}dan ${nOf(k)} ${now}stokta`);

export const modules: Dict["modules"] = {
  daily: {
    empty: (label: string, days: number) => `Son ${n(days)} günde ${label} hiçbir stok yenilemesi veya tükenme kaydedilmedi: grafik ilk kayıtla birlikte dolmaya başlar.`,
    summary: (restocks: number, soldouts: number, label: string, days: number, activeDays: number) =>
      `Son ${n(days)} günde ${label} ${yenileme(restocks)} ve ${tukenme(soldouts)} kaydedildi (${activeDays === 1 ? "tek bir günde" : `${n(activeDays)} farklı günde`}).`,
    busiest: (day: string, restocks: number) => <> En yoğun gün {yenileme(restocks)} ile <b className="text-ink">{day}</b> oldu.</>,
    barAria: (day: string, restocks: number, soldouts: number) => `${day}: ${yenileme(restocks)}, ${tukenme(soldouts)}`,
    barTitle: (day: string, restocks: number, soldouts: number) => `${day}: ${yenileme(restocks)} · ${tukenme(soldouts)}`,
    legendRestocks: "stok yenilemeleri",
    legendSoldouts: "tükenmeler",
  },

  last24: {
    title: (label: string) => `${cap(label)} son 24 saatte iPhone Duo stok yenilemeleri`,
    asOf: (when: string) => `${when} itibarıyla`,
    localTime: (when: string) => `yerel saatle ${when}`,
    anAppleStore: "bir Apple Store",
    unknown: "Son 24 saatin sayımı şu anda okunamadı; bu sayfadaki canlı stok ve stok yenileme kaydı bundan etkilenmez.",
    none: (label: string, asOf: string) => <><b className="text-ink">Son 24 saatte {label} iPhone Duo stok yenilemesi olmadı</b> ({asOf} itibarıyla).</>,
    some: (o: { restocks: number; one: boolean; label: string; withStores: number; allStores: number; config: string; store: ReactNode | null; when: string }) => (
      <>Son 24 saatte iPhone Duo <b className="text-ink">{o.one ? o.label : `${ki(o.label)} ${n(o.allStores)} Apple Store'un ${atNOf(o.withStores)}`} {kez(o.restocks)}</b> yeniden stoka girdi; sonuncusu: <b className="text-ink">{o.config}</b>{o.store != null && <> ({o.store})</>}, yerel saatle {o.when}.</>
    ),
    tileRestocks: "doğrulanmış stok yenilemesi · 24 saat",
    tileConfigsBack: "yeniden stoka giren yapılandırma",
    tileStores: (cfgs: number, allConfigs: number) => `stok yenilemesi olan mağaza${cfgs ? ` · ${configs(allConfigs)}dan ${nOf(cfgs)}` : ""}`,
    tileLatest: (config: string, store: string | null) => <>sonuncusu · {config}{store != null && <> · {store}</>}</>,
    tileBefore: (config: string, store: string | null, day: string) => <>bir önceki · {config}{store != null && <> · {store}</>} · {day}</>,
    tileNoEarlier: "daha önce kayıtlı stok yenilemesi yok",
    caption: (label: string, asOf: string) => `Her iPhone Duo yapılandırmasının ${label} doğrulanmış stok yenilemeleri, son 24 saat, ${asOf} itibarıyla`,
    thConfig: "Yapılandırma",
    thRestocks: "Stok yenilemesi",
    thStores: "Mağaza",
    thLast: "Son stok yenilemesi (yerel saat)",
    thNow: "Şu anda stokta",
    ofStores: (k: number, total: number) => `${n(k)}/${n(total)}`,
    noneIn24: "24 saatte yok",
    yes: "evet",
    no: "hayır",
    countedTitle: "Stok yenilemeleri nasıl sayılır",
    counted: "Bunlar PickupChecker'ın apple.com'daki mağazadan teslim alma durumuna dair kendi kontrolleridir: her mağaza 15 saniyede bir, bildirim kurulu mağazalar 5 saniyede bir. Bir stok yenilemesi yalnızca iki kontrol aynı sonucu verdiğinde kaydedilir; bir mağazayı ilk kez gördüğümüz an sayılmaz ve diğer takip sitelerinin verileri asla karıştırılmaz.",
    alert: (label: string | null) => `${label != null ? `${cap(label)} bana haber ver` : "Bana haber ver"} → bir sonraki, saniyeler içinde`,
  },

  clock: {
    none: (label: string, days: number) => `Son ${n(days)} günde ${label} henüz kaydedilmiş stok yenilemesi yok.`,
    thin: (total: number, label: string, days: number, dates: number | null) =>
      `Son ${n(days)} günde ${label} ${yenileme(total)}${dates != null ? ` (${gun(dates)}de)` : ""}: bir düzenden söz etmek için henüz çok az.`,
    pattern: (total: number, label: string, days: number, hour: string, day: string | null) => (
      <>Son {n(days)} günde {label} {yenileme(total)}. Çoğu yerel saatle <b className="text-ink">{hour}</b> civarında geliyor{day ? <>; en yoğun gün <b className="text-ink">{day}</b></> : null}.</>
    ),
    byHour: (zone: string) => `Saate göre · ${zone}`,
    byWeekday: "Haftanın gününe göre",
    barReported: (k: number) => ` (+${n(k)}, diğer takip sitelerine göre)`,
    barReportedTitle: (bar: string, k: number) => `${bar}: diğer takip sitelerine göre ${n(k)}`,
    legendOurs: "PickupChecker'ın doğruladıkları",
  },

  feed: {
    empty: "Henüz kaydedilmiş stok yenilemesi yok.",
    available: "Stokta",
    soldOut: "Tükendi",
    soldOutAt: (time: ReactNode) => <>{time} tükendi</>,
    since: (time: ReactNode) => <>{time} itibarıyla</>,
    restockedAt: (time: ReactNode) => <>{time} stoka girdi</>,
    mapAria: (store: string) => `${store} mağazasını haritada göster`,
    map: "Harita",
    buyAria: (model: string, config: string) => `${model} ${config} ürününü apple.com'da satın al`,
    buy: "apple.com'da satın al",
  },

  byConfig: {
    empty: (label: string, days: number) => `Son ${n(days)} günde ${label} hiçbir yapılandırma yeniden stoka girmedi; bu yüzden henüz bir sıralama yok.`,
    intro: (label: string, days: number) => `Son ${n(days)} günde ${label} yeniden stoka giren yapılandırmalar, en sık olandan en seyrek olana.`,
    times: (k: number) => `${n(k)}×`,
    alert: "Bana haber ver",
  },

  sellout: {
    typical: (label: string, band: string) => `${cap(label)} tipik bir iPhone Duo stok yenilemesi yaklaşık ${band} içinde tükendi.`,
    half: (label: string, duration: string) => `${cap(label)} stok yenilemelerinin yarısı ${duration} içinde tükendi.`,
    none: (label: string, days: number) => `Son ${n(days)} günde ${label} henüz hiçbir stok yenilemesi tükenmedi.`,
    whatDuo: "iPhone Duo",
    whatAll: "tüm iPhone'lar",
    definition: "Listelenme süresi, Apple'ın teslim alma sayfasının yapılandırmayı ne kadar süre mevcut gösterdiğidir ve iki kontrolümüzle sınırlanır; kaç telefon satıldığını ya da ne kadar hızlı olmanız gerektiğini göstermez.",
    tileHalf: (what: string) => <>yarısı bu sürede tükendi · {what}</>,
    tileWithin30: "30 sn içinde tükendi",
    tileWithin60: "1 dk içinde tükendi",
    tileFastest: (k: number, days: number) => <>en hızlısı · tükenen {yenileme(k)}, {n(days)} gün</>,
    caption: (days: number) => `iPhone modeline göre, son ${n(days)} gün`,
    thIphone: "iPhone",
    thSoldOut: "Tükenen",
    thHalf: "Yarısı bu sürede tükendi",
    thWithin30: "≤ 30 sn",
    thWithin60: "≤ 1 dk",
    thFastest: "En hızlısı",
    each: "Tek tek stok yenilemeleri",
    barNote: (full: string) => `çubuk = listede kaldığı saniye · tam dolu = ${full}`,
    stillListed: (duration: string) => `hâlâ listede · ${duration}`,
    approx: (r: string) => `≈ ${r}`,
    measuredTitle: "Nasıl ölçülüyor",
    measured: (estimated: boolean) =>
      `«45–60 sn içinde tükendi», yapılandırmanın onu ilk gördüğümüz andan 45 saniye sonraki kontrolümüzde hâlâ listede olduğu, 60 saniye sonraki kontrolde ise artık olmadığı anlamına gelir. Bildirim kurulu mağazalar 5 saniyede bir, diğer tüm mağazalar 15 saniyede bir kontrol edilir, dolayısıyla her aralığın genişliği de budur${estimated ? "; ≈ işareti, son kontrolü kaydetmeye başlamamızdan önceki stok yenilemelerini gösterir: bunlar 15 saniyelik turla sınırlanır" : ""}. Bir kontrolden kısa süren bir listeleme iki kontrol arasında gelip gidebilir; bu yüzden 30 saniye içinde tükenenlerin gerçek payı görünenden yüksektir.`,
  },

  configTable: {
    title: "Bu mağazadaki tüm yapılandırmalar",
    titleAt: (store: string) => `${daki(store)} tüm yapılandırmalar`,
    lookupOff: (hasRows: boolean) => `Apple şu anda bu mağaza için mağazadan teslim alma sorgusu sunmuyor${hasRows ? " (verdiği son yanıtlar aşağıda)" : ""}`,
    tracked: (k: number) => `${configs(k)} takip ediliyor`,
    firstSweep: "İlk tur sürüyor: durumlar bir dakika içinde görünür",
    inStock: (k: number, total: number) => configsInStock(k, total),
    available: "Stokta",
    unavailable: "Stokta yok",
    noLookup: "teslim alma sorgusu yok",
    notChecked: "henüz kontrol edilmedi",
    since: (ago: ReactNode) => <>{ago} stoka girdi</>,
    lastAvailable: (ago: ReactNode) => <>son kez {ago} stoktaydı</>,
    neverHere: "burada hiç stokta görülmedi",
    buy: "Satın al",
    alertAria: (model: string, config: string, store: string) => `${model} ${config} ${da(store)} stoka girince bana haber ver`,
    alert: "Bana haber ver →",
  },

  matrix: {
    store: "Mağaza",
    checked: "Kontrol edildi",
    cellTitle: (model: string, k: number, total: number) => `${model}: ${configsInStock(k, total)}`,
  },

  nearby: {
    duo: (short: string, k: number) => `${short} · ${n(k)}`,
    noDuo: (short: string) => `${short} yok`,
  },

  stockByModel: {
    availableNow: (k: number, total: number) => configsInStock(k, total, "şu anda "),
    noneNow: (total: number) => configsInStock(0, total, "şu anda "),
    lookupOff: "Apple şu anda burada teslim alma sorgusu sunmuyor",
    notChecked: "henüz kontrol edilmedi",
    more: (k: number) => `+${n(k)}`,
    checked: (ago: ReactNode) => <>{ago} kontrol edildi</>,
    alert: "Bana haber ver →",
  },

  storeBlock: {
    checked: (ago: ReactNode) => <>{ago} kontrol edildi · {CHECK_NOTE}</>,
    map: "Haritada göster",
    alert: "Burada bana haber ver",
    alsoIn: (region: string) => `${da(region)} ayrıca`,
    acrossLine: "Eyalet sınırının ötesindeki en yakın mağazalar",
    elsewhere: "Başka yerlerdeki en yakın mağazalar",
  },

  hours: {
    title: "Çalışma saatleri",
    local: (zone: string) => `Yerel saat · ${zone}`,
    today: (hours: string, week: string) => ` · bugün ${hours} · ${week}`,
    directions: "Yol tarifi",
    applePage: "apple.com'daki mağaza sayfası",
    liveMap: "Canlı harita",
    storePage: "Mağaza sayfası",
    closed: "Kapalı",
    everyDay: (hours: string) => `Her gün ${hours}`,
    // "kapanış 22:00": the time stays bare, so it takes no suffix.
    openNow: (closes: string) => `Şu anda açık · kapanış ${closes}`,
    opensAt: (opens: string) => `Açılış ${opens}`,
    closedToday: (next: string | null) => (next ? `Bugün kapalı · açılış ${next}` : "Bugün kapalı"),
    closedNow: (next: string | null) => (next ? `Şu anda kapalı · açılış ${next}` : "Şu anda kapalı"),
    nextOpen: (day: string | null, time: string) => `${day ?? "yarın"} ${time}`,
  },

  liveStats: {
    inStock: "Şu anda stokta",
    storesWith: "Stoklu mağaza",
    lastCheck: "Son kontrol",
    none: "—",
  },

  board: {
    summary: (k: number, stores: number, short: string) => (k === 0 ? `${magaza(stores)}nın hiçbirinde ${short} stokta değil` : `${magaza(stores)}nın ${atNOf(k)} ${short} stokta`),
    lastCheck: (ago: ReactNode) => <>Son kontrol {ago}</>,
    firstSweep: "İlk tur sürüyor.",
    noneListed: (model: string, storage: string | null, color: string | null) => `Şu anda hiçbir mağazada ${model}${storage ? ` ${storage}` : ""}${color ? ` ${color}` : ""} yok.`,
    more: (k: number) => `+${n(k)}`,
    seen: (ago: ReactNode) => <>{ago} görüldü</>,
    loading: "Stok yükleniyor",
  },
  duoNow: {
    eyebrow: (label) => `Şu anda ${label} iPhone Duo`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {`${ki(o.label)} Apple Store'da mağazadan teslim alınabilir iPhone Duo yok.`}</>
      : <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {`${ki(o.label)} ${n(o.n)} Apple Store'un hiçbirinde mağazadan teslim alınabilir iPhone Duo yok.`}</>),
    notNowOne: (o) => <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {da(o.name)} mağazadan teslim alınabilir hiçbir iPhone Duo yapılandırması yok.</>,
    inStock: (o) => <><b className="text-ink">{o.stamp} itibarıyla stokta</b>: {`${ki(o.label)} ${n(o.n)} Apple Store'un ${atNOf(o.k)} mağazadan teslim alınabilir iPhone Duo var`} — {o.list}.</>,
    inStockOne: (o) => <><b className="text-ink">{o.stamp} itibarıyla stokta</b>: {da(o.name)} {n(o.total)} iPhone Duo yapılandırmasından {nOf(o.k)} mağazadan teslim alınabilir — {o.list}.</>,
    storeItem: (store, cfgs, ago) => <>{store} ({configs(cfgs)}{ago ? `, ${ago} listelendi` : ""})</>,
    configItem: (config, ago) => <>{config}{ago ? ` (${ago} listelendi)` : ""}</>,
    lastIn: (o) => <>Son kez stokta: <b className="text-ink">{o.config}</b>{o.store != null && <> · {o.store}</>}, {o.when}{o.lasted ? <> ({o.lasted})</> : null}.</>,
    neverYet: (label, since) => `Takibin başladığı ${since} tarihinden bu yana ${label} doğrulanmış iPhone Duo stok yenilemesi yok.`,
    // Counts that may be zero stay bare numbers ("0 mağazada"), so no figure needs a suffix or a negative verb.
    others: (o) => (o.one
      ? `Burada iPhone 18 Pro için ${configs(o.configs)}dan ${configs(o.pro)} stokta; 18 Pro Max için ${n(o.max)}.`
      : `Bu mağazalar içinde iPhone 18 Pro ${magaza(o.pro)}da, 18 Pro Max ${magaza(o.max)}da stokta.`),
    evidence: (o) => (o.one
      ? (o.fresh > 0
        ? <>{o.stamp} itibarıyla: {o.name} son bir dakika içinde kontrolümüze yanıt verdi.</>
        : <>{o.stamp} itibarıyla: son bir dakika içinde {dan(o.name)} yanıt yok — durum bilinmiyor, stokta yok sayılmaz.</>)
      : <>{o.stamp} itibarıyla: {o.fresh === 0 ? `${magaza(o.total)}nın hiçbiri son bir dakika içinde yanıt vermedi` : `${magaza(o.total)}nın ${nOf(o.fresh)} son bir dakika içinde yanıt verdi`}{o.stale > 0 ? `; ${magaza(o.stale)}dan güncel yanıt yok — durum bilinmiyor, stokta yok sayılmaz` : ""}.</>),
    evidenceNone: (o) => (o.one
      ? `${o.name} henüz hiçbir kontrole yanıt vermedi — durum bilinmiyor, stokta yok sayılmaz.`
      : `${magaza(o.total)}nın hiçbiri henüz bir kontrole yanıt vermedi — durum bilinmiyor, hiçbiri stokta yok sayılmaz.`),
    howCounted: (o) => {
      const base = "Bir stok yenilemesi yalnızca birbiriyle eşleşen iki yanıttan sonra sayılır (ilk görülmeler sayılmaz); listelenme süresi, yapılandırmayı hâlâ gören son kontrol ile artık görmeyen ilk kontrol arasında sınırlanır. Kontroller, bildirim kurulu mağazalarda 5 saniyede bir, tüm mağazalarda 15 saniyede bir olacak şekilde planlanmıştır";
      const lanes = [
        o.fast && `bildirim kurulu mağazalarda medyan ${o.fast.p50} (p95 ${o.fast.p95}, ${n(o.fast.n)} aralık${o.fast.slow ? "; planlanandan yavaş" : ""})`,
        o.round && `tam tur başına ${o.round.p50} (p95 ${o.round.p95}, ${n(o.round.n)} tur${o.round.slow ? "; planlanandan yavaş" : ""})`,
      ].filter(Boolean);
      if (lanes.length === 0 || !o.win) return `${base}.`;
      const win = o.win.days ? `son ${n(o.win.days)} günde` : o.win.hours && o.win.hours > 1 ? `son ${n(o.win.hours)} saatte` : "son bir saatte";
      return `${base}; ${win} ölçülen: ${lanes.join(" ve ")}.`;
    },
    howLink: "Nasıl ölçüyoruz →",
    sec: (x) => `${x} sn`,
    technique: "PickupChecker, her Apple Store için Apple'ın mağazadan teslim alma stok durumunu sorgular: üyelerin bildirim kurduğu mağazalarda 5 saniyede bir, tüm mağazalarda 15 saniyede bir. Bir stok yenilemesi yalnızca birbiriyle eşleşen iki yanıttan sonra sayılır (ilk görülmeler sayılmaz); listelenme süresi, yapılandırmayı hâlâ gören son kontrol ile artık görmeyen ilk kontrol arasında sınırlanır.",
    tShare: (range) => `stok yenilemelerinin ${range} arasındaki payı`,
    tBusiest: (count) => `en yoğun saat · ${yenileme(count)}`,
    tHalf: "medyan listelenme süresi",
    tSince: (date) => `${date} tarihinden bu yana doğrulanmış stok yenilemesi`,
    tToday: "bugün, şu ana kadar",
    mostOften: (config, k, total) => `en sık ${config} (${yenileme(total)}nden ${nOf(k)})`,
    /** US zone names only work in English: always "by local time" here, worded to open the hour range in fShare. */
    zone: (tz: string | null): string => {
      void tz;
      return "yerel saatle";
    },
    factsTitle: (label) => `Temel bilgiler: ${label} iPhone Duo`,
    fN: (o) => <>PickupChecker, {o.since} tarihinden bu yana {o.one ? o.label : o.stores === 1 ? `${ki(o.label)} Apple Store'da` : `${ki(o.label)} ${n(o.stores)} Apple Store'da`} <b className="text-ink">{n(o.n)}</b> iPhone Duo stok yenilemesi doğruladı ({o.days === 1 ? "tek bir günde" : `${n(o.days)} farklı günde`}).</>,
    fShare: (o) => <>{o.since} tarihinden bu yana {o.label} doğrulanan {n(o.n)} iPhone Duo stok yenilemesinin <b className="text-ink">{nOf(o.pct)}</b> {o.zone} {o.range} arasında geldi; en yoğun saat {o.busiest} oldu ({yenileme(o.busiestN)}).</>,
    fTooFew: (o) => `${cap(o.label)} ${o.days === 1 ? "tek bir günde" : `${gun(o.days)}de`} doğrulanmış ${n(o.n)} iPhone Duo stok yenilemesi, olağan bir saat söylemek için henüz çok az: PickupChecker, ${n(o.minDays)} farklı günde ${yenileme(o.min)} birikmesini bekler.`,
    fMedian: (o) => <>{cap(o.label)} bir iPhone Duo için Apple&apos;ın teslim alma sayfasında listede kalma süresinin medyanı (ortancası) <b className="text-ink">yaklaşık {o.median}</b> ({o.since} tarihinden bu yana ölçülen {n(o.n)} listeleme).</>,
    fTop: (o) => <>{cap(o.label)} en çok yeniden stoka giren iPhone Duo yapılandırması <b className="text-ink">{o.config}</b>: {o.since} tarihinden bu yana {yenileme(o.n)}nden {nOf(o.k)} ({o.pct}).</>,
    fToday: (o) => (o.n > 0
      ? <>PickupChecker bugün ({o.date}, yerel saat) şu ana kadar {o.label} <b className="text-ink">{n(o.n)}</b> iPhone Duo stok yenilemesi doğruladı.</>
      : <>PickupChecker bugün ({o.date}, yerel saat) {o.label} henüz hiçbir iPhone Duo stok yenilemesi doğrulamadı.</>),
    hourByHour: "Saat saat, mağaza mağaza →",
    lastThree: (k, label) => (k === 1 ? `${cap(ki(label))} son iPhone Duo stok yenilemesi` : `${cap(ki(label))} son ${n(k)} iPhone Duo stok yenilemesi`),
    secs: (x) => `${n(x)} sn`,
    mins: (x) => `${n(x)} dk`,
    listedRange: (low, high) => `${low}–${high} listede kaldı`,
    listedAbout: (x) => `yaklaşık ${x} listede kaldı`,
    stillListed: (x) => `hâlâ listede (${x})`,
    ago: (x) => `${x} önce`,
    alerts: (o) => (o.one
      ? `Son ${n(o.days)} günde PickupChecker, ${o.label} iPhone Duo stok yenilemeleri için üyelerine ${bildirim(o.sent)} gönderdi.`
      : `Son ${n(o.days)} günde PickupChecker, ${ki(o.label)} ${n(o.total)} Apple Store'un ${atNOf(o.stores)} gerçekleşen iPhone Duo stok yenilemeleri için üyelerine ${bildirim(o.sent)} gönderdi.`),
    alertMe: (label) => `${cap(label)} bana haber ver`,
    unknown: "Stok yenileme düzeni şu anda okunamadı; bu sayfadaki canlı stok bundan etkilenmez.",
    allModels: (o) => `Üç iPhone birlikte: ${gun(o.days)}de ${yenileme(o.n)}${o.peak ? `; çoğu ${o.peak} civarında` : ""}.`,
  },
  /**
   * GearNow: duoNow with the product as a parameter (Apple HomeView, Apple TV 4K, Mac Studio; the name begins with
   * "Apple" or "Mac"). `name` never takes a case suffix (its last sound varies: "4K", "HomeView", "Silver", "Studio",
   * "M5 Max"): it stands bare before a noun, "için", "var" or "yok". A version (a style and a finish; a Mac Studio's
   * chip, "M5 Max") is a "sürüm", which names neither colour nor chip; `config` follows a colon or stands in a list, so
   * it takes no suffix either. With `total` 1 the sentence names the product itself, never "1 sürümden 1'i".
   */
  gearNow: {
    eyebrow: (name, label) => `Şu anda ${label} ${name}`,
    notNow: (o) => (o.n === 1
      ? <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {`${ki(o.label)} Apple Store'da mağazadan teslim alınabilir ${o.name} yok.`}</>
      : <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {`${ki(o.label)} ${n(o.n)} Apple Store'un hiçbirinde mağazadan teslim alınabilir ${o.name} yok.`}</>),
    notNowOne: (o) => <><b className="text-ink">{o.stamp} itibarıyla stokta yok</b>: {da(o.store)} mağazadan teslim alınabilir {o.total > 1 ? `hiçbir ${o.name} sürümü` : o.name} yok.</>,
    inStock: (o) => <><b className="text-ink">{o.stamp} itibarıyla stokta</b>: {`${ki(o.label)} ${n(o.n)} Apple Store'un ${atNOf(o.k)} mağazadan teslim alınabilir ${o.name} var`} — {o.list}.</>,
    inStockOne: (o) => (o.total > 1
      ? <><b className="text-ink">{o.stamp} itibarıyla stokta</b>: {da(o.store)} {n(o.total)} {o.name} sürümünden {nOf(o.k)} mağazadan teslim alınabilir — {o.list}.</>
      : <><b className="text-ink">{o.stamp} itibarıyla stokta</b>: {da(o.store)} {o.name} mağazadan teslim alınabilir.</>),
    /** One in-stock store of the list: "Apple Akasya (6 sürümden 2'si)" when the page covers more than one version. */
    storeItem: (store, cfgs, total) => (total > 1 ? <>{store} ({n(total)} sürümden {nOf(cfgs)})</> : <>{store}</>),
    neverYet: (o) => `Takibin başladığı ${o.since} tarihinden bu yana ${o.label} doğrulanmış ${o.name} stok yenilemesi yok.`,
    factsTitle: (name, label) => `Temel bilgiler: ${label} ${name}`,
    fN: (o) => <>PickupChecker, {o.since} tarihinden bu yana {o.one ? o.label : o.stores === 1 ? `${ki(o.label)} Apple Store'da` : `${ki(o.label)} ${n(o.stores)} Apple Store'da`} <b className="text-ink">{n(o.n)}</b> {o.name} stok yenilemesi doğruladı ({o.days === 1 ? "tek bir günde" : `${n(o.days)} farklı günde`}).</>,
    fShare: (o) => <>{o.since} tarihinden bu yana {o.label} doğrulanan {n(o.n)} {o.name} stok yenilemesinin <b className="text-ink">{nOf(o.pct)}</b> {o.zone} {o.range} arasında geldi; en yoğun saat {o.busiest} oldu ({yenileme(o.busiestN)}).</>,
    fTooFew: (o) => `${cap(o.label)} ${o.days === 1 ? "tek bir günde" : `${gun(o.days)}de`} doğrulanmış ${n(o.n)} ${o.name} stok yenilemesi, olağan bir saat söylemek için henüz çok az: PickupChecker, ${n(o.minDays)} farklı günde ${yenileme(o.min)} birikmesini bekler.`,
    fMedian: (o) => <>{cap(o.label)} bir {o.name} için Apple&apos;ın teslim alma sayfasında listede kalma süresinin medyanı (ortancası) <b className="text-ink">yaklaşık {o.median}</b> ({o.since} tarihinden bu yana ölçülen {n(o.n)} listeleme).</>,
    fTop: (o) => <>{cap(o.label)} en çok yeniden stoka giren {o.name} sürümü <b className="text-ink">{o.config}</b>: {o.since} tarihinden bu yana {yenileme(o.n)}nden {nOf(o.k)} ({o.pct}).</>,
    fToday: (o) => (o.n > 0
      ? <>PickupChecker bugün ({o.date}, yerel saat) şu ana kadar {o.label} <b className="text-ink">{n(o.n)}</b> {o.name} stok yenilemesi doğruladı.</>
      : <>PickupChecker bugün ({o.date}, yerel saat) {o.label} henüz hiçbir {o.name} stok yenilemesi doğrulamadı.</>),
    /** `price` arrives formatted, `note` is the country's tax note; "için" keeps the product name bare. */
    fPrice: (o) => <>{o.name} için Apple&apos;ın fiyatı <b className="text-ink">{o.price}</b> ({o.note}); bu fiyat her Apple Store&apos;da ve apple.com&apos;da aynıdır.</>,
    lastThree: (k, name, label) => (k === 1 ? `${cap(ki(label))} son ${name} stok yenilemesi` : `${cap(ki(label))} son ${n(k)} ${name} stok yenilemesi`),
    /** Store pages: the heading over the store's address, hours and directions ("Apple Akasya'dan teslim alma"). */
    storeTitle: (store) => `${dan(store)} teslim alma: adres ve çalışma saatleri`,
  },
  /**
   * GearTimes: the restock-times page of the other products (Apple HomeView, Apple TV 4K, Mac Studio) in one place (country, region,
   * city): its title, question headings, table words, questions and link labels; the numbers arrive as gearNow's Key
   * facts. As in gearNow, `label` (locative) opens its clause and `name` never takes a case suffix: it is the nominative
   * subject ("Apple TV 4K ne zaman stoka giriyor?") or stands before a noun or "için". A version is a "sürüm". No check
   * interval, price or refund is stated here.
   */
  gearTimes: {
    title: (name, label) => `${cap(label)} ${name} ne zaman stoka giriyor? Saat saat`,
    titleShort: (name, label) => `${cap(label)} ${name} ne zaman stoka giriyor?`,
    h1: (name, label) => `${cap(label)} ${name} ne zaman stoka giriyor?`,
    crumb: "Stok yenileme saatleri",
    /** Meta description: `n` is 0 before the first confirmed restock; `pct` ("%58") and `range` only once a usual hour is known. */
    description: (o) => (o.n === 0
      ? `${o.since} tarihinden bu yana ${o.label} doğrulanmış ${o.name} stok yenilemesi henüz yok. Her stok yenilemesi, PickupChecker doğrular doğrulamaz burada saate, güne ve Apple Store'a göre görünür.`
      : o.pct && o.range
        ? `${o.since} tarihinden bu yana ${o.label} doğrulanan ${n(o.n)} ${o.name} stok yenilemesinin ${nOf(o.pct)} mağazanın yerel saatiyle ${o.range} arasında geldi. Saat saat, gün gün, mağaza mağaza.`
        : `${o.since} tarihinden bu yana ${o.label} ${o.days === 1 ? "tek bir günde" : `${n(o.days)} farklı günde`} doğrulanmış ${n(o.n)} ${o.name} stok yenilemesi: saate, güne ve Apple Store'a göre, PickupChecker'ın Apple'ın teslim alma sayfasındaki kendi kontrollerinden.`),
    /** `stamp` is a node: it takes no suffix. */
    updated: (stamp, since) => <>Güncelleme: {stamp} · {since} tarihinden bu yana takipte</>,
    /** Section headings: each is the question the section answers. */
    h2: {
      now: (name, label) => `${cap(label)} ${name} şu anda stokta mı?`,
      hours: (name, label) => `${cap(label)} ${name} günün hangi saatinde stoka giriyor?`,
      days: (name, label) => `${cap(label)} ${name} hangi günlerde stoka girdi?`,
      stores: (name, label) => `${cap(label)} ${name} en sık hangi Apple Store'larda stoka giriyor?`,
      places: (name, label) => `${cap(label)} ${name} en sık nerede stoka giriyor?`,
      versions: (name, label) => `${cap(label)} en sık hangi ${name} sürümü stoka giriyor?`,
      lasts: (name, label) => `${cap(label)} bir ${name} stok yenilemesi ne kadar süre listede kalıyor?`,
      elsewhere: (name) => `${name} başka yerlerde ne zaman stoka giriyor?`,
      otherVersions: (name) => `Her ${name} sürümü ne zaman stoka giriyor?`,
      more: (name) => `${name} için başka neler var?`,
    },
    nav: { now: "Şu anda", hours: "Günün saati", days: "Gün gün", stores: "Mağazaya göre", places: "Yere göre", versions: "Sürüme göre", lasts: "Listede kalma süresi", faq: "Sorular" },
    /** "5 günün 3'ünde"; with no such day the sentence turns negative ("5 günün hiçbirinde … olmadı"). */
    daysLead: (o) => (o.days === 0
      ? <>{o.since} tarihinden bu yana geçen <b className="text-ink">{n(o.tracked)} günün hiçbirinde</b> {o.label} doğrulanmış {o.name} stok yenilemesi olmadı.</>
      : <>{o.since} tarihinden bu yana geçen <b className="text-ink">{n(o.tracked)} günün {atNOf(o.days)}</b> {o.label} en az bir doğrulanmış {o.name} stok yenilemesi oldu.</>),
    /** `who` is a link (a store or a place): it follows a colon, so it takes no suffix. */
    most: (o) => <>{cap(o.label)} en çok doğrulanmış {o.name} stok yenilemesi: <b className="text-ink">{o.who}</b> ({yenileme(o.n)}nden {nOf(o.k)}).</>,
    lastsTooFew: (o) => (o.n === 0
      ? `${cap(o.label)} henüz hiçbir ${o.name} listelemesi stok yenilemesinden tükenmeye kadar ölçülmedi; PickupChecker bir medyanı ancak en az ${n(o.min)} listeleme ölçüldüğünde belirtir.`
      : `${cap(o.label)} şu ana kadar ${n(o.n)} ${o.name} listelemesi stok yenilemesinden tükenmeye kadar ölçüldü; PickupChecker bir medyanı ancak en az ${n(o.min)} listeleme ölçüldüğünde belirtir.`),
    head: {
      hour: "Yerel saat", restocks: "Stok yenilemesi", share: "Oran", date: "Tarih", stores: "Mağaza", busiest: "En yoğun saat",
      store: "Apple Store", city: "Şehir", place: "Yer", version: "Sürüm", last: "Son stok yenilemesi", now: "Şu anda stoklu mağaza",
    },
    soFar: "şu ana kadar",
    localNote: "Saatler ve tarihler her mağazanın kendi yerel saatine göredir.",
    faq: {
      scheduleQ: (name, label) => `${cap(label)} ${name} için sabit bir stok yenileme takvimi var mı?`,
      /** `fact` is the page's first Key fact, a full sentence. */
      scheduleA: (fact) => `Hayır: Apple, mağazaları için stok yenileme takvimi yayımlamıyor. ${fact} Bunlar PickupChecker'ın Apple'ın teslim alma sayfasında doğruladığı kendi gözlemleridir; bir sonraki stok yenilemesi için asla bir söz değildir.`,
      whenQ: (name, label) => `${cap(label)} ${name} için saat kaçta kontrol etmeliyim?`,
      /** `zone` is duoNow.zone's phrase ("yerel saatle"), worded to open the hour range; `pct` "%58" → "%58'i". */
      whenA: (o) => `Elle kontrol ediyorsanız, ${o.zone} ${o.range} arasında apple.com'da mağazadan teslim alma seçili olarak hazır olun: şu ana kadarki stok yenilemelerinin ${nOf(o.pct)} bu aralıkta geldi. Diğer saatleri bir bildirim izler.`,
      whenNone: (o) => `${cap(o.label)} henüz olağan bir saat yok: PickupChecker bunu ancak ${n(o.minDays)} farklı günde ${yenileme(o.min)} biriktiğinde belirtir. O zamana kadar, ulaşabileceğiniz mağazalara kurulu bir bildirim günün her saatinde sizin yerinize izler.`,
      sinceQ: (name, label) => `${cap(label)} ${name} ne zamandan beri takip ediliyor?`,
      sinceA: (o) => `${o.since} tarihinden bu yana. Bu sayfadaki her rakam, kaç stok yenilemesine dayandığını belirtir: olağan bir saat ancak ${n(o.minDays)} farklı günde ${yenileme(o.min)} biriktiğinde, medyan listelenme süresi ise ancak en az ${n(o.medianMin)} listeleme ölçüldüğünde belirtilir.`,
      alertQ: (name, label) => `${cap(label)} ${name} stoka girince bildirim alabilir miyim?`,
      alertA: (name) => `Evet. ${name} ürününü ve ulaşabileceğiniz Apple Store'ları seçin; bunlardan biri ürünü mağazadan teslim alınabilir olarak listelediği anda PickupChecker anlık bildirim gönderir. Ardından ürünü apple.com'da kendiniz ayırtırsınız; PickupChecker bağımsızdır, Apple ile bir bağlantısı yoktur.`,
      countQ: (name) => `Bir ${name} stok yenilemesi nasıl sayılır?`,
    },
    links: {
      live: (name, label) => `${cap(label)} ${name} canlı stok durumu`,
      times: (name, label) => `${cap(label)} ${name} stok yenileme saatleri`,
    },
    ld: {
      name: (name, label) => `${cap(ki(label))} Apple Store'larda ${name} stok yenileme saatleri`,
      variables: ["mağazanın yerel saati", "yerel tarih", "Apple Store", "sürüm", "doğrulanmış stok yenilemeleri", "tükenmeden önce listede kaldığı saniye"],
    },
  },
};
