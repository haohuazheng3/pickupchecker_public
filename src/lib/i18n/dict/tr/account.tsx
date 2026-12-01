/**
 * Turkish (Türkiye): account — the dashboard, its restock modules, /install, /checkout/success and /pricing. Plan
 * names and dollar amounts stay as they are (billing is in USD everywhere). Counted nouns stay singular
 * ("10 bildirim", "3 mağaza"); "mağazanız" is the member's store(s), "mağazanızda" at them.
 */
import type { Dict } from "../en";
import { ALL_STORES } from "@/lib/apple/catalog";
import { ALL_CODES } from "@/lib/apple/countries";
import { n, magaza, yenileme } from "./words";
import type { ReferralStrings } from "@/lib/referralLink";

/** "mağazanız" / "3 mağazanız" → "mağazanızda": the word always ends the same way, so the suffix is fixed. */
const atYours = (yours: string): string => `${yours}da`;

export const account: Dict["account"] = {
  loading: "Yükleniyor",
  meta: { title: "Bildirimlerim" },
  signedInAs: (email: string) => `${email} olarak giriş yapıldı`,
  title: "Bildirimlerim",
  units: { s: "sn", min: "dk", taps: "dokunuş" },

  source: {
    title: "PickupChecker'ı nereden duydunuz?",
    lead: "Tek dokunuş yeterli.",
    friend: "Arkadaş veya aile",
    other: "Diğer",
    otherAsk: "Nereden? Örn. bir forum veya haber sitesi",
    send: "Gönderin",
    close: "Kapatın",
  },

  referral: {
    chip: "Arkadaş davet edin · %50 nakit ödül",
    chipReady: "Hazır: {amount}",
    title: "Arkadaşınızı davet edin, %50 nakit ödül kazanın",
    lead: "Arkadaşınızın ilk 30 gününde ödediği tutarın yarısı nakit olarak sizin olur: Plus için {plus}, Pro için {pro}, Max için {max}.",
    linkLabel: "Bağlantınız",
    copy: "Bağlantıyı kopyalayın",
    copied: "Kopyalandı",
    share: "Paylaşın",
    shareText: "Apple Store mağazalarındaki iPhone stok bildirimleri için PickupChecker kullanıyorum. Bağlantım:",
    stats: { signups: "Kaydolan", paying: "Satın alan", pending: "Beklemede", available: "Hazır", paidOut: "Ödenen" },
    pendingNote: "Bir ödül, kaynaklandığı ödemeden {days} gün sonra kesinleşir.",
    payout: {
      title: "Ödemenizi alın",
      below: "En düşük ödeme tutarı: {min}.",
      method: "Nereye gönderelim?",
      paypalHint: "PayPal e-posta adresi",
      venmoHint: "@username",
      cashappHint: "$cashtag",
      usOnly: "Venmo ve Cash App: yalnızca ABD hesapları.",
      request: "Talep edin: {amount}",
      sending: "Gönderiliyor…",
      requested: "{date} tarihinde {amount} talep edildi. Alıcı: {method} {handle}. Ödemeler elle gönderilir ve 3 ila 5 iş günü sürer.",
      errHandle: "Bu, bir {method} hesabı gibi görünmüyor. Kontrol edip tekrar deneyin.",
      errMinimum: "En düşük ödeme tutarı: {min}.",
      errOpen: "Yolda olan bir ödemeniz zaten var.",
      errGeneric: "İşlem tamamlanamadı. Biraz sonra tekrar deneyin.",
    },
    rulesTitle: "Kurallar",
    rules: [
      "Yalnızca yeni müşteriler: hesap sizin bağlantınız üzerinden oluşturulmalıdır.",
      "Kendi hesaplarınız kazanç sağlamaz.",
      "İade edilen veya itiraz edilen bir ödeme kazanç sağlamaz.",
      "Yalnızca ilk 30 gün sayılır: ilk ay ve o ay içinde yapılan plan yükseltmesi.",
    ],
    terms: "Koşulların tamamı",
    history: "Ödülleriniz",
    state: { pending: "{date} tarihine kadar beklemede", available: "hazır", requested: "ödeme talep edildi", paid: "ödendi", void: "iptal edildi" },
    close: "Kapatın",
  } as ReferralStrings,

  plan: {
    title: "Plan",
    none: "Henüz plan yok: bildirimler kapalı",
    summary: (plan: string, on: number, limit: number) => `${plan} · ${n(on)}/${n(limit)} bildirim açık`,
    renews: (date: string) => ` · ${date} tarihinde yenilenir`,
    ends: (date: string) => ` · ${date} tarihinde sona erer`,
  },

  sent: {
    title: "Gönderilen bildirimler",
    last: (ago: string) => `Sonuncusu ${ago}`,
    none: "Henüz bir şey gönderilmedi",
    empty: "Henüz bir şey gönderilmedi.",
    channel: { push: "bildirim", email: "e-posta" } as Record<string, string>,
    status: { sent: "gönderildi", delivered: "teslim edildi", failed: "başarısız", skipped: "atlandı" } as Record<string, string>,
  },

  fast: {
    title: "20 saniyede ayırtın",
    sub: "son dört dokunuş dışındaki her şeyi şimdi yapın",
    lasts: "bir Duo'nun listede kaldığı tipik süre",
    push: "doğrulandı → anlık bildirim gönderildi (ulaşması ölçülmez)",
    tapsLeft: "bildirim geldiğinde size kalan",
    steps: [
      { title: "Zaman aralığınızı bulun", hint: "mağazalarınızın saatleri aşağıda · 10 dk önce hazır olun" },
      { title: "Apple'da ödemeyi hazırlayın", hint: "tam depolama alanı ve renk → Teslimat ve Teslim Alma" },
      { title: "Koşulları onaylayın · veya kilitsiz alın", hint: "kilitsiz ve tek seferde ödenmiş: işaretlenecek kutu yok" },
      { title: "Ekranı açık tutun", hint: "Otomatik Kilit → Asla · 10–15 dakikada bir dokunun" },
      { title: "Bildirim: okuyun, dokunmayın", hint: "Teslim Alma → belirtilen mağaza → ilk zaman aralığı → Apple Pay" },
    ],
    guide: "2 dakikalık rehber",
    window: "Stok yenileme aralığınız",
  },

  restock: {
    /** "Restock by restock" on the dashboard: each restock against the member's alerts (lib/alertMarks.ts). */
    mark: { delivered: "Bildirim teslim edildi", sent: "Bildirim gönderildi", other: "Bildirimlerinizde yok", before: "Bildiriminizden önce" },
    title: "Mağazalarınız ne zaman stok yeniliyor",
    anyIphone: "iPhone",
    and: " ve ",
    yours: (k: number) => (k === 1 ? "mağazanız" : `${n(k)} mağazanız`),
    Yours: (k: number) => (k === 1 ? "Mağazanız" : `${n(k)} mağazanız`),
    otherStores: (k: number) => `${n(k)} diğer mağaza`,
    // {zone} is Intl's full name ("Türkiye Standart Saati"): it stands alone or in parentheses, never suffixed.
    meta: (what: string, stores: number, days: number, zone: string) => `${what} · ${magaza(stores)} · son ${n(days)} gün · ${zone}`,
    busiest: (yours: string, then: string | null) => (then ? `${atYours(yours)} en yoğun saat · ardından ${then}` : `${atYours(yours)} en yoğun saat`),
    busiestArea: (stores: number, zone: string) => `${n(stores)} mağazanın tümünde en yoğun saat (${zone})`,
    next: (inHours: number) => `sıradaki aralık · ${inHours === 0 ? "bu saat içinde" : `${n(inHours)} sa sonra`}`,
    typical: "tükenmeden önce listede kaldığı tipik süre",
    count: (yours: string, days: number, total: number, pattern: boolean) => (total === 0 ? `${atYours(yours)} henüz stok yenilemesi yok · son ${n(days)} gün` : `${atYours(yours)} stok yenilemesi · son ${n(days)} gün${pattern ? "" : " · bir düzen için çok az"}`),
    byHour: (busiestInGreen: boolean) => `Saate göre${busiestInGreen ? " · en yoğun saatler yeşil" : ""}`,
    byWeekday: (busiest: string | null) => `Haftanın gününe göre${busiest ? ` · en yoğun gün: ${busiest}` : ""}`,
    hourChart: (yours: string, zone: string, items: string) => `${atYours(yours)} saate göre stok yenilemeleri (${zone}): ${items}`,
    weekdayChart: (yours: string, items: string) => `${atYours(yours)} haftanın gününe göre stok yenilemeleri: ${items}`,
    chartItem: (label: string, k: number, reported: number) => `${label} ${n(k)}${reported ? ` (+${n(reported)}, diğer takip sitelerine göre)` : ""}`,
    barTitle: (label: string, k: number, yours: string, area: { n: number; zone: string } | null, reported: number) =>
      `${label}: ${atYours(yours)} ${yenileme(k)}${area ? ` · aynı saat dilimindeki mağazalarda ${n(area.n)} (${area.zone})` : ""}${reported ? ` · diğer takip sitelerine göre ${n(reported)}` : ""}`,
    now: "şimdi",
    allZone: (stores: number, zone: string) => `${n(stores)} mağazanın tümü (${zone})`,
    reportMarkBars: "Kesikli çizgi",
    reportMarkDots: "İçi boş noktalar",
    sellTitle: "Ne kadar sürede tükeniyor",
    sellMeta: (what: string, stores: number, days: number) => `${what} · ${magaza(stores)} · son ${n(days)} gün`,
    sellLabel: (yours: string) => atYours(yours),
  },

  success: {
    metaTitle: "Bildirimler açık",
    isOn: (plan: string) => `${plan} etkin`,
    yourPlan: "Planınız",
    received: "Ödeme alındı",
    onPlan: (limit: number) => `Planınızda ${n(limit)} bildirim var.`,
    planOn: "Planınız etkin.",
    pending: "Aboneliğiniz bir dakika içinde hesabınızda görünecek.",
    open: "Bildirimlerimi aç",
    another: "Başka bir bildirim ekleyin",
    saved: (k: number) => `${n(k)} bildirim kaydedildi · Stripe makbuzu`,
    pushOn: "Bildirimler",
    pushNext: "Sıradaki adım: telefonunuzda bildirimler",
  },

  install: {
    metaTitle: "Uygulamayı yükleyin: Ana Ekranınızda stok bildirimleri",
    metaDescription: "PickupChecker'ı Ana Ekranınıza ekleyin; yakınınızda bir iPhone Duo, 18 Pro veya Pro Max mağazadan teslim alınabilir olduğu anda bildirim alın.",
  },

  pricing: {
    metaTitle: "Fiyatlar: 10 bildirim $5, 20 bildirim $10, 50 bildirim $20",
    metaDescription: "Mağazadan teslim alınacak iPhone'lar için stok bildirimleri: mağazalarınız 5 saniyede bir kontrol edilir, stok yenilemesinden yaklaşık 3 saniye sonra anlık bildirim gönderilir. Plus aylık $5 (10 bildirim), Pro $10 (20), Max $20 (50). İstediğiniz zaman iptal edin.",
    title: "Fiyatlar",
    lead: "**Bir bildirim = bir mağaza × tam olarak bir iPhone.** Stoklara bakmak ücretsiz.",
    chips: [`${ALL_CODES.length} ülkede ${n(ALL_STORES.length)} Apple Store`, "İstediğiniz zaman iptal edin", "Kart veya Link"],
    speedTitle: "Ne kadar hızlı? Planlanan ve ölçülen",
    speedAnswer: (v) => `Bildirimlerinizin işaret ettiği mağazalar, plana göre 5 saniyede bir kontrol edilir. ABD'de son 7 günde yapılan ölçümlerde, böyle bir mağaza için iki yanıt arasındaki süre medyan (ortanca) değerde **${v.p50}**, 95. yüzdelikte ${v.p95} oldu. Tüm planlarda kontrol sıklığı aynıdır.`,
    speedPlanned: "Bildirimlerinizin işaret ettiği mağazalar plana göre 5 saniyede bir, diğer tüm mağazalar 15 saniyede bir kontrol edilir. Bir haftalık kontrol kaydı biriktiğinde ölçülen değerler burada görünecek. Tüm planlarda kontrol sıklığı aynıdır.",
    planned: "Planlanan: mağazalarınız **5 saniyede bir**, tüm mağazalar **15 saniyede bir**",
    intl: (v) => `ABD dışında: medyan **${v.p50}**, 95. yüzdelik ${v.p95}${v.above ? ", planlanan 5 saniyeden daha yavaş" : ""}`,
    push: (v) => `Stoku gören ilk kontrol → anlık bildirimin Apple'ın veya Google'ın bildirim servisi tarafından kabul edilmesi: medyan **${v.p50}**, 90. yüzdelik ${v.p90} (${v.n} stok yenilemesi, 7 gün)`,
    pushPending: "Bir haftalık bildirim kaydı biriktiğinde bildirim süreleri burada görünecek",
    notMeasured: "Bildirimin telefonunuza ulaşması ölçülmez: bildirim servisleri bunu geri bildirmez",
    listingLine: (band, k) => `Apple'ın teslim alma sayfası, tipik bir iPhone Duo stok yenilemesini **${band}** boyunca listeledi (${k} stok yenilemesinin medyanı, 7 gün)`,
    band: (r: string) => `${r} saniye`,
    aboutMinute: "yaklaşık bir dakika",
    report: "[Hizmet raporu](/service-report): her kontrol hattı için 24 saatlik, 7 günlük ve 30 günlük değerler; örneklem sayıları ve sınırlarıyla birlikte",
    gapTile: "mağazalarınız: kontroller arasındaki medyan süre, 7 gün",
    plannedTile: "mağazalarınız: planlanan kontrol aralığı",
    pushTile: "ilk tespit → bildirim servisi, medyan, 7 gün",
    pushTilePending: "ilk tespit → bildirim servisi: ölçülüyor",
    listing: "bir Duo'nun Apple'ın teslim alma sayfasında listede kaldığı tipik süre, medyan",
    note: { plus: "1 iPhone × 10 mağaza", pro: "2 iPhone × 10 mağaza", max: "5 iPhone × 10 mağaza" } as Record<string, string>,
    month: "/ ay",
    alerts: (k: number) => `${n(k)} bildirim`,
    perks: ["Mağazalarınız 5 saniyede bir, diğer tüm mağazalar 15 saniyede bir kontrol edilir", "Stok yenilemesi doğrulandıktan yaklaşık 3 saniye sonra anlık bildirim gönderilir"],
    cancel: "İstediğiniz zaman iptal edin",
    get: (plan: string) => `${plan} planını alın`,
    needTitle: "Bir plana ihtiyacınız var mı?",
    needAnswer: "Çoğu zaman hayır. Plan; ulaşabileceğiniz mağazalarda tam olarak belirli bir iPhone'u istiyorsanız, stoku kendiniz sürekli kontrol edemiyorsanız ve o iPhone'un stok yenilemeleri listede uzun süre kalmıyorsa işe yarar. Canlı stok, harita, stok yenileme kaydı, tüm mağaza sayfaları ve herkese açık API, hesap açmadan ücretsiz kalır.",
    skipTitle: "Şu durumlarda plana ihtiyacınız yok",
    skip: [
      "Yalnızca canlı stoka, haritaya veya stok yenileme kaydına bakıyorsanız",
      "Mağazanıza istediğiniz zaman gidebiliyorsanız: yola çıkmadan önce mağazanın sayfasını açın",
      "Yapılandırma konusunda esnekseniz: mağaza sayfaları o anda stokta olan her şeyi gösterir",
      "Veriyi istiyorsanız: [ücretsiz ve herkese açık API](/iphone-duo-stock-api) aynı canlı stoku sunar",
    ],
    helpsTitle: "Şu durumlarda plan işinize yarar",
    helps: [
      "Tam olarak belirli bir yapılandırma istiyorsanız ve stok yenilemeleri dakikalar içinde tükeniyorsa",
      "Bir sekmeyi sürekli açık tutamıyorsanız: birbiriyle örtüşen iki kontrol bir stok yenilemesini doğruladığında anlık bildirim gönderilir",
      "Aynı anda birkaç mağazayı veya yapılandırmayı takip ediyorsanız",
    ],
    tool: "Hangi mağazaları veya renkleri seçeceğinizden emin değil misiniz? [Bildirim kurulumu](/#notify), seçimlerinizin geçmişte kaç teslim alma penceresi yakaladığını ve hangi değişikliğin en çok fırsatı ekleyeceğini ücretsiz gösterir.",
    tableTitle: "Kaç bildirime ihtiyacınız var?",
    tableAnswer: (plus, pro, max) => `Bildirim sayısı = yapılandırma × mağaza. ${plus.limit} bildirime kadar (örneğin ${plus.limit} mağazada bir iPhone) aylık $${plus.price} ile Plus; ${pro.limit} bildirime kadar $${pro.price} ile Pro; ${max.limit} bildirime kadar $${max.price} ile Max yeterlidir. ${max.limit} bildirimin üzerindeki seçimler hiçbir plana sığmaz: mağaza veya yapılandırma sayısını azaltın.`,
    corner: "iPhone ↓ · mağaza →",
    configsN: (k) => `${n(k)} iPhone`,
    storesN: (k) => `${n(k)} mağaza`,
    noPlan: "Hiçbir plana sığmaz",
    tableNote: "Bir bildirim = bir mağaza × tam olarak bir yapılandırma (model, depolama alanı, renk). Her plan, kendi bildirim sayısına kadar her kombinasyonu kapsar.",
    billing: "Ödemeler Stripe ile · kart veya Link · plan yükseltmeleri kalan süreye göre hesaplanır; plan düşürme bir sonraki yenilemede geçerli olur",
    refund: "Size uygun olmadı mı? Henüz size hiçbir stok bildirimi ulaşmadıysa [ilk 7 gün içinde tam iade](/refunds)",
  },
};
