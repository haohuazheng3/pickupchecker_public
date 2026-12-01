/**
 * Turkish (Türkiye): the four decision pages (seo.md §16) — which configuration restocks most, is the shortage
 * easing, Apple vs carriers vs retailers, and the public API. Same keys, arguments and shapes as dict/en/decide.tsx
 * (the type checker holds them to it); every number comes through the view, and the labels (configuration, colour,
 * store, country) arrive already in Turkish. Polite "siz", Apple Türkiye's wording («Mağaza İçinde Teslim Alma»,
 * «stokta yok»). Turkish nouns stay singular after a number; a name takes its case suffix through the helpers in
 * ./words (never glued on by hand), and dates, percentages and counts are phrased so they take none
 * ("… tarihinden beri", "payı %59", "9 tanesi").
 * Facts that never change wording: check intervals are "15 saniyede bir" and "5 saniyede bir" (SPEED); model names,
 * storage sizes, brands, URLs, JSON fields and HTTP terms are not translated.
 */
import { OTHER_COUNTRIES as OC, OTHER_COUNTRIES_BESIDES_US as OC1 } from "@/lib/i18n/counts";
import type { Faq } from "@/lib/content/types";
import type { Country } from "@/lib/apple/countries";
import type { DuoSupply } from "@/lib/content/duoDecide";
import { exposureHours } from "@/lib/content/duoDecide";
import { SPEED } from "@/lib/plans";
import { fitTitleW, list, num } from "@/lib/i18n/format";
import type { ApiView, ChannelsView, ConfigsView, DecideCtx, DecideDict, SupplyView } from "../en/decide";
import { L, n, pc, ulke, ulkede, ulkedeki, cap, apples, magaza, yenileme, gun, kez, noun, da, ya, yi, suffix } from "./words";

type D = DecideDict;

/* ---------------------------------------------------------------- numbers, dates, durations */

/** "9 bildirim", "3 puan": the noun stays singular after a number. */
const cnt = (x: number, what: string): string => `${n(x)} ${what}`;
/** A share 0–1 as "%59"; under half a percent "%1'den az". Sentences say "payı %59", so the figure takes no suffix. */
const pct = (x: number): string => (x > 0 && x < 0.005 ? "%1'den az" : pc(Math.round(x * 100)));
/** A change (−1…) as "+%28", "−%12". */
const signed = (x: number): string => `${x > 0 ? "+" : x < 0 ? "−" : ""}${pc(Math.round(Math.abs(x) * 100))}`;
const dtf = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { timeZone: "UTC", ...o });
/** "2 Kasım 2026". */
const longDate = (ymd: string): string => dtf({ month: "long", day: "numeric", year: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));
/** "2 Kasım 2026 tarihinden beri": since a date ("tarih" carries the suffix, the date none). */
const beri = (ymd: string): string => `${longDate(ymd)} tarihinden beri`;
/** "29 Eki Per". */
const dateLabel = (ymd: string): string => dtf({ weekday: "short", month: "short", day: "numeric" }).format(new Date(`${ymd}T12:00:00Z`));
/** "38,4 saat" of listing time, "41 dakika" under an hour. */
const hours = (sec: number): string => (sec >= 3600 ? `${num(L, exposureHours(sec))} saat` : `${n(Math.max(1, Math.round(sec / 60)))} dakika`);
/** A listing's lifetime in prose: "79 saniye", "3 dakika". */
const sure = (s: number): string => (s >= 120 ? `${n(Math.round(s / 60))} dakika` : `${n(Math.round(s))} saniye`);
/** "2,3 kat". */
const ratio = (a: number, b: number): string => (b > 0 ? `${num(L, Math.round((a / b) * 10) / 10)} kat` : "—");
/** One decimal, always shown: "1,3", "2,0". */
const dec1 = (x: number): string => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x);
const saat = (x: number): string => `${n(x)} saat`;
/** "Turkcell, Vodafone ve Türk Telekom" (at most `max` items, then "ve 2 tane daha"). */
const lw = (items: string[], max = 6): string => list(L, items, max, (k) => `${n(k)} tane daha`);
/** "Turkcell, Vodafone veya Türk Telekom". */
const orList = (items: string[]): string => new Intl.ListFormat("tr-TR", { style: "long", type: "disjunction" }).format(items);
/** The question particle a name takes, by vowel harmony: "Troy mu", "Teknosa mı", "Gece Rengi mi", "Gümüş mü". */
const mi = (name: string): string => `m${suffix(name, "acc").slice(-1)}`;

/* ---------------------------------------------------------------- shared phrases */

/** " Türkiye'de" after the topic of a sentence ("iPhone Duo Türkiye'de …"); nothing for the US, whose pages carry no country. */
const where = (c: Country): string => (c.cc === "us" ? "" : ` ${ulkede(c.cc)}`);
/** "Türkiye'de " opening a clause; nothing for the US (the clause goes through cap() when a lower-case word follows). */
const inC = (c: Country): string => (c.cc === "us" ? "" : `${ulkede(c.cc)} `);
/** "Türkiye'deki " before a noun ("Türkiye'deki Apple Store'lar"); nothing for the US. */
const whereAdj = (c: Country): string => (c.cc === "us" ? "" : `${ulkedeki(c.cc)} `);
/** "Türkiye'deki tek Apple Store" / "Türkiye'deki 3 Apple Store"; da() and yi() add the case ("… Apple Store'da"). */
const storesPhrase = (x: DecideCtx): string => `${ulkedeki(x.c.cc)} ${x.one ? "tek Apple Store" : apples(x.stores)}`;
/** "daha fazla / daha az / aşağı yukarı aynı sayıda" before "stok yenilemesi". */
const trendWord = (d: DuoSupply): string => (d.trend === "up" ? "daha fazla" : d.trend === "down" ? "daha az" : "aşağı yukarı aynı sayıda");
/** "Apple'ın 14 günlük iade süresi", Hong Kong's no-returns policy, or a neutral phrase. */
const returnPhrase = (days: number | null): string => (days ? `Apple'ın ${n(days)} günlük iade süresi` : days === 0 ? "Apple'ın oradaki iade kabul etmeme politikası (yalnızca kusurlu ürün değişimi)" : "Apple'ın iade politikası");
/**
 * channels.ts holds each market's carrier-lock sentence in English (`carrierLock`); Turkey's is written here in Turkish,
 * any other country gets the neutral line the English falls back to (the Turkish pages exist for Turkey only).
 */
const lockPhrase = (x: ChannelsView, fallback: string): string => (x.c.cc === "tr" ? "Apple, iPhone'u Türkiye'de kilitsiz olarak satar; operatörlerin sattığı cihazların kilit durumu doğrulanmadı." : fallback);
/** "14 doğrulanmış stok yenilemesi". */
const dogrulanmis = (x: number): string => `${n(x)} doğrulanmış stok yenilemesi`;

/* ================================================================== which configuration is easiest to get */
const configs = {
  crumb: "Hangi yapılandırma?",
  title: (c: Country) => fitTitleW([`Hangi iPhone Duo ${ulkede(c.cc)} en sık stoka giriyor? Sıralama`, `Hangi iPhone Duo ${ulkede(c.cc)} en sık stoka giriyor?`, `Hangi iPhone Duo en sık stoka giriyor? (${ulke(c.cc)})`], 49),
  metaDescription: (x: ConfigsView) => {
    const { d } = x;
    const e = d.easiest, h = d.hardest;
    return e && h
      ? fitTitleW([
        `iPhone Duo ${x.cfg(e)},${where(x.c)} en uzun süre listelenen yapılandırma: ${beri(d.since)} ${da(apples(x.stores))} doğrulanan ${yenileme(d.n)}nin ${n(e.restocks)} tanesi bu yapılandırmaya ait ve toplam ${hours(e.exposureSec)} listelendi; en kısa süre listelenen ise ${x.cfg(h)} (${n(h.restocks)}). Tüm yapılandırmalar depolama alanına ve renge göre sıralı; her stok yenilemesiyle güncellenir.`,
        // The date ("… tarihinden beri") never fits 160 characters in Turkish: the second variant keeps the counts, and
        // a third one always fits, so the description is never cut mid-word.
        `${x.cfg(e)},${where(x.c)} en uzun süre listelenen iPhone Duo (${yenileme(d.n)}nin ${n(e.restocks)} tanesi); en kısa: ${x.cfg(h)}. Depolama ve renge göre sıralama.`,
        `${x.cfg(e)},${where(x.c)} en uzun süre listelenen iPhone Duo; en kısa: ${x.cfg(h)}. Tüm yapılandırmalar depolama alanına ve renge göre sıralı.`,
      ], 160)
      : `Tüm iPhone Duo yapılandırmaları, ${whereAdj(x.c)}Apple Store'larda ${beri(d.since)} doğrulanan stok yenilemelerine göre sıralı: depolama alanı, renk, tükenme süresi ve şu anda nelerin listelendiği.`;
  },
  h1: (x: ConfigsView) => `Hangi iPhone Duo yapılandırması${where(x.c)} en sık stoka giriyor ve hangisi en uzun süre listeleniyor?`,
  intro: (x: ConfigsView) => {
    const { d } = x;
    const e = d.easiest, h = d.hardest;
    if (!e) return `PickupChecker, ${beri(d.since)} ${da(storesPhrase(x))} ${n(d.n)} iPhone Duo stok yenilemesi doğruladı; yapılandırmaları sıralamak için henüz çok az. Aşağıdaki tablo her stok yenilemesiyle dolar; ABD sayfasında eğilim şimdiden görülüyor.`;
    const st = d.byStorage, co = d.byColor;
    const last = st[st.length - 1];
    return `iPhone Duo ${x.cfg(e)},${where(x.c)} en uzun süre listelenen yapılandırma: PickupChecker'ın ${beri(d.since)} ${da(storesPhrase(x))} doğruladığı ${yenileme(d.n)}nin ${n(e.restocks)} tanesinde, ${magaza(e.stores)}da toplam ${hours(e.exposureSec)} listelendi${e.lifetimes ? `; her birinde medyan (ortanca) ${sure(e.lifetimes.medianSec)}` : ""}. ${h ? `En kısa süre listelenen ise ${x.cfg(h)}: ${yenileme(h.restocks)} ve ${hours(h.exposureSec)} listelenme süresi.` : ""}${st.length > 1 ? ` Sayıyı renkten çok depolama alanı belirliyor: ${last.restocks > 0 ? `${st[0].key} modeller, ${last.key} modellere göre ${ratio(st[0].restocks, last.restocks)} daha sık stoka girdi` : `stok yenilemelerinde ${st[0].key} modellerin payı ${pct(st[0].share)} olurken ${last.key} model bir kez bile stoka girmedi`}${co.length > 1 ? `; ${x.colour(co[0].key)} ile ${x.colour(co[1].key)} arasındaki fark ise yalnızca ${cnt(Math.abs(Math.round((co[0].share - co[1].share) * 100)), "puan")}` : ""}.` : ""} Hangisini satın almayı başaracağınızı kimse söyleyemez; ölçülebilen şey geçmişteki teslim alma pencereleridir ve bu sayfa onları sıralar.`;
  },
  updated: (x: ConfigsView, stamp: string) => `Güncelleme: ${stamp} · veriler ${beri(x.d.since)} · ${apples(x.stores)} · ${SPEED.checkSec} saniyede bir kontrol (bildirim kurulu mağazalar: ${SPEED.fastSec} saniyede bir)`,
  nav: { easiest: "En uzun listelenen", storage: "Depolama alanı", colour: "Renk", shelf: "Yetişme süresi", week: "Bu hafta", alerts: "Neyi izlemeli", method: "Nasıl sayıyoruz" },
  h2: (x: ConfigsView) => ({
    easiest: `Hangi iPhone Duo yapılandırması${where(x.c)} en uzun süre listelendi?`,
    storage: "Depolama alanı, yeniden stoka girme sıklığını değiştiriyor mu?",
    colour: x.d.byColor.length > 1 ? `${x.colour(x.d.byColor[0].key)} ${mi(x.colour(x.d.byColor[0].key))}, ${x.colour(x.d.byColor[1].key)} ${mi(x.colour(x.d.byColor[1].key))}: hangi renk daha sık yeniden stoka giriyor?` : "Hangi renk daha sık yeniden stoka giriyor?",
    shelf: "Hangi yapılandırmaya yetişmek için en çok zamanınız olur?",
    week: "Son yedi günde ne değişti?",
    alerts: "Hangi yapılandırmalar için bildirim kurmalıyım?",
    method: "Stok yenilemesini ve tükenme süresini nasıl sayıyoruz",
  }),
  hero: {
    restocks: (label: string) => `${label} için doğrulanmış stok yenilemesi`,
    exposure: "listelendiği süre, tüm mağazaların toplamı",
    now: ((one: boolean) => (one ? "şu anda listeliyor" : "mağaza şu anda listeliyor")) as unknown as D["configs"]["hero"]["now"],
    median: "medyan tükenme süresi (saniye)",
    total: "tüm yapılandırmaların stok yenilemesi",
  },
  easiestLead: (x: ConfigsView) => {
    const e = x.d.easiest!;
    return `${x.cfg(e)}, ölçülebilen iki hesapta da ilk sırada: en sık yeniden stoka giren o (${yenileme(e.restocks)}, toplamdaki payı ${pct(e.restocks / x.d.n)}) ve toplamda en uzun süre listelenen de o (${hours(e.exposureSec)}); bu, mağazadan teslim alma için ayırtılabildiği süredir. ${e.nowStores > 0 ? `Siz bunu okurken ${magaza(e.nowStores)} onu listeliyor.` : "Siz bunu okurken hiçbir mağaza onu listelemiyor; bir sonraki stok yenilemesi saniyeler içinde burada görünür."}`;
  },
  easiestKeys: (x: ConfigsView) => {
    const { d } = x;
    const top3 = d.byPart.slice(0, 3);
    return [
      `En uzun süre listelenen üç yapılandırma: ${lw(top3.map((r) => `${x.cfg(r)} (${hours(r.exposureSec)})`))}.`,
      d.never.length ? `${cap(`${inC(x.c)}${beri(d.since)}`)} hiç stoka girmeyenler: ${lw(d.never.map((r) => x.cfg(r)))}.` : `Tüm yapılandırmalar ${beri(d.since)} en az bir kez stoka girdi.`,
      d.lifetimes ? `Tüm yapılandırmalar birlikte ele alındığında bir stok yenilemesi medyan ${sure(d.lifetimes.medianSec)} listelendi; 2 dakika içinde tükenenlerin oranı ${pct(d.lifetimes.within2min)}.` : "Tükenme süresi, on stok yenilemesinin bitişi bilindiğinde görünür.",
    ];
  },
  rankCaption: (x: ConfigsView) => `${cap(`${whereAdj(x.c)}tüm iPhone Duo yapılandırmaları`)}, en uzun süre listelenenler önce · ${longDate(x.d.since)} – bugün`,
  rankHead: ["Yapılandırma", "Stok yenilemesi", "Mağaza", "Toplam listelenme", "Medyan tükenme süresi", "Şu anda listeleyen", "Son stok yenilemesi"],
  none: "henüz yok",
  storageLead: (x: ConfigsView) => {
    const st = x.d.byStorage;
    if (st.length < 2 || !x.d.n) return `Depolama seçenekleri, stok yenilemeleri geldikçe karşılaştırılır; aşağıdaki tablo canlıdır.`;
    const big = st.filter((g) => /^(1|2)TB$/.test(g.key)).reduce((a, g) => a + g.restocks, 0);
    return `Evet, hem de her şeyden çok: stok yenilemelerinde ${st[0].key} modellerin payı ${pct(st[0].share)}, ${st[1].key} modellerin payı ${pct(st[1].share)} oldu${big ? `; 1TB ve 2TB modellerin toplam payı ise ${pct(big / x.d.n)}` : ""}. Apple, en çok kişinin sipariş ettiği depolama seçeneklerini gönderiyor; en sık stoka girenler, bir mağazanın tek sevkiyatta birkaç adet aldığı seçeneklerle aynı.`;
  },
  groupCaption: (what: "storage" | "colour") => `${what === "storage" ? "Depolama alanına" : "Renge"} göre stok yenilemeleri, tüm mağazaların toplamı`,
  groupHead: (what: "Storage" | "Colour") => [what === "Storage" ? "Depolama alanı" : "Renk", "Stok yenilemesi", "Pay", "Mağaza", "Toplam listelenme", "Medyan tükenme süresi", "Şu anda listeleyen"],
  storageSwaps: (x: ConfigsView) => {
    const st = x.d.byStorage;
    if (st.length < 2) return [];
    const top = st[0].key, second = st[1].key, last = st[st.length - 1].key;
    return [
      { no: `Yalnızca ${last} için bildirim`, yes: `Önce ${top}, ek olarak ${last}`, why: `Stok yenilemelerinde ${last} modellerin payı ${pct(st[st.length - 1].share)}, ${top} modellerin payı ${pct(st[0].share)} oldu. Her bildirim bir hak kullanır.` },
      { no: "Tam istediğiniz depolama alanını beklemek", yes: `Hangisi gelirse onu almak: ${top} veya ${second}`, why: `${cap(`${whereAdj(x.c)}tüm stok yenilemelerinde`)} ikisinin toplam payı ${pct(st[0].share + st[1].share)}; bir kılıf ve iCloud varken depolama alanı, beklemek kadar önemli değildir.` },
    ];
  },
  colourLead: (x: ConfigsView) => {
    const co = x.d.byColor;
    if (co.length < 2 || !x.d.n) return `Renkler, stok yenilemeleri geldikçe karşılaştırılır.`;
    const gap = Math.abs(Math.round((co[0].share - co[1].share) * 100));
    return `${x.colour(co[0].key)}, ama az farkla: stok yenilemelerindeki payı ${pct(co[0].share)}, ${x.colour(co[1].key)} için bu oran ${pct(co[1].share)}; aradaki fark ${cnt(gap, "puan")}${co[0].medianSec && co[1].medianSec ? `, medyan tükenme süreleri ise sırasıyla ${sure(co[0].medianSec)} ve ${sure(co[1].medianSec)}` : ""}. Renk, sayıyı depolama alanı kadar etkilemiyor. İkinci bir rengi izlemek, o rengin teslim alma pencerelerini sizinkilere ekler: ${co[1].restocks > 0 ? `${x.colour(co[1].key)},${where(x.c)} ${beri(x.d.since)} ${yenileme(co[1].restocks)} ve ${hours(co[1].exposureSec)} listelenme süresi ekledi; bunlar, ${x.colour(co[0].key)} için sayılan ${yenileme(co[0].restocks)}ne ve ${hours(co[0].exposureSec)} süreye ek (tüm depolama seçenekleri)` : `${x.colour(co[1].key)},${where(x.c)} ${beri(x.d.since)} hiç stoka girmedi; yani şimdiye kadar hiçbir şey eklememiş olurdu`}.`;
  },
  colourKeys: (x: ConfigsView) => x.d.byColor.map((g) => `${x.colour(g.key)}: ${magaza(g.stores)}da ${yenileme(g.restocks)}, toplam ${hours(g.exposureSec)} listelendi${g.nowStores ? `; şu anda ${magaza(g.nowStores)} listeliyor` : ""}.`),
  shelfLead: (x: ConfigsView) => {
    const withM = x.d.byPart.filter((r) => r.lifetimes);
    if (!withM.length) return `Bir stok yenilemesinin tükenme süresi, yenilemeden onu tükenmiş gösteren bir sonraki kontrole kadar ölçülür; ilk rakamlar, bir yapılandırmanın on stok yenilemesi sona erdiğinde görünür.`;
    const slow = [...withM].sort((a, b) => b.lifetimes!.medianSec - a.lifetimes!.medianSec)[0], fast = [...withM].sort((a, b) => a.lifetimes!.medianSec - b.lifetimes!.medianSec)[0];
    return `Size en çok zamanı ${x.cfg(slow)} tanıyor: tükenmeden önce medyan ${sure(slow.lifetimes!.medianSec)} listelendi; ${x.cfg(fast)} için bu süre ${sure(fast.lifetimes!.medianSec)}. Daha yavaş tükenenler pahalı depolama seçenekleridir (isteyeni daha azdır); bu yüzden «yetişmek için en çok zaman» ile «en çok stok yenilemesi» farklı yapılandırmaları gösterir ve yukarıdaki sıralama ikisini de hesaba katar.`;
  },
  shelfCaption: "Yapılandırmaya göre tükenme süresi (stok yenilemesi → tükendiğini gösteren ilk kontrol)",
  shelfHead: ["Yapılandırma", "Bitişi bilinen stok yenilemesi", "Medyan", "2 dk içinde tükenen", "20 dk içinde tükenen", "En hızlı tükenen"],
  shelfKeys: (x: ConfigsView) => [
    `Stok yenilemelerinin yarısı ${x.d.lifetimes ? sure(x.d.lifetimes.medianSec) : "yaklaşık bir dakika"} içinde tükendi; bildirimimiz, bir stok yenilemesini doğrulamamızdan yaklaşık ${SPEED.alertSec} saniye sonra gönderilir ve listelenme süresinin geri kalanı telefonunuza ve ödemeyi önceden hazırlamış olmanıza bağlıdır.`,
    `Bu süre bir üst sınırdır: tükendiğini bir sonraki kontrolde, en fazla ${SPEED.checkSec} saniye sonra görürüz (bildirim kurulu mağazalarda ${SPEED.fastSec} saniye).`,
    "Burada «tükendi», Apple'ın teslim alma sayfasının o mağazada yapılandırmayı artık listelemediği anlamına gelir; kaç adet olduğunu Apple söylemez.",
  ],
  weekLead: (x: ConfigsView) => {
    const rows = [...x.d.byPart].sort((a, b) => b.last7 - a.last7);
    const tot7 = rows.reduce((a, r) => a + r.last7, 0), totP = rows.reduce((a, r) => a + r.prev7, 0);
    if (!tot7 && !totP) return `${cap(`${inC(x.c)}son on dört günde`)} hiç stok yenilemesi olmadı; haftalık karşılaştırma tablosu bir sonrakiyle başlar.`;
    const lead = rows[0];
    return `Son yedi günde ${yenileme(tot7)} oldu${totP ? `; önceki hafta bu sayı ${n(totP)} idi (${signed(tot7 / totP - 1)})` : ""}. Başı ${n(lead.last7)} stok yenilemesiyle ${x.cfg(lead)} çekiyor. ${x.d.easiest && lead.partNumber !== x.d.easiest.partNumber ? `Bu, tüm zamanların liderinden (${x.cfg(x.d.easiest)}) farklı bir yapılandırma: dağılım her sevkiyatta değişir; hangi yapılandırma için bildirim kuracağınıza karar vermeden önce bu tabloya bakın.` : "Tüm zamanların lideri bu hafta da önde."}`;
  },
  weekCaption: "Yapılandırmaya göre stok yenilemeleri: son 7 gün ile önceki 7 gün",
  weekHead: ["Yapılandırma", "Son 7 gün", "Önceki 7 gün", "Değişim"],
  alertsLead: (x: ConfigsView) => {
    const top = x.d.byPart.slice(0, 3).filter((r) => r.restocks > 0);
    return top.length
      ? `En hızlı ulaşabileceğiniz iki üç mağazada ${lw(top.map((r) => x.cfg(r)))} için bildirim kurun; bunların${where(x.c)} şimdiye kadarki stok yenilemelerindeki payı ${pct(top.reduce((a, r) => a + r.restocks, 0) / x.d.n)}. Tam istediğiniz yapılandırmayı dördüncü bildirim olarak ekleyin ve hangisi önce gelirse onu alın.`
      : `${cap(`${inC(x.c)}stok yenilemeleri gelene kadar`)}, size en yakın mağazalarda istediğiniz depolama alanı için her iki renkte de bildirim kurun.`;
  },
  alertsKeys: (x: ConfigsView) => [
    `Bildirimler mağaza × yapılandırma başınadır; yani üç mağaza × üç yapılandırma ${cnt(9, "bildirim")} eder.`,
    `Bildirim kurulu mağazaları ${SPEED.fastSec} saniyede bir kontrol eder, anlık bildirimi göndermeden önce stok yenilemesini doğrularız; bildirim yaklaşık ${SPEED.alertSec} saniye sonra gönderilir. Telefonunuzda ne zaman görüneceği ise cihaza ve bağlantısına bağlıdır; bunu ölçmüyoruz.`,
    x.one ? "En hareketli mağaza, aynı zamanda en çok kişinin izlediği mağazadır." : "Mağazaları stok yenilemesi sayısına göre değil, mesafeye göre seçin: en hareketli mağaza, aynı zamanda en çok kişinin izlediği mağazadır.",
  ],
  methodLead: `Stok yenilemesi, bir yapılandırmanın bir mağazada «stokta yok» durumundan «mağazadan teslim alınabilir» durumuna geçmesidir ve birbiriyle tutarlı iki kontrolle doğrulanır; takipteki bir boşluğun ardından bir şeyi ilk kez görmemiz sayılmaz. Tükenme süresi, stok yenilemesinden onu yeniden tükenmiş gösteren ilk kontrole kadar sürer; dolayısıyla bir üst sınırdır. «Toplam listelenme», yapılandırmanın tüm stok yenilemelerindeki bu süreleri toplar: mağazadan teslim alma için ne kadar süre ayırtılabildiğinin en basit ölçüsüdür. Bu, geçmişte listelenenlerin kaydıdır; ne bir satın alma olasılığıdır ne de satılan adet sayısı: Apple ikisini de yayımlamaz.`,
  methodKeys: (x: ConfigsView) => [
    `Kaynak: Apple'ın ${storesPhrase(x)} için kendi teslim alma stok durumu; ${beri(x.d.since)} mağaza başına ${SPEED.checkSec} saniyede bir (bildirim kurulu mağazalarda ${SPEED.fastSec} saniyede bir) okunur.`,
    "Şu anda listeleyen mağazalar ve son stok yenilemesi saatleri canlıdır; geri kalan her şey beş dakika içinde yeniden hesaplanır.",
    "Bağlantı vererek dilediğiniz gibi alıntılayın: rakamlar değişir, bu yüzden okuduğunuz tarihi belirtin.",
  ],
  faq: (x: ConfigsView): Faq[] => {
    const { d } = x;
    const e = d.easiest, h = d.hardest, co = d.byColor;
    return [
      { q: cap(`${inC(x.c)}en kolay bulunan iPhone Duo hangisi?`), a: e ? `Hangisini satın almayı başaracağınızı kimse söyleyemez: Apple ne mağazalara ayırdığı miktarları ne de kaç kişinin denediğini açıklar. Ölçülebilen şey, geçmişteki teslim alma pencereleridir. ${beri(d.since)} toplamda en uzun süre listelenen ${x.cfg(e)} oldu (${da(apples(e.stores))} ${yenileme(e.restocks)}nde ${hours(e.exposureSec)})${h ? `, en kısa süre listelenen ise ${x.cfg(h)} (${yenileme(h.restocks)}nde ${hours(h.exposureSec)})` : ""}; bu rakamlar ${da(storesPhrase(x))} ${dogrulanmis(d.n)}ne dayanıyor. Bu, geçmişte listelenenlerin kaydıdır, size özel bir tahmin değil; kendi seçiminize en çok pencereyi hangi değişikliğin (başka bir renk, başka bir mağaza) eklediğini görmek için bildirim düzenleyicisinde «Hangi değişiklik en çok teslim alma penceresi ekler?» bölümünü açın.` : `Bunu söylemek için${where(x.c)} henüz çok az doğrulanmış stok yenilemesi var; bu sayfa, yenilemeler geldikçe tüm yapılandırmaları sıralar.` },
      { q: `${co.length > 1 ? x.colour(co[1].key) : "Bir rengi"} bulmak ${co.length > 1 ? `${x.colour(co[0].key)} bulmaktan` : "diğerini bulmaktan"} daha mı zor?`, a: co.length > 1 && d.n ? `Biraz: stok yenilemelerinde ${x.colour(co[0].key)} için pay ${pct(co[0].share)}, ${x.colour(co[1].key)} için ${pct(co[1].share)}. Depolama seçenekleri arasındaki fark çok daha büyük; bu yüzden önce depolama alanını seçin ve onun her iki rengi için bildirim kurun.` : "Renkler, stok yenilemeleri geldikçe karşılaştırılır." },
      { q: `1TB veya 2TB iPhone Duo${where(x.c)} hiç stoka giriyor mu?`, a: (() => { const big = d.byPart.filter((r) => /^(1|2)TB$/.test(r.storage)); const bn = big.reduce((a, r) => a + r.restocks, 0); const most = big.length ? Math.max(...big.map((r) => r.stores)) : 0; return bn ? `Evet, ama nadiren: toplam ${yenileme(d.n)}nin ${n(bn)} tanesi 1TB ve 2TB modellere ait (${pct(bn / d.n)}); en fazla ${most > 0 ? `${magaza(most)}da` : "hiçbir mağazada"}. Biri göründüğünde daha uzun süre listelenir (isteyeni daha azdır); bu yüzden seyrek tetiklense de onun için kurulan bir bildirim, kullandığı hakka değer.` : `Verilerimizde${where(x.c)} henüz yok: ${beri(d.since)} 1TB veya 2TB bir modelin doğrulanmış stok yenilemesi olmadı.`; })() },
      { q: "Tek bir yapılandırma için mi, birkaç yapılandırma için mi bildirim kurmalıyım?", a: `Birkaç yapılandırma için, az sayıda mağazada:${where(x.c)} ${d.n ? `stok yenilemelerinde en sık stoka giren üç yapılandırmanın payı ${pct(d.byPart.slice(0, 3).reduce((a, r) => a + r.restocks, 0) / d.n)}` : "stok yenilemelerinin çoğu en sık stoka giren üç yapılandırmaya ait"}. Yakındaki üç mağazada üç yapılandırma dokuz bildirim eder ve bir Plus planına sığar; tam istediğiniz yapılandırmayı dördüncü olarak ekleyin.` },
      { q: "Dağılım diğer ülkelerde de aynı mı?", a: `Her zaman değil: her ülkeye ayrı stok ayrılır ve o ülkenin sayfasındaki sıralama farklı olabilir. «Diğer ülkeler» altındaki bağlantılar, PickupChecker'ın takip ettiği diğer ${n(OC)} ülke için bu sayfanın aynısını açar; en uzun kayıt ABD sayfasındadır (${beri("2026-10-29")}).` },
    ];
  },
  sources: { apple: "Apple: iPhone Duo yapılandırmaları ve fiyatları", pickup: "Apple: Mağaza İçinde Teslim Alma", log: "PickupChecker: bu sayfanın hesaplandığı stok yenileme kaydı" },
  ld: (x: ConfigsView) => ({
    datasetName: `Yapılandırmaya göre iPhone Duo stok yenilemeleri, ${ulkedeki(x.c.cc)} Apple Store'lar`,
    description: `${da(storesPhrase(x))} ${beri(x.d.since)} doğrulanan iPhone Duo stok yenilemeleri, yapılandırmaya göre (depolama alanı × renk): sayı, mağazalar, toplam listelenme süresi, medyan tükenme süresi, şu anda listeleyen mağazalar.`,
    measured: ["yapılandırma başına stok yenilemesi", "stok yenilemesi olan mağazalar", "saniye cinsinden listelenme süresi", "medyan tükenme süresi", "şu anda listeleyen mağazalar"],
  }),
  related: "Okumaya devam edin",
  sameData: "Aynı veriler, başka sorular",
  otherCountries: "Diğer ülkeler",
  questions: { restockTimes: "iPhone Duo ne zaman yeniden stoka giriyor?", sellOut: "Bir stok yenilemesi ne kadar sürede tükeniyor?", shortage: "Stok sıkıntısı azalıyor mu?", channels: "Apple mı, operatör mü, perakendeci mi?", alerts: "Haber almanın en hızlı yolu", api: "Ücretsiz stok API'si" },
  setUpAlert: "Bildirim kurun",
  logLive: "Stok yenileme kaydı, canlı",
  faqTitle: "Sık sorulan sorular",
  onThisPage: "Bu sayfada",
};

/* ================================================================== is the shortage easing */
const supply = {
  crumb: "Stok sıkıntısı azalıyor mu?",
  title: (c: Country) => fitTitleW([`iPhone Duo stok sıkıntısı ${ulkede(c.cc)} azalıyor mu? Haftalık eğilim`, `iPhone Duo stok sıkıntısı ${ulkede(c.cc)} azalıyor mu?`, `iPhone Duo stok sıkıntısı azalıyor mu? (${ulke(c.cc)})`], 49),
  metaDescription: (x: SupplyView) => {
    const { d } = x;
    const w = d.last7;
    return d.trend !== "insufficient"
      ? fitTitleW([
        `Bu hafta${where(x.c)} ${trendWord(d)} iPhone Duo stok yenilemesi oldu: 7 günde ${da(apples(w.stores))} ${n(w.restocks)} (önceki haftaya göre ${signed(d.change!)})${w.medianSec ? `; her biri medyan ${sure(w.medianSec)} içinde tükendi` : ""}. Gün gün arz, sıkıntının azalması neye benzer ve beklemeye değer mi.`,
        `Son 7 günde${where(x.c)} ${n(w.restocks)} iPhone Duo stok yenilemesi (haftadan haftaya ${signed(d.change!)}). Gün gün arz ve sıkıntı azalıyor mu.`,
      ], 160)
      : `iPhone Duo stok sıkıntısı${where(x.c)} azalıyor mu? ${beri(d.since)} Apple Store'larda ${dogrulanmis(d.n)}, gün gün; sıkıntının azalması neye benzer ve beklemek mi yoksa hemen almak mı daha doğru.`;
  },
  h1: (x: SupplyView) => `iPhone Duo stok sıkıntısı${where(x.c)} azalıyor mu ve ne kadar sürecek?`,
  intro: (x: SupplyView) => {
    const { d } = x;
    const w = d.last7;
    if (d.trend === "insufficient") {
      return `${cap(`${inC(x.c)}bunu söylemek için henüz erken`)}: PickupChecker takibe ${gun(d.days)} önce, ${longDate(d.since)} tarihinde başladı; bu yüzden haftadan haftaya ilk tam karşılaştırma ${longDate(d.comparableFrom)} tarihinde görünecek. Şimdiye kadar ${apples(x.stores)} içinden ${n(d.storesEver)} mağazada ${dogrulanmis(d.n)} var${d.lifetimes ? `; her biri tükenmeden önce medyan (ortanca) ${sure(d.lifetimes.medianSec)} listelendi` : ""}. Şu anda ${magaza(d.storesNow)} bir Duo listeliyor. Stok sıkıntısının ne zaman biteceğini kimse öngöremez; bu sayfa, bunu ilk haber verecek iki rakamı (haftalık stok yenilemesi sayısı ve saniye cinsinden tükenme süresi) gösterir ve her stok yenilemesiyle güncellenir.`;
    }
    const verdict = d.trend === "up" ? "arz artıyor" : d.trend === "down" ? "arz daralıyor" : "arz aynı düzeyde";
    // The demand clause is its own sentence in Turkish ("Ancak talep …" / "Tükenme süresi de uzuyor: …").
    const demand = w.medianSec ? (w.medianSec <= 120 ? `Ancak talep hâlâ hepsini tüketiyor: bu hafta bir stok yenilemesi medyan (ortanca) ${sure(w.medianSec)} sürdü${d.prev7.medianSec ? ` (geçen hafta ${sure(d.prev7.medianSec)})` : ""}; yani elle takip ederek bir tane almak henüz kolaylaşmadı` : `Tükenme süresi de uzuyor: bu hafta medyan (ortanca) ${sure(w.medianSec)}${d.prev7.medianSec ? `, geçen hafta ${sure(d.prev7.medianSec)}` : ""}; bu, sıkıntının azaldığının ilk işareti`) : "";
    return `${cap(`${inC(x.c)}${verdict}`)}: Apple Store'lar son yedi günde iPhone Duo stoklarını ${kez(w.restocks)} yeniledi; bu, önceki haftaya (${n(d.prev7.restocks)}) göre ${signed(d.change!)} demek ve ${n(x.stores)} mağazanın ${n(w.stores)} tanesinde gerçekleşti${demand ? `. ${demand}` : ""}. Şu anda ${magaza(d.storesNow)} bir tane listeliyor. Sonunu kimse öngöremez; bunu ilk haber verecek iki rakam bu sayfada ve her stok yenilemesiyle güncelleniyor.`;
  },
  updated: (x: SupplyView, stamp: string) => `Güncelleme: ${stamp} · veriler ${beri(x.d.since)} · ${apples(x.stores)} · ${SPEED.checkSec} saniyede bir kontrol`,
  nav: { trend: "Bu hafta", easier: "Almak kolaylaştı mı?", stores: "Kaç mağaza", howlong: "Ne kadar sürecek", christmas: "Beklemek mi, almak mı", world: "Diğer ülkeler", method: "Nasıl sayıyoruz" },
  h2: (x: SupplyView) => ({
    trend: `iPhone Duo stok yenilemeleri${where(x.c)} artıyor mu, azalıyor mu?`,
    easier: "Gerçekten bir tane satın almak kolaylaşıyor mu?",
    stores: cap(`${whereAdj(x.c)}kaç Apple Store'a bugüne kadar iPhone Duo geldi?`),
    howlong: "iPhone Duo stok sıkıntısı ne kadar sürecek?",
    christmas: "Stok yenilemesini beklemeye devam mı etmeliyim, yoksa başka bir yoldan mı almalıyım?",
    world: `Stok sıkıntısı diğer ülkelerde${x.us ? "" : ` ${ya(ulke(x.c.cc))} göre`} daha hızlı mı azalıyor?`,
    method: "Nasıl sayıyoruz",
  }),
  weekBefore: "önceki hafta",
  goneIn2: "2 dakika içinde tükendi",
  storesEverLabel: ((one: boolean) => (one ? "şimdiye kadar doğrulanmış stok yenilemesi" : "en az bir stok yenilemesi olan mağaza")) as unknown as D["supply"]["storesEverLabel"],
  hero: {
    last7: "stok yenilemesi, son 7 gün",
    change: "önceki 7 güne göre",
    stores: ((one: boolean) => (one ? "stok yenilemesi olan gün" : "stok yenileyen mağaza, son 7 gün")) as unknown as D["supply"]["hero"]["stores"],
    median: "medyan tükenme süresi (saniye), son 7 gün",
    now: ((one: boolean) => (one ? "şu anda listeliyor" : "mağaza şu anda listeliyor")) as unknown as D["supply"]["hero"]["now"],
    sinceLast: "son stok yenilemesinden bu yana geçen saat",
  },
  trendLead: (x: SupplyView) => {
    const { d } = x;
    if (d.trend === "insufficient") return `Günlük tablo şimdilik kaydın tamamı: ${gun(d.days)}de ${yenileme(d.n)}. Haftadan haftaya karşılaştırma satırı ${longDate(d.comparableFrom)} tarihinde görünecek; o zamana kadar yönü gün gün okuyun.`;
    const w = d.last7, p = d.prev7;
    const gap = w.longestGapHours != null ? `Bu hafta iki stok yenilemesi arasındaki en uzun boşluk ${saat(w.longestGapHours)} oldu${p.longestGapHours != null ? ` (geçen hafta ${n(p.longestGapHours)})` : ""}. ` : "";
    return `Bu hafta ${trendWord(d)}: ${yenileme(w.restocks)} (mağaza başına ${dec1(w.perStoreDay * 7)}); önceki hafta bu sayı ${n(p.restocks)} idi, değişim ${signed(d.change!)}. ${gap}Stok yenilemeleri sevkiyatlara bağlı dalgalar hâlinde gelir; bu yüzden tek bir sakin gün pek bir şey söylemez. Bakılması gereken, yedi günlük toplamlardır.`;
  },
  dailyCaption: (x: SupplyView) => `${cap(`${inC(x.c)}yerel güne göre doğrulanmış stok yenilemeleri`)}, en yeniler önce (son 14 gün)`,
  dailyHead: ["Gün", "Stok yenilemesi", "Mağaza", "Medyan tükenme süresi"],
  trendKeys: (x: SupplyView) => {
    const best = [...x.d.daily].sort((a, b) => b.restocks - a.restocks)[0];
    return [
      best && best.restocks ? `Şimdiye kadarki en yoğun gün: ${dateLabel(best.date)}; ${magaza(best.stores)}da ${yenileme(best.restocks)}.` : "Henüz stok yenilemesi yok; en yoğun gün burada görünecek.",
      x.d.sinceLastHours != null && x.d.latest ? `Son stok yenilemesi ${x.d.sinceLastHours < 1 ? "bir saatten kısa süre" : saat(x.d.sinceLastHours)} önce: ${x.storeName(x.d.latest.storeNumber)}, ${x.storeWhen(x.d.latest.at, x.d.latest.storeNumber)}.` : "Henüz kaydedilmiş bir stok yenilemesi yok.",
      `«Artıyor», önceki haftaya göre en az ${pc(Math.round(0.15 * 100))} daha fazla stok yenilemesi; «azalıyor», en az ${pc(Math.round(0.15 * 100))} daha az demektir. İkisinin arasında kalan her şey yatay sayılır.`,
    ];
  },
  easierLead: (x: SupplyView) => {
    const w = x.d.last7, p = x.d.prev7;
    if (!w.medianSec) return `Kolaylaşmak aynı anda iki şey demektir: daha fazla stok yenilemesi ve her birinin daha uzun süre listelenmesi. Tükenme süresi, dönem içindeki on stok yenilemesinin bitişi bilindiğinde görünür.`;
    const longer = p.medianSec ? w.medianSec > p.medianSec * 1.15 : false, shorter = p.medianSec ? w.medianSec < p.medianSec * 0.85 : false;
    return `${longer ? "Biraz, evet" : shorter ? "Hayır, tam tersi" : "Henüz değil"}: bu hafta bir stok yenilemesi medyan ${sure(w.medianSec)} listelendi${p.medianSec ? ` (geçen hafta ${sure(p.medianSec)})` : ""}; iki dakika içinde tükenenlerin oranı ${pct(w.within2min!)}${p.within2min != null ? ` (geçen hafta ${pct(p.within2min)})` : ""}. Sıkıntının azalması, iki rakamın birlikte hareket etmesiyle anlaşılır: daha fazla stok yenilemesi ve daha uzun tükenme süresi. Tek başına daha fazla stok yenilemesi, Apple'ın daha çok gönderdiği ama aynı sayıda kişinin beklemeye devam ettiği anlamına gelir.`;
  },
  easierKeys: (x: SupplyView) => [
    "Sıkıntının azalması burada şöyle görünecek: medyan tükenme süresi 20 dakikayı aşar, mağazaların çoğu aynı anda bir tane listeler ve apple.com teslimat tahminleri bir haftanın altına iner.",
    `O zamana kadar bir tane almanın yolu yine bildirimdir: stok yenilemesini doğrular ve anlık bildirimi yaklaşık ${SPEED.alertSec} saniye sonra göndeririz; bu, medyan listelenme süresinin rahatça içinde kalır.`,
    x.d.lifetimes ? `${cap(`${inC(x.c)}tüm zamanlar`)}: bitişi bilinen ${yenileme(x.d.lifetimes.n)}, medyan ${sure(x.d.lifetimes.medianSec)}, 2 dakika içinde tükenenlerin oranı ${pct(x.d.lifetimes.within2min)}.` : "Tüm zamanlara ait tükenme süresi rakamları, sona ermiş on stok yenilemesinden sonra görünür.",
  ],
  storesLead: (x: SupplyView) => {
    const { d } = x;
    const never = x.stores - d.storesEver;
    return x.one
      ? `${d.storesEver ? `Evet: ${da(storesPhrase(x))} ${beri(d.since)} ${dogrulanmis(d.n)} oldu` : `Henüz değil: ${da(storesPhrase(x))} ${beri(d.since)} doğrulanmış bir stok yenilemesi olmadı`}${d.storesNow ? "; şu anda da bir Duo listeliyor" : ""}.`
      : `${whereAdj(x.c)}${apples(x.stores)} içinden ${n(d.storesEver)} mağazada (${pct(d.storesEver / x.stores)}) ${beri(d.since)} en az bir doğrulanmış iPhone Duo stok yenilemesi oldu${never ? `; ${magaza(never)}da hiç olmadı` : ""}. Şu anda ${magaza(d.storesNow)} bir tane listeliyor. Arz eşit dağılmıyor: en çok stok yenileyenler amiral mağazalar ve alışveriş merkezi mağazalarıdır; bu yüzden bildirim için seçtiğiniz mağaza, yapılandırma kadar önemlidir.`;
  },
  storesKeys: (x: SupplyView) => [
    `Stok yenilemesi sayısına göre mağazalar ve yerel saatleri: ${whereAdj(x.c)}stok yenileme saatleri sayfasının ${noun(x.c, x.us)} bazındaki bölümünde.`,
    "Hiç stok yenilemeyen bir mağaza, Apple'ın atladığı bir mağaza değildir: stoklar sevkiyatlarla gelir ve birkaç mağaza ilk Duo'sunu ancak ikinci haftada aldı.",
  ],
  howlongLead: (x: SupplyView) => `Apple dışında kimse bilmiyor, biz de tahmin yürütmüyoruz. ${cap(`${inC(x.c)}kaydın gösterdiği`)}: ${gun(x.d.days)}de ${yenileme(x.d.n)}, ${x.d.trend === "insufficient" ? `${longDate(x.d.comparableFrom)} tarihinden itibaren haftadan haftaya bir eğilim` : `bu hafta geçen haftaya göre ${trendWord(x.d)} stok yenilemesi`} ve ${x.d.last7.medianSec ? `${sure(x.d.last7.medianSec)} civarında` : "birkaç dakikanın altında"} tükenme süreleri. Bir stok sıkıntısı, burada izleyebileceğiniz bir sırayla biter: haftalık stok yenilemeleri artar, tükenme süresi saniyelerden saatlere uzar, ardından mağazaların çoğu aynı anda bir tane listeler ve apple.com teslimat tahmini günlere iner.`,
  howlongKeys: () => [
    "1. işaret: haftalık stok yenilemeleri iki üç hafta boyunca artmaya devam eder (yukarıdaki tablo).",
    "2. işaret: medyan tükenme süresi 20 dakikayı aşar; stok yenilemeleri, sayfayı yenileyip duranlardan daha uzun dayanır.",
    "3. işaret: apple.com teslimat tahmini bir haftanın altına iner ve mağazaların çoğu aynı anda bir tane listeler.",
    "Yeni renklerin veya depolama seçeneklerinin çıkışı sayacı sıfırlar; 3. işarete kadar bildirimi açık tutun.",
  ],
  christmasLead: (x: SupplyView) => {
    const w = x.d.last7;
    const perDay = w.days ? w.restocks / w.days : 0;
    return `Bildirimi açık tutun ve adrese teslimat siparişinizi sırada bırakın: biri değil, ikisi birden. Şu anki tempoyla (${perDay >= 1 ? `${inC(x.c)}günde yaklaşık ${yenileme(Math.round(perDay))}` : `${inC(x.c)}günde birden az stok yenilemesi`}${w.medianSec ? `, her biri medyan ${sure(w.medianSec)} listeleniyor` : ""}) yakınınızdaki izlenen bir mağazaya sıra günler içinde gelir ve doğrulanmış bir stok yenilemesinin anlık bildirimi, onu görmemizden yaklaşık ${SPEED.alertSec} saniye sonra gönderilir. Başka bir yerde fark ödemek, ancak beklemenin size maliyeti o farktan yüksekse mantıklıdır; kanal karşılaştırması bunu dürüstçe tartar.`;
  },
  christmasKeys: () => [
    "Önce apple.com üzerinden adrese teslimat siparişi verin: sıradaki yerinizi korur ve mağazadan teslim alma fırsatı çıktığında iptal edilebilir.",
    "Size en yakın mağazalarda, en sık stoka giren iki üç yapılandırma için bildirim kurun (hangileri olduğunu yapılandırma sayfası söyler).",
    "Apple Store uygulamasında giriş yapmış olun, Duo çantanızda ve bir kartınız kayıtlı olsun: medyan listelenme süresi yaklaşık bir dakikadır.",
  ],
  worldLead: (x: SupplyView) => {
    const rows = x.world.filter((r) => r.complete && r.stores > 0).sort((a, b) => b.perStoreDay - a.perStoreDay);
    if (rows.length < 2) return `Her ülkenin mağaza başına haftalık stok yenilemeleri, tüm ülkelerin tam bir haftalık verisi olduğunda burada karşılaştırılacak.`;
    const top = rows[0], bottom = rows[rows.length - 1];
    const mine = rows.find((r) => r.cc === x.c.cc);
    return `Son yedi günde mağaza başına en çok stok yenilemesi ${top.name} için kaydedildi (mağaza başına ${dec1(top.perStoreDay * 7)}), en az ise ${bottom.name} için (${dec1(bottom.perStoreDay * 7)})${mine ? `; ${ulke(x.c.cc)} için bu rakam ${dec1(mine.perStoreDay * 7)}` : ""}. Ayrılan stoklar ülkeye ve çıkış tarihine göre değişir; bu yüzden sıkıntının azalması her yerde aynı anda görülmez. En uzun kayıt ABD'ye aittir.`;
  },
  worldCaption: "Ülkelere göre son 7 gün: stok yenilemeleri, mağaza başına stok yenilemesi, medyan tükenme süresi, şu anda listeleyen mağazalar",
  worldHead: ["Ülke", "Mağaza", "Stok yenilemesi (7 gün)", "Mağaza başına", "Medyan tükenme süresi", "Şu anda listeleyen"],
  methodLead: `Stok yenilemesi, bir yapılandırmanın bir mağazada «stokta yok» durumundan «mağazadan teslim alınabilir» durumuna geçmesidir ve aralarında ${SPEED.checkSec} saniye (bildirim kurulu mağazalarda ${SPEED.fastSec} saniye) bulunan, birbiriyle tutarlı iki kontrolle doğrulanır; takipteki bir boşluğun ardından bir şeyi ilk kez görmemiz sayılmaz. Günler, mağazanın yerel günleridir. Tükenme süresi, stok yenilemesinden onu yeniden tükenmiş gösteren ilk kontrole kadar sürer: bir sonraki kontrole kadar uzanan bir üst sınırdır. Haftalar, son yedi yerel gün ile ondan önceki yedi gündür; karşılaştırma için ikisinin de tamamlanmış olması gerekir.`,
  methodKeys: (x: SupplyView) => [
    `Kaynak: Apple'ın ${storesPhrase(x)} için teslim alma stok durumu, ${beri(x.d.since)}.`,
    "Bu sayfadaki her şey, bir stok yenilemesinden sonra beş dakika içinde yeniden hesaplanır; şu anda listeleyen mağazalar canlıdır.",
    "Bağlantı ve tarih vererek alıntılayın: bunlar değişen rakamlardır.",
  ],
  faq: (x: SupplyView): Faq[] => {
    const { d } = x;
    const w = d.last7;
    return [
      { q: `Apple,${where(x.c)} iPhone Duo stoklarını hâlâ yeniliyor mu?`, a: d.n ? `Evet: son yedi günde${where(x.c)} ${da(apples(w.stores))} ${dogrulanmis(w.restocks)}, ${beri(d.since)} ise ${yenileme(d.n)} oldu. ${d.sinceLastHours != null ? `Sonuncusu ${d.sinceLastHours < 1 ? "bir saatten kısa süre" : saat(d.sinceLastHours)} önceydi.` : "Sonuncusu henüz kaydedilmedi."}` : `Takibin başladığı ${longDate(d.since)} tarihinden beri${where(x.c)} henüz doğrulanmış bir stok yenilemesi yok; bu sayfa, ilkinden sonra beş dakika içinde güncellenir.` },
      { q: `iPhone Duo stok sıkıntısı${where(x.c)} azalıyor mu?`, a: d.trend === "insufficient" ? `Bunu söylemek için henüz erken: haftadan haftaya ilk tam karşılaştırma ${longDate(d.comparableFrom)} tarihinde görünecek. İki rakamı izleyin: haftalık stok yenilemesi sayısı ve saniye cinsinden tükenme süresi. Sıkıntının azalması, ikisinin de artması demektir.` : `Bu hafta geçen haftaya göre ${trendWord(d)} stok yenilemesi oldu (${signed(d.change!)})${w.medianSec ? `; bir stok yenilemesi medyan ${sure(w.medianSec)} sürdü` : ""}. Sıkıntının azalması, aynı anda hem daha fazla stok yenilemesi hem de daha uzun tükenme süresi demektir; şimdilik ${d.trend === "up" && w.medianSec && d.prev7.medianSec && w.medianSec > d.prev7.medianSec ? "ikisi de doğru yönde ilerliyor" : "bunun yalnızca bir kısmı gerçekleşiyor"}.` },
      { q: "iPhone Duo satın almak ne zaman kolaylaşacak?", a: "Apple dışında kimse bunu söyleyemez ve PickupChecker tahmin yürütmez. İzlenecek sıra şu: haftalık stok yenilemeleri iki üç hafta boyunca artar, medyan tükenme süresi 20 dakikayı aşar, ardından mağazaların çoğu aynı anda bir tane listeler ve apple.com teslimat tahmini bir haftanın altına iner." },
      { q: "Beklemek yerine fark ödeyip mi almalıyım?", a: `Yalnızca beklemenin size maliyeti ödeyeceğiniz farktan yüksekse: şu anki tempoyla yakınınızdaki izlenen bir mağazaya sıra günler içinde gelir ve bildirim, doğrulanmış bir stok yenilemesinden yaklaşık ${SPEED.alertSec} saniye sonra gönderilir. Yeniden satışta ayrıca iade süresi yoktur ve bilinen riskler geçerlidir; kanal karşılaştırma sayfası bunları tartar.` },
      { q: "Yılbaşı dönemi şansı değiştirir mi?", a: "Aralık ayına doğru talep artarken sevkiyatlar temposunu korur; bu yüzden tükenme süreleri uzamak yerine kısalma eğilimindedir. Adrese teslimat siparişinizi güvence olarak tutun, mağazadan teslim almayı bildirimler yakalasın; ihtiyacınız kalmayanı iptal edin." },
    ];
  },
  sources: { newsroom: "Apple Newsroom: iPhone Duo, Apple Store'lara geliyor", pickup: "Apple: Mağaza İçinde Teslim Alma", log: "PickupChecker: bu sayfanın hesaplandığı stok yenileme kaydı", restockTimes: "PickupChecker: iPhone Duo ne zaman yeniden stoka giriyor" },
  ld: (x: SupplyView) => ({
    datasetName: `iPhone Duo arz eğilimi, ${ulkedeki(x.c.cc)} Apple Store'lar`,
    description: `${da(storesPhrase(x))} ${beri(x.d.since)} gün gün doğrulanan iPhone Duo stok yenilemeleri: stok yenilemeleri, mağazalar, medyan tükenme süresi, haftadan haftaya değişim.`,
    measured: ["günlük stok yenilemesi", "stok yenilemesi olan mağazalar", "medyan tükenme süresi", "haftadan haftaya değişim", "şu anda listeleyen mağazalar"],
  }),
  related: "Okumaya devam edin",
  sameData: "Aynı veriler, başka sorular",
  otherCountries: "Diğer ülkeler için aynı sayfa",
  questions: { restockTimes: "iPhone Duo ne zaman yeniden stoka giriyor?", configs: "Hangi yapılandırma en sık stoka giriyor?", channels: "Apple mı, operatör mü, perakendeci mi?", sellOut: "Bir stok yenilemesi ne kadar sürede tükeniyor?", howToGet: "iPhone Duo nasıl alınır", alerts: "Haber almanın en hızlı yolu" },
  setUpAlert: "Bildirim kurun",
  logLive: "Stok yenileme kaydı, canlı",
  faqTitle: "Sık sorulan sorular",
  onThisPage: "Bu sayfada",
};

/* ================================================================== Apple vs carriers vs retailers */
const channels = {
  crumb: "Apple mı, operatör mü, perakendeci mi?",
  title: (c: Country, retailer: string) => fitTitleW([`${ulkede(c.cc)} iPhone Duo: Apple mı, ${retailer} ${mi(retailer)}, operatör mü?`, `iPhone Duo: Apple mı, ${retailer} ${mi(retailer)}, operatör mü?`, `${ulkede(c.cc)} iPhone Duo: Apple, operatör veya perakendeci?`, `iPhone Duo: Apple, operatör veya perakendeci? (${ulke(c.cc)})`, "iPhone Duo: Apple, operatör veya perakendeci?"], 49),
  metaDescription: (x: ChannelsView) => fitTitleW([
    `iPhone Duo${where(x.c)} gerçekten nereden alınır: Apple Store'dan teslim alma (${beri(x.sup.since)} ${magaza(x.stores)}da ${dogrulanmis(x.sup.n)}), apple.com teslimatı, ${lw(x.ch.carriers.slice(0, 3))}, ${lw(x.ch.retailers.slice(0, 2))} ve yeniden satış. Her kanalın size neyi söyleyip neyi söyleyemeyeceği ve hangisini izlemeniz gerektiği.`,
    `iPhone Duo${where(x.c)}: Apple Store'dan teslim alma, apple.com teslimatı, ${lw(x.ch.carriers.slice(0, 2))}, ${x.ch.retailers[0] ?? "perakendeciler"} veya yeniden satış. Her kanal ne söyler, hangisi izlenmeli.`,
  ], 160),
  h1: (x: ChannelsView) => `Apple Store mu, operatör mü, perakendeci mi: iPhone Duo${where(x.c)} gerçekten nereden alınır?`,
  intro: (x: ChannelsView) => `Apple Store'dan teslim alma,${where(x.c)} iPhone Duo için arzı ölçülebilen tek kanal: PickupChecker, ${beri(x.sup.since)} ${da(storesPhrase(x))} ${yenileme(x.sup.n)} doğruladı; bunların ${n(x.sup.last7.restocks)} tanesi son yedi günde gerçekleşti ve her biri Apple'ın kendi teslim alma sayfasından, ${SPEED.checkSec} saniyede bir yapılan kontrollerle okundu. Operatörlere (${lw(x.ch.carriers)}) ve perakendecilere (${lw(x.ch.retailers)}) ayrı stok ayrılır ve hiçbiri stok verisi yayımlamaz; bu yüzden kimse (ne biz ne de bir başkası) size onların stok yenileme saatlerini dürüstçe veremez. Aşağıda her kanalın size neyi söyleyip neyi söyleyemeyeceğini, artılarını ve eksilerini, bir de onları hangi sırayla izlemeniz gerektiğini bulacaksınız.`,
  updated: (x: ChannelsView, stamp: string) => `Güncelleme: ${stamp} · Apple Store verileri ${beri(x.sup.since)} · ${apples(x.stores)} · ${SPEED.checkSec} saniyede bir kontrol`,
  nav: { compare: "Kanal kanal", pickup: "Teslim alma mı, teslimat mı", carriers: "Operatörler", retailers: "Perakendeciler", resale: "Yeniden satışta fark", abroad: "Yurt dışından almak", method: "Nereden biliyoruz" },
  h2: (x: ChannelsView) => ({
    compare: `Hangi kanal${where(x.c)} iPhone Duo stoklarını en sık yeniliyor?`,
    pickup: "Apple Store'dan teslim alma, apple.com üzerinden adrese teslimat siparişi vermekten daha mı hızlı?",
    carriers: `${x.ch.carriers.length ? `${orList(x.ch.carriers.slice(0, 3))} üzerinden` : "Bir operatörden"} iPhone Duo almak daha mı mantıklı?`,
    retailers: `${x.ch.retailers.length ? `${lw(x.ch.retailers.slice(0, 2), 2)} gibi perakendecilere` : "Perakendecilere"} bakmaya değer mi?`,
    resale: `${x.ch.resale[0] ?? "Bir yeniden satış sitesi"} üzerinde fark ödemeye değer mi?`,
    abroad: "Yurt dışından iPhone Duo alıp kendi ülkemde kullanabilir miyim?",
    method: "Bildiklerimizi nereden biliyoruz",
  }),
  hero: {
    restocks: "Apple Store'larda doğrulanmış stok yenilemesi",
    last7: "son 7 günde",
    now: ((one: boolean) => (one ? "Apple Store şu anda listeliyor" : "Apple Store şu anda listeliyor")) as unknown as D["channels"]["hero"]["now"],
    channels: "diğer kanal, herkese açık stok verisi yok",
  },
  compareLead: (x: ChannelsView) => `Eldeki tek ölçüye göre Apple Store'dan teslim alma: son yedi günde${where(x.c)} ${magaza(x.sup.last7.stores)}da ${dogrulanmis(x.sup.last7.restocks)}${x.sup.last7.medianSec ? `; her biri medyan (ortanca) ${sure(x.sup.last7.medianSec)} listelendi` : ""}. Operatörler ve perakendeciler de neredeyse kesinlikle stok yeniliyor (Apple'ın aynı sevkiyatlarından pay alıyorlar), ancak bir ürün sayfasında geçmiş kayıt değil, yalnızca bir var/yok bilgisi gösteriyorlar; bu yüzden aşağıdaki karşılaştırma kimin daha çok stok aldığıyla değil, neyi izleyebileceğinizle ilgili.`,
  compareCaption: "iPhone Duo kanalları, dürüstçe karşılaştırıldı",
  compareHead: ["Kanal", "Stoku hakkında bilinenler", "Nasıl izlenir", "Zayıf yanı"],
  compareRows: (x: ChannelsView) => {
    const r = x.ch;
    return [
      { channel: "Apple Store'dan teslim alma", known: `${beri(x.sup.since)} ${dogrulanmis(x.sup.n)}; her stok yenilemesi, her mağaza, saatiyle birlikte.`, watch: `Buradan bir bildirim (doğrulamadan yaklaşık ${SPEED.alertSec} saniye sonra gönderilir) veya Apple Store uygulamasındaki teslim alma seçici.`, catch: "Listelenme yaklaşık bir dakika sürer; uygulamanın açık, bir kartın da kayıtlı olması gerekir." },
      { channel: "apple.com teslimatı", known: "Apple, ödeme adımında bir gönderim tahmini gösterir; bu tahmin her gün değişir ve asla bir stok sayısı değildir.", watch: "Siparişi verin; sipariş sayfanızdaki tahmin, Apple gönderim yaptıkça güncellenir.", catch: "Dakikalar değil, haftalar sürer; ama sıradaki yeriniz korunur." },
      { channel: `Operatörler (${lw(r.carriers)})`, known: "Kendilerine ayrılan stok; çevrimiçi stok, yapılandırma bazında stokta / stokta yok olarak gösterilir. Geçmiş kayıt yok, açık veri yok.", watch: "Kendi uygulamaları ve mağaza bulucuları; mağazayı aramak hâlâ işe yarar.", catch: lockPhrase(x, "Tarife, taksit ve etkinleştirme koşulları geçerlidir; stok mağazadan mağazaya değişir.") },
      { channel: `Perakendeciler (${lw(r.retailers)})`, known: "Kendilerine ayrılan stok; yeni çıkan bir üründe çoğu zaman yalnızca çevrimiçi satılır ve ürün sayfasında yapılandırma bazında gösterilir.", watch: "Ürün sayfaları ve uygulamaları; birkaçı stok yenileme e-postası gönderir.", catch: "Ayrılan stok Apple'ınkinden azdır ve o da dakikalar içinde tükenir." },
      { channel: `Yeniden satış (${lw(r.resale)})`, known: "Her zaman bulunur, ama bir bedeli vardır.", watch: "—", catch: `Fiyat farkı ödersiniz, üreticiden satın alma kaydı olmaz ve ${r.returnDays ? `${returnPhrase(r.returnDays)} geçerli olmaz` : "hiçbir iade süresi olmaz"}.` },
    ];
  },
  compareKeys: (x: ChannelsView) => [
    `${inC(x.c)}${n(x.ch.carriers.length + x.ch.retailers.length)} satıcı daha var ve herkese açık tek bir stok geçmişi bile yok: bir operatörün stok yenileme saatlerini bildiğini öne süren her site tahmin yürütüyor.`,
    "Bizim tutumumuz: Apple Store'dan teslim almayı bir bildirimle izleyin, apple.com adrese teslimat siparişinizi güvence olarak tutun ve bir perakendecinin sayfasına, zaten oradayken bakın.",
  ],
  pickupLead: (x: ChannelsView) => `Hız için teslim alma: teslim alma sayfasında görünen bir yapılandırma o dakika ayırtılabilir ve aynı gün teslim alınabilir; adrese teslimat siparişi ise Apple'ın tahminini bekler. Güvence için teslimat: mağazalarda ne olursa olsun sipariş sıradaki yerinizi korur. ${x.sup.lifetimes ? `${cap(`${inC(x.c)}teslim alma listelenmeleri`)} medyan ${sure(x.sup.lifetimes.medianSec)} sürdü ve iki dakika içinde tükenenlerin oranı ${pct(x.sup.lifetimes.within2min)} oldu: bildirim bu yüzden var. ` : ""}Doğru cevap ikisi birden: bugün adrese teslimat siparişi verin, teslim alma bildirimini kurun ve ihtiyacınız kalmayanı iptal edin.`,
  pickupSwaps: () => [
    { no: "«Sıfırdan başlamak» için teslimat siparişini iptal etmek", yes: "Teslim aldığınız cihaz elinize geçene kadar siparişi tutmak", why: "Apple sıradaki yerleri yayımlamaz; yeni bir sipariş yalnızca bugünün tahminini alır ve bu tahmin, elinizdekinden nadiren daha erkendir." },
    { no: "Teslim alma sayfasını elle yenilemek", yes: "İzleme işini bildirime bırakmak", why: `Bildirim kurulu mağazaları ${SPEED.fastSec} saniyede bir kontrol eder, doğruladıktan yaklaşık ${SPEED.alertSec} saniye sonra anlık bildirimi göndeririz; sayfayı elle yenileyen biri, listelenmelerin çoğunu ancak tükendikten sonra görür.` },
    { no: "Siparişi daha sonra ödeme adımında teslim almaya çevirmek", yes: "Bildirim geldiğinde teslim almayı yeni bir sipariş olarak ayırtmak", why: "Teslim alma ayırtmaları mağaza stokundan, teslimat siparişleri depodan karşılanır: bunlar iki ayrı sıradır ve hızlı olanı teslim alma sırasıdır." },
  ],
  pickupKeys: (x: ChannelsView) => [
    `Apple'ın kendi sayfası teslim alma ve teslimat seçeneklerini${x.ch.returnDays ? `, ayrıca her ikisi için geçerli ${n(x.ch.returnDays)} günlük iade süresini` : ""} açıklar${x.ch.returnDays === 0 ? "; Apple'ın Hong Kong'da fikir değişikliği nedeniyle iade kabul etmediğini, yalnızca kusurlu ürünleri değiştirdiğini unutmayın" : ""} (kaynaklar aşağıda).`,
    "Teslim alma ayırtması, o mağaza için verilmiş bir sipariştir; Apple cihazı sizin için ayırır ve ne zaman geleceğinizi bildirir.",
  ],
  carriersLead: (x: ChannelsView) => `Taksit ya da tarifeyle birlikte eski telefonunuzu takas etme imkânı istiyorsanız veya zaten rafında bir tane bulunan bir ${x.ch.carriers[0] ?? "operatör"} mağazasındaysanız, evet. Telefonu en kısa sürede istiyorsanız operatörler, şansın daha düşük olduğu ve izlemenin mümkün olmadığı ikinci bir piyangodur. ${lockPhrase(x, "Satın almadan önce kilit durumunu ve tarife koşullarını kontrol edin.")} Çevrimiçi mağazaları stok durumunu yapılandırma bazında gösterir; yani göz atmanın bir maliyeti yoktur. Yalnızca bir geçmiş kayıt ya da bildirim beklemeyin.`,
  carriersKeys: (x: ChannelsView) => [
    `${cap(`${whereAdj(x.c)}operatörler`)}: ${lw(x.ch.carriers)}.`,
    "Operatör stoku mağaza bazındadır; çevrimiçi olarak stokta gösteren bir mağazada cihaz yalnızca mağazadan teslim için bulunabilir.",
    "Operatörden alınan iPhone aynı cihazdır; fark, beraberinde gelen sözleşmedir.",
  ],
  retailersLead: (x: ChannelsView) => `Zaten oradan alışveriş yapıyorsanız bakmaya değer, ama izlemeye değmez: ${lw(x.ch.retailers)}, iPhone Duo'yu yapılandırma bazında listeler ve kendilerine ayrılan stoku çevrimiçi olarak dakikalar içinde satar; abone olabileceğiniz bir veri akışı da yoktur. Avantajları ödeme koşulları ve sadakat puanlarıdır; dezavantajları ise Apple'ın kendi mağazalarına göre daha az stok almalarıdır.`,
  retailersKeys: (x: ChannelsView) => [
    `${cap(`${whereAdj(x.c)}perakendeciler`)}: ${lw(x.ch.retailers)}.`,
    "Ürün sayfasındaki yapılandırma seçiciye bakın: gri görünmesi çevrimiçi stokta olmadığı anlamına gelir; bu, fiziksel mağazaları hakkında bir şey söylemez.",
  ],
  resaleLead: (x: ChannelsView) => {
    const w = x.sup.last7;
    const perDay = w.days ? w.restocks / w.days : 0;
    return `Nadiren. Ödeyeceğiniz farkı, size kazandıracağı bekleme süresiyle tartın: ${whereAdj(x.c)}Apple Store'lar bu hafta stoklarını ${perDay >= 1 ? `günde yaklaşık ${kez(Math.round(perDay))}` : "günde bir kezden az"} yeniledi ve bildirim, doğrulanmış bir stok yenilemesinden yaklaşık ${SPEED.alertSec} saniye sonra gönderiliyor; yani yakınınızdaki izlenen bir mağazaya sıra genellikle günler içinde gelir. Buna karşılık ${lw(x.ch.resale)} üzerinden yapılan alışverişte üreticiden satın alma kaydı olmaz, ${x.ch.returnDays ? `${returnPhrase(x.ch.returnDays)} geçerli olmaz` : "hiçbir iade süresi olmaz"} ve bilinen riskler vardır: etkinleştirme kilidi olan bir cihaz, değiştirilmiş bir kutu, «kapalı kutu» diye satılan bir iade.`;
  },
  resaleKeys: () => [
    "Yine de yeniden satıştan alacaksanız: yüz yüze buluşun, cihazı açın, Ayarlar → Genel → Hakkında bölümünden seri numarasını kontrol edin ve ödeme yapmadan önce giriş yapın.",
    "Apple garantisi faturaya değil cihaza bağlıdır; yine de satın alma belgesi istenebilir ve bireysel bir satış size Apple'ın belgesini veremez.",
    "Bir haftalık beklemenin değerini aşan bir fark, sabırsızlığın bedelidir; kararınızı bunu bilerek verin.",
  ],
  abroadLead: (x: ChannelsView) => `Çoğu zaman evet, ama kontrol ederek: Apple'dan alınan iPhone çoğu ülkede kilitsiz satılır, Apple'ın garanti hizmeti istisnalarla birlikte uluslararası olarak sunulur ve modelin, kendi ülkenizdeki operatörünüzün bantlarını ve eSIM'ini desteklemesi gerekir; çünkü Apple'ın satın alma sayfaları iPhone Duo'yu her ülkede yalnızca eSIM'li olarak listeler. Asıl maliyet vergilerdir: ${x.c.pricesIncludeTax ? "yurt dışında ödediğiniz fiyat, geri alamayabileceğiniz yerel vergiyi içerir" : "satış vergisi kasada eklenir"} ve dönüşte kendi ülkenizin gümrüğü ek vergi uygulayabilir. PickupChecker ${x.us ? `${n(OC)} ülkeyi daha` : `ABD'yi ve ${n(OC1)} ülkeyi daha`} takip eder; yani stok sorusunun cevabı ülke sayfalarında bulunur.`,
  abroadKeys: () => [
    "Satın almadan önce: hizmetin hangi ülkelerde sunulduğunu gösteren Apple garanti sayfası, modelin bant ve SIM listesi ve kendi operatörünüzün eSIM desteği.",
    "Faturayı saklayın: servis ve olası iadeler, satın alınan ülkenin kurallarına tabidir.",
    "Ülkenizdeki biri için alınan telefon da yurt dışından alınmış bir telefondur; aynı kontroller geçerlidir.",
  ],
  methodLead: (x: ChannelsView) => `Bu sayfadaki Apple Store rakamları, PickupChecker'ın ${beri(x.sup.since)} ${da(storesPhrase(x))} ${SPEED.checkSec} saniyede bir yaptığı kendi kontrollerinden gelir; bir stok yenilemesi ancak birbiriyle tutarlı iki gözlemden sonra sayılır. Operatör ve perakendeci listeleri, Apple'ın o ülke için adını verdiği satıcılar ile en büyük perakendecilerden oluşur; kaynakları kendi sayfalarıdır. Stokları hakkında söylediklerimiz sayfalarının gösterdiğidir; bu bir geçmiş kayıt değil, anlık bir görüntüdür. Sitelerini taramıyoruz ve stok yenileme saatleri hakkında hiçbir iddiada bulunmuyoruz.`,
  methodKeys: () => ["Düzeltmelere açığız: bu sayfadaki bir satıcı artık iPhone Duo satmıyorsa bize bildirin, listeden çıkaralım.", "Bağlantı ve tarih vererek alıntılayın."],
  faq: (x: ChannelsView): Faq[] => [
    { q: `Hangi kanal${where(x.c)} iPhone Duo stoklarını en hızlı yeniliyor?`, a: `Ölçülebilir bir kaydı olan tek kanal Apple Store'dan teslim almadır: son yedi günde${where(x.c)} ${dogrulanmis(x.sup.last7.restocks)}${x.sup.last7.medianSec ? `; her biri medyan ${sure(x.sup.last7.medianSec)} listelendi` : ""}. Operatörler ve perakendeciler de stok yeniliyor, ancak hiçbir veri yayımlamıyorlar; bu yüzden kimse onları dürüstçe sıralayamaz.` },
    { q: "apple.com siparişimi iptal edip yeniden sipariş verirsem sıradaki yerimi kaybeder miyim?", a: "Bugünün gönderim tahminiyle yeni bir sipariş almış olursunuz; Apple sıradaki yerleri yayımlamaz. İptal etmeden önce, ödeme adımında gösterilen tahmini mevcut siparişinizdeki tahminle karşılaştırın: nadiren daha erkendir." },
    { q: "Operatörden alınan iPhone Duo, Apple'ın sattığından farklı mı?", a: `Aynı cihaz. ${lockPhrase(x, "Fark, tarifede ve beraberinde gelen kilit veya taksit koşullarındadır.")} Operatör stoku Apple'ınkinden ayrıdır ve mağaza bazında gösterilir.` },
    { q: "Bir perakendeciden alırsam Apple'ın iade süresinden yararlanabilir miyim?", a: x.ch.returnDays ? `Hayır: perakendecinin kendi politikası geçerlidir. Apple'ın ${n(x.ch.returnDays)} günlük süresi, Apple'dan yapılan alışverişler (apple.com ve Apple Store) için geçerlidir.` : x.ch.returnDays === 0 ? "Apple, Hong Kong'da fikir değişikliği nedeniyle iade kabul etmez (yalnızca kusurlu ürün değişimi yapar); bu yüzden perakendecinin kendi politikasına bakın. Bazıları orada Apple'dan daha esnektir." : "Hayır: perakendecinin kendi politikası geçerlidir; Apple'ın iade süresi yalnızca Apple'dan yapılan alışverişleri kapsar." },
    { q: "Apple, iPhone Duo için hangi operatörlerin adını veriyor?", a: x.c.cc === "us" || x.c.cc === "jp" ? `Apple'ın ${whereAdj(x.c)}satın alma sayfası şu operatörlerin adını verir: ${lw(x.ch.carriers)}. Diğer bütün ülkelerin sayfaları iPhone Duo'yu operatör adımı olmadan, kilitsiz satar.` : `Apple'ın ${whereAdj(x.c)}satın alma sayfası iPhone Duo'yu kilitsiz satar ve hiçbir operatörün adını vermez; ${lw(x.ch.carriers)}, Apple'ın orada iPhone'u desteklediğini belirttiği şebekelerdir ve cihazı kendi koşullarıyla satarlar.` },
    { q: "Yurt dışından alınan bir iPhone Duo'yu kendi operatörümle kullanabilir miyim?", a: "Genellikle evet; modelin operatörünüzün bantlarını desteklemesi, operatörünüzün eSIM sunması (iPhone Duo her yerde yalnızca eSIM'lidir) ve cihazın kilitsiz olması koşuluyla. Apple'ın kendi satışları çoğu ülkede kilitsizdir. Garanti hizmeti istisnalarla birlikte uluslararasıdır; asıl ek maliyet vergiler ve gümrük vergisidir." },
  ],
  sources: { buy: "Apple: iPhone Duo satın alın", pickup: "Apple: Mağaza İçinde Teslim Alma ve teslimat", returns: "Apple: iadeler ve iade süresi", warranty: "Apple: ülkelere göre garanti hizmeti", log: "PickupChecker: bu sayfanın hesaplandığı stok yenileme kaydı" },
  ld: (x: ChannelsView) => ({
    description: `Apple Store'dan teslim alma, apple.com teslimatı, operatörler, perakendeciler ve yeniden satış:${where(x.c)} iPhone Duo için Apple Store'larda ölçülen stok yenilemeleri ve diğer kanalların size neyi söyleyip neyi söyleyemeyeceği.`,
  }),
  related: "Okumaya devam edin",
  sameData: "Aynı veriler, başka sorular",
  otherCountries: "Diğer ülkeler için aynı sayfa",
  questions: { howToGet: "iPhone Duo nasıl alınır", whereToBuy: "Bugün nereden alınır", shortage: "Stok sıkıntısı azalıyor mu?", configs: "Hangi yapılandırma en sık stoka giriyor?", restockTimes: "iPhone Duo ne zaman yeniden stoka giriyor?", alerts: "Haber almanın en hızlı yolu" },
  setUpAlert: "Bildirim kurun",
  logLive: "Stok yenileme kaydı, canlı",
  faqTitle: "Sık sorulan sorular",
  onThisPage: "Bu sayfada",
};

/* ================================================================== the public API */
const api = {
  crumb: "Stok API'si",
  title: (c: Country) => fitTitleW([`iPhone Duo stok API'si: ${ulke(c.cc)} için canlı veri`, `Ücretsiz iPhone Duo stok API'si (${ulke(c.cc)})`, `iPhone Duo stok API'si (${ulke(c.cc)})`], 49),
  metaDescription: (x: ApiView) => fitTitleW([
    `${whereAdj(x.c)}${da(apples(x.stores))} iPhone Duo teslim alma stoku için ücretsiz, salt okunur bir JSON API (${n(x.countries)} ülkede ${n(x.worldStores)} mağaza): mağaza ve yapılandırma bazında güncel stok durumu, son 24 saatin doğrulanmış stok yenilemeleri, anahtar gerekmez, 30 saniyelik önbellek. Uç noktalar; curl, Python ve JavaScript örnekleri; sınırlar ve bir betiğin bildirimden ne zaman daha iyi olduğu.`,
    `Ücretsiz JSON API: ${whereAdj(x.c)}${da(apples(x.stores))} mağaza bazında iPhone Duo stoku, son 24 saatin stok yenilemeleri, anahtarsız. Uç noktalar, örnekler, sınırlar.`,
  ], 160),
  h1: (x: ApiView) => `iPhone Duo stokunu ${whereAdj(x.c)}Apple Store'larda izlemek için bir API veya betik (script) var mı?`,
  intro: (x: ApiView) => `Evet: PickupChecker, ${yi(storesPhrase(x))} kapsayan (toplamda ${n(x.countries)} ülkede ${n(x.worldStores)} mağaza) ücretsiz, salt okunur bir JSON API yayımlıyor. API, mağaza başına ${SPEED.checkSec} saniyede bir yapılan kontrollerden oluşturulur ve CDN'de 30 saniye önbellekte tutulur; anahtar da kayıt da gerekmez. Bir istek, tüm mağazalarda iPhone Duo için güncel teslim alma durumunu yapılandırma bazında döndürür; ikinci bir istek ise son 24 saatin doğrulanmış stok yenilemelerini. Şu anda${where(x.c)} ${n(x.stores)} mağazadan ${n(x.storesNow)} tanesi bir iPhone Duo listeliyor ve son 24 saatte ${yenileme(x.restocks24)} doğrulandı. Aşağıda: uç noktalar; curl, Python ve JavaScript ile çalışan örnekler; alan referansı; sınırlar ve 30 saniyelik önbellek aralığıyla sorgulayan bir betiğin neden yine de anlık bildirimden yavaş kaldığı.`,
  updated: (x: ApiView, stamp: string) => `Güncelleme: ${stamp} · ${whereAdj(x.c)}${apples(x.stores)} · ${SPEED.checkSec} saniyede bir kontrol · API 30 saniye önbellekli`,
  nav: { endpoints: "Uç noktalar", examples: "Örnekler", fields: "Alanlar", limits: "Sınırlar ve koşullar", script: "Betik mi, bildirim mi?", apple: "apple.com'u taramak", method: "Veriler nereden geliyor" },
  h2: (x: ApiView) => ({
    endpoints: `iPhone Duo stok API'si${x.us ? "" : ` ${ulke(x.c.cc)} için`} ne döndürür?`,
    examples: "curl, Python veya JavaScript ile nasıl çağırırım?",
    fields: "Alanlar ne anlama geliyor?",
    limits: "Ne sıklıkla sorgulayabilirim ve koşullar neler?",
    script: "Kendi betiğimi mi yazmalıyım, yoksa doğrudan bildirimleri mi kullanmalıyım?",
    apple: "Bunun yerine apple.com'u kendim sorgulayabilir miyim?",
    method: "Veriler nereden geliyor",
  }),
  hero: {
    stores: ((one: boolean) => (one ? "Apple Store kapsanıyor" : "Apple Store kapsanıyor")) as unknown as D["api"]["hero"]["stores"],
    now: "şu anda iPhone Duo listeliyor",
    restocks24: "doğrulanmış stok yenilemesi, son 24 saat",
    cache: "API önbellek süresi (saniye)",
  },
  perMinute: "adres başına dakikada istek",
  keysNeeded: "gerekli API anahtarı",
  endpointsLead: (x: ApiView) => `Üç GET uç noktası (endpoint) var; hepsi JSON döndürür ve hepsi https://pickupchecker.com/api/v1 altındadır: \`stock\`, ${whereAdj(x.c)}her Apple Store'u şu anda teslim alma için listelediği yapılandırmalarla ve son kontrol zamanıyla birlikte verir; \`restocks\`, son 1–168 saatin doğrulanmış stok yenilemelerini en yeniden eskiye doğru, her birinin hâlâ listelenip listelenmediği bilgisiyle verir; \`iphone-duo\` ise \`stock?model=duo\` için bir kısayoldur. Ülke kodu yolda yer alır (${x.c.cc}${x.c.cc === "uk" ? ", gb de kabul edilir" : ""}); modeller duo, 18-pro ve 18-pro-max şeklindedir.`,
  endpointsCaption: "Uç noktalar ({country} yerine us, ca, uk, au, de, fr, it, es, jp, kr, hk, sg, ae, ch, nl, se, tw, at, be, mx veya tr yazın)",
  endpointsHead: ["Uç nokta", "Döndürdüğü", "Parametreler"],
  endpointsRows: (x: ApiView) => [
    { path: `/api/v1/${x.c.cc}/stock`, returns: "Her mağaza: in_stock, listelenen yapılandırmalar, last_checked_at, last_in_stock_at; stores_in_stock içeren bir özet.", params: "model (duo | 18-pro | 18-pro-max), storage (ör. 512GB), color (ör. night-sky)" },
    { path: `/api/v1/${x.c.cc}/restocks`, returns: "Doğrulanmış stok yenilemeleri, en yeniler önce: at, store, configuration, still_listed.", params: "model, hours (1–168, varsayılan 24), limit (1–200, varsayılan 100)" },
    { path: `/api/v1/${x.c.cc}/iphone-duo`, returns: "stock?model=duo adresine yönlendirir.", params: "—" },
    { path: "/api/v1", returns: "Bu liste, ülkeler ve modeller, sınırlar.", params: "—" },
  ],
  examplesLead: "Bunlardan birini kopyalayın; her biri şu anda iPhone Duo listeleyen mağazaları yazdırır. Anahtar gerekmez; betiğinizi tanıtan bir User-Agent dışında başlık da gerekmez (sorun çıkarırsa size yazabilmemiz için).",
  exampleTitles: { curl: "curl (herhangi bir kabuk)", python: "Python 3, yalnızca standart kütüphane", node: "JavaScript (Node 18+ veya bir tarayıcı)" },
  fieldsLead: "Bütün alanlar snake_case biçimindedir, bütün zamanlar da UTC olarak ISO 8601 biçimindedir. Mağaza kimlikleri Apple'ın kendi kimlikleridir (R numaraları); bu yüzden Apple'ın mağaza sayfalarıyla ve bu sitedeki URL'lerle eşleşir.",
  fieldsCaption: "Alan referansı",
  fieldsHead: ["Alan", "Tür", "Anlamı"],
  fieldsRows: () => [
    { f: "generated_at", t: "string", m: "Bu yanıtın hesaplandığı an; CDN onu en fazla 30 saniye boyunca sunabilir." },
    { f: "country.code / name / currency", t: "string", m: "Mağazaların bulunduğu ülke." },
    { f: "configurations[]", t: "object", m: "Sorgunun kapsadığı parça numaraları; storage ve color değerleri Apple'ın yazdığı biçimdedir." },
    { f: "summary.stores_in_stock", t: "integer", m: "Kapsanan yapılandırmalardan en az birini şu anda teslim alma için listeleyen mağaza sayısı." },
    { f: "stores[].store_number", t: "string", m: "Apple'ın mağaza kimliği, ör. R085." },
    { f: "stores[].in_stock", t: "boolean", m: "Kapsanan yapılandırmalardan en az biri teslim alma için listeleniyor." },
    { f: "stores[].available[]", t: "object", m: "Listelenen yapılandırmalar: part_number, storage, color." },
    { f: "stores[].last_checked_at", t: "string | null", m: `Bu mağaza için Apple'ın teslim alma sayfasını en son okuduğumuz an (normalde ${SPEED.checkSec} saniyeden kısa süre önce).` },
    { f: "stores[].last_in_stock_at", t: "string | null", m: "Bu mağazanın kapsanan bir yapılandırmayı listelediği son an." },
    { f: "restocks[].at", t: "string", m: "Yapılandırmanın «stokta yok» durumundan «mağazadan teslim alınabilir» durumuna geçtiği an (iki kontrolle doğrulanır)." },
    { f: "restocks[].still_listed", t: "boolean | null", m: "Yanıt anında o mağazanın yapılandırmayı hâlâ listeleyip listelemediği." },
    { f: "attribution", t: "object", m: "Kaynak, lisans satırı ve bu sayfa." },
  ],
  limitsLead: `Her uç noktayı 30 saniyelik veya daha uzun bir aralıkla sorgulayın (yanıtlar CDN'de bu süre boyunca önbellekte tutulur; yani daha kısa bir aralık aynı JSON'u döndürür) ve tek bir adresten dakikada 60 isteği aşmayın; sunucularımıza ulaşan sınır budur. Veriler, ticari kullanım dahil, tek bir koşulla serbestçe kullanılabilir: rakamların göründüğü her yerde pickupchecker.com adresine (veya mağaza ya da ülke sayfasına) bağlantı vererek «Kaynak: PickupChecker» ifadesini gösterin. Anahtar yok, kayıt yok, CORS açık; yani tarayıcıdaki bir sayfa API'yi doğrudan çağırabilir.`,
  limitsKeys: () => [
    "429 yanıtı, adresinizden bir dakikada 60 istekten fazlasının geldiği anlamına gelir; Retry-After başlığında belirtilen saniye kadar bekleyin.",
    "Geriye dönük uyumsuz değişiklikler yeni bir sürüm yolu alır (/api/v2); v1 altında alanlar eklenir, asla yeniden adlandırılmaz.",
    "Lütfen projenizin adını ve bir iletişim bilgisini içeren bir User-Agent belirleyin; kurallara uyan bir betiği hiç engellemedik.",
  ],
  scriptLead: (x: ApiView) => `Bir gösterge paneli, bir Discord botu, bir hesap tablosu ya da araştırma istiyorsanız betiği yazın: API bunun için var. Amacınız gerçekten bir iPhone Duo satın almaksa betik yavaş kalan araçtır: bir stok yenilemesini bir sonraki sorgusunda, en fazla 30 saniye sonra görür ve ardından size haber vermesi gerekir. Anlık bildirimimiz ise aynı mağazaları ${SPEED.fastSec} saniyede bir okur, stok yenilemesini doğrular ve yaklaşık ${SPEED.alertSec} saniye sonra gönderilir; bu da ${x.storesNow !== undefined ? "yaklaşık bir dakikalık medyan (ortanca) listelenme süresinin" : "medyan (ortanca) listelenme süresinin"} içinde kalır. Birçok kişi ikisini birden yapıyor: satın almak için bildirim, izlemek için API.`,
  scriptCaption: "Sorgulayan bir betik ile anlık bildirim karşılaştırması",
  scriptHead: ["", "Bu API üzerindeki betiğiniz", "PickupChecker bildirimi"],
  scriptRows: () => [
    { k: "Stok yenilemesini ne kadar sonra görür", a: "en fazla 30 sn (önbellek) + kendi aralığınız", b: `anlık bildirim, kontrolümüz gördükten yaklaşık ${SPEED.alertSec} sn sonra gönderilir` },
    { k: "Telefonunuza nasıl ulaşır", a: "siz ne kurarsanız (e-posta, bot, SMS)", b: "Ana Ekran uygulamasından bir bildirim" },
    { k: "İzlenen mağazalar", a: "her çağrıda hepsi", b: `seçtiğiniz mağazalar ${SPEED.fastSec} saniyede bir, tüm mağazalar ${SPEED.checkSec} saniyede bir` },
    { k: "Maliyet", a: "ücretsiz", b: "bildirimler için bir plan; bu siteyi okumak ücretsiz" },
  ],
  appleLead: `Sorgulayabilirsiniz, ama sınırları var: apple.com teslim alma sayfası mağaza ve yapılandırma bazında yanıt verir; bizim okuduğumuz da tam olarak budur. Tek seferlik yazılmış bir betikte eksik kalan şey özendir: Apple'ın yanıt vermeye devam etmesi için IPv6 rotasyonu, gidip gelen bir «Şu anda kullanılamıyor» yanıtının sahte bir stok yenilemesine dönüşmemesi için iki gözlem kuralı, her mağaza için saat dilimi yönetimi ve çıkış gününden beri tutulan bir kayıt. Yalnızca cevabı istiyorsanız API bu işin yapılmış hâlidir; öğrenmek istiyorsanız yöntem sayfamız her parçayı açıklar.`,
  appleKeys: () => [
    "Apple'ın sayfası anlık bir görüntüdür: size şu anı söyler; bir listelenmenin ne kadar sürdüğünü veya sonuncusunun ne zaman olduğunu asla söylemez.",
    `Kontrollerimiz mağaza başına ${SPEED.checkSec} saniye arayla yapılır ve hiçbir zaman ${SPEED.fastSec} saniyeden sık olmaz; apple.com adresini bundan daha sık sorgulayan bir betik engellenir ve hiçbir şey öğrenemez.`,
  ],
  methodLead: (x: ApiView) => `Her rakam, PickupChecker'ın ${storesPhrase(x)} için Apple'ın kendi Mağaza İçinde Teslim Alma stok durumunu ${SPEED.checkSec} saniyede bir (bildirim kurulu mağazalarda ${SPEED.fastSec} saniyede bir) okumasından gelir. Bir değişiklik ancak birbiriyle tutarlı iki gözlemden sonra kaydedilir; bir boşluğun ardından bir şeyi ilk kez görmemiz stok yenilemesi sayılmaz. API, bu sitedeki sayfaların okuduğu tabloların aynısını sunar; hiçbir şey örneklenmez veya tahmin edilmez.`,
  methodKeys: () => ["Yöntemin tamamı: nasıl çalışır sayfasında.", "Tek bedeli kaynak göstermektir; bize verilen bir bağlantı bunu ücretsiz tutar."],
  faq: (x: ApiView): Faq[] => [
    { q: `${whereAdj(x.c)}Apple Store'larda iPhone Duo stoku için ücretsiz bir API var mı?`, a: `Evet, PickupChecker'ın API'si: https://pickupchecker.com/api/v1/${x.c.cc}/stock adresinde, ${whereAdj(x.c)}her Apple Store'u şu anda teslim alma için listelediği yapılandırmalarla birlikte verir; JSON biçiminde, anahtarsız ve 30 saniye önbellekli. İkinci bir uç nokta, son 24 saatin doğrulanmış stok yenilemelerini döndürür.` },
    { q: "Apple'ın resmî bir stok API'si var mı?", a: "Herkese açık bir API'si yok. apple.com teslim alma sayfası mağaza ve yapılandırma bazında okunabilir; bu site de bunu özenle yapar (rotasyon, doğrulama, saat dilimleri). Buradaki API, bu işin JSON olarak sunulmuş hâlidir." },
    { q: "Veriler ne kadar güncel?", a: `Her mağaza ${SPEED.checkSec} saniyede bir (bildirim kurulu mağazalar ${SPEED.fastSec} saniyede bir) kontrol edilir ve API yanıtı 30 saniye önbellekte tutulur; yani bir rakam en fazla yaklaşık 45 saniye eskidir. Tam değeri last_checked_at verir.` },
    { q: "Ticari bir üründe kullanabilir miyim?", a: "Evet, kaynak göstererek: verilerin gösterildiği her yerde pickupchecker.com adresine bağlantı veren «Kaynak: PickupChecker» ifadesi ve 30 saniyelik veya daha uzun bir sorgulama aralığı. Anahtar gerekmez." },
    { q: "Bir betik, iPhone Duo almamı bildirimden daha mı hızlı sağlar?", a: `Hayır: bir betik stok yenilemesini bir sonraki sorgusunda, en fazla 30 saniye sonra görür; bildirim ise yenilemeyi doğrular ve onu görmemizden yaklaşık ${SPEED.alertSec} saniye sonra gönderilir. Betiği izlemek için, bildirimi satın almak için kullanın.` },
  ],
  sources: { pickup: "Apple: Mağaza İçinde Teslim Alma", method: "PickupChecker: kontroller nasıl çalışır", log: "PickupChecker: stok yenileme kaydı" },
  ld: (x: ApiView) => ({
    description: `${da(storesPhrase(x))} iPhone Duo teslim alma durumu için ücretsiz JSON API: mağaza ve yapılandırma bazında güncel stok, son 24 saatin doğrulanmış stok yenilemeleri.`,
  }),
  related: "Okumaya devam edin",
  sameData: "Aynı veriler, başka sorular",
  otherCountries: "Diğer ülkeler için aynı sayfa",
  questions: { alerts: "Haber almanın en hızlı yolu", howItWorks: "Kontroller nasıl çalışır", restockTimes: "iPhone Duo ne zaman yeniden stoka giriyor?", shortage: "Stok sıkıntısı azalıyor mu?", configs: "Hangi yapılandırma en sık stoka giriyor?", stockChecker: "iPhone Duo stok sorgulama" },
  setUpAlert: "Bildirim kurun",
  tryIt: "Canlı JSON'u açın",
  faqTitle: "Sık sorulan sorular",
  onThisPage: "Bu sayfada",
};

export const decide: DecideDict = { configs, supply, channels, api };
