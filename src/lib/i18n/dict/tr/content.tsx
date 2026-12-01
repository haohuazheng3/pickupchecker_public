/**
 * Turkish (Türkiye): content — the SEO building blocks (FAQ, browse rows, stat strips, product parts, sources), the
 * enrich helpers' words (hours, durations, FAQ answers, titles), live tokens, the restock-pattern sentence and
 * photo alt text. Arguments arrive formatted for Turkish (numbers, durations, "09:00" hours, colour names).
 * A name takes its case suffix through ./words ("İstanbul'da", "İstanbul'daki") or stands before a word that
 * needs none ("Apple Akasya mağazasında", "iPhone Duo için"); counted nouns stay singular ("3 mağaza").
 */
import type { ReactNode } from "react";
import type { Dict } from "../en";
import type { Forms } from "@/lib/i18n/format";
import { aprox, cap, da, daki, fixDay, fixHour, gunleri } from "./words";

const f = (x: Forms): Forms => x;

type Kind = "state" | "city" | "store" | "model";

export const content: Dict["content"] = {
  hours: {
    closed: "Kapalı",
    everyDay: (hours: string) => `Her gün ${hours}`,
    tomorrow: "yarın",
    // "yarın saat 10:00", "Paz saat 11:00": no suffix on the figure.
    dayAt: (day: string, time: string) => `${day} saat ${fixHour(time)}`,
    closedTodayOpens: (next: string) => `Bugün kapalı · açılış: ${next}`,
    closedToday: "Bugün kapalı",
    opensAt: (time: string) => `Açılış: ${fixHour(time)}`,
    openNow: (closes: string) => `Şu anda açık · kapanış: ${fixHour(closes)}`,
    closedNowOpens: (next: string) => `Şu anda kapalı · açılış: ${next}`,
    closedNow: "Şu anda kapalı",
  },

  duration: {
    // words.aprox leaves this one without "yaklaşık".
    underAMinute: "bir dakikadan kısa",
    pair: (a: string, b: string) => `${a} ${b}`,
  },
  listMore: (n: string) => `${n} tane daha`,
  // "İstanbul, 12 km": it goes inside faq.storeIn's parentheses.
  nearLine: (place: string, distance: string) => `${place}, ${distance}`,

  faq: {
    // "Apple Akasya'da", "İstanbul'da"; a model: "iPhone Duo için".
    where: (kind: Kind, place: string) => (kind === "model" ? `${place} için` : da(place)),
    nRestocks: f({ other: "# stok yenilemesi" }),
    restockA: ({ count, where, days, week, peak }: { count: string | null; where: string; days: string; week: string; peak: { hour: string; day: string | null } | null }) =>
      `${count == null ? `${where} son ${days} günde kaydedilmiş bir stok yenilemesi yok` : `${where} son ${days} günde ${count}, bu hafta ${week}`}${peak ? `, çoğu yerel saatle ${fixHour(peak.hour)} civarında${peak.day ? ` ve en sık ${gunleri(peak.day)}` : ""}` : ""}; Apple bir takvim yayımlamıyor.`,
    lastsNone: (where: string) => `${where} bunu ölçmeye yetecek kadar stok yenilemesi ve tükenme çifti henüz yok.`,
    lasts: (days: string, duration: string) => `Son ${days} günde stoka giren bir yapılandırma, yeniden tükenmeden önce ${aprox(duration)} süreyle stokta kaldı (medyan, yani ortanca değer).`,
    // "Apple Akasya (İstanbul, 12 km)" / "Apple Akasya (İstanbul)".
    storeIn: (store: string, line: string) => `${store} (${line})`,
    nearestA: (stores: string) => `${stores}.`,

    modelStockQ: (model: string) => `${model} şu anda hangi Apple Store'larda stokta?`,
    modelStockNone: (model: string) => `Son kontrolde hiçbirinde yoktu; ABD'deki bir Apple Store ${model} modelini mağazadan teslim alınabilir olarak listelediği anda bu sayfadaki liste güncellenir.`,
    nUsStores: f({ other: "ABD'deki # Apple Store" }),
    modelStockSome: (count: string) => `Son kontrolde ${count} bu modeli listeliyordu; her biri, sunduğu yapılandırmalarla birlikte bu sayfada yer alıyor.`,
    priceQ: (model: string) => `${model} fiyatı ne kadar?`,
    priceA: (low: string, high: string, storages: string, colors: string) => `Depolama alanına göre (${storages}) kilitsiz olarak ${low} ile ${high} arasında; renk seçenekleri: ${colors}.`,
    modelRestockQ: (model: string) => `${model} stokları ne sıklıkla yenileniyor?`,
    modelLastsQ: (model: string) => `${model} stoka girdiğinde ne kadar süre stokta kalıyor?`,
    reserveQ: (model: string) => `${model} modelini mağazadan teslim almak üzere ayırtabilir miyim?`,
    reserveA: "Hayır; bir mağaza bir yapılandırmayı listelediğinde onu apple.com'da «Mağaza İçinde Teslim Alma» seçeneğiyle satın alırsınız ve ürün, seçtiğiniz zaman aralığı için sizin adınıza ayrılır.",

    storeStockQ: (store: string, model: string) => `${store} mağazasında ${model} stokta mı?`,
    nConfigs: f({ other: "# yapılandırma" }),
    storeStockYes: (count: string) => `Evet, son kontrolde ${count} stoktaydı; hangi depolama alanı ve renk olduğunu bu sayfadaki tablo gösteriyor.`,
    storeStockNo: (other: { pro: string; proMax: string } | null) => `Son kontrolde yoktu${other ? `; ancak iPhone 18 Pro için ${other.pro}, 18 Pro Max için ${other.proMax} yapılandırma listeleniyor` : "; 18 Pro ve 18 Pro Max için de hiçbir yapılandırma listelenmiyor"}.`,
    hoursQ: (store: string) => `${store} çalışma saatleri nedir?`,
    hoursA: ({ hours, today, address, phone }: { hours: string | null; today: string | null; address: string; phone: string | null }) =>
      `${hours ?? "Çalışma saatleri bu sayfada yer alıyor"}${today ? `; bugün ${today}` : ""}; ${address}${phone ? `, tel. ${phone}` : ""}.`,
    storeRestockQ: (store: string) => `${store} iPhone stoklarını ne sıklıkla yeniliyor?`,
    storeLastsQ: (store: string) => `${store} mağazasında stoklar ne kadar dayanıyor?`,
    storeNearestQ: (store: string) => `${store} mağazasına en yakın diğer Apple Store hangisi?`,

    placeStockQ: (place: string, model: string) => `${daki(place)} hangi Apple Store'larda ${model} şu anda stokta?`,
    placeStockNone: (place: string, model: string) => `Son kontrolde hiçbirinde yoktu; ${daki(place)} bir mağaza ${model} modelini mağazadan teslim alınabilir olarak listelediği anda bu sayfa güncellenir.`,
    nStores: f({ other: "# mağaza" }),
    placeStockSome: (count: string, stores: string) => `Son kontrolde ${count} listeliyordu: ${stores}.`,
    countQ: (place: string) => `${da(place)} kaç Apple Store var?`,
    nAppleStores: f({ other: "# Apple Store" }),
    countMany: (count: string, stores: string) => `${count} var; bunlar arasında ${stores} bulunuyor.`,
    countOne: (count: string, store: string) => `${count} var: ${store}.`,
    placeRestockQ: (place: string) => `${daki(place)} Apple Store'lar iPhone stoklarını ne sıklıkla yeniliyor?`,
    placeLastsQ: (place: string) => `${da(place)} stoklar ne kadar dayanıyor?`,
    placeNearestQ: (place: string) => `${place} dışındaki en yakın Apple Store hangisi?`,
  },

  explainer: (kind: Kind, place: string) => {
    // Where the checks run, in the locative: "Apple Akasya'da", "İstanbul'daki Apple Store'larda".
    const at = kind === "store" ? da(place) : kind === "model" ? "ABD'deki tüm Apple Store'larda" : `${daki(place)} Apple Store'larda`;
    return [
      "Mağazadan teslim alma stoku apple.com'da satılır: ödeme adımında bir yapılandırma ve bir mağaza seçer, internetten öder, ürünü çoğu zaman aynı gün mağazadan teslim alırsınız. Bu stok, raftaki stoktan da operatör mağazalarının stokundan da ayrıdır.",
      `PickupChecker, ${at} takip edilen her yapılandırmayı 15 saniyede bir, bir bildirim o yapılandırmayı işaret ediyorsa 5 saniyede bir kontrol eder; bir değişiklik ancak onu doğrulayan ikinci bir kontrolden sonra sayılır, böylece anlık bir hata hiçbir zaman sahte bir stok yenilemesine ya da tükenmeye dönüşmez.`,
      "Doğrulanan her değişiklik kaydedilir; bu sayfadaki stok yenileme grafiği ve geçmişi bu kayıttan beslenir.",
    ];
  },
  alertRule: "Bir bildirim = bir mağaza, bir model, bir depolama alanı ve bir renk; apple.com ürünü mağazadan teslim alınabilir olarak gösterdikten saniyeler sonra anlık bildirim (veya e-posta) gönderilir.",

  // Page titles: the search phrase first ("Apple Store İstanbul"), the first variant that fits 60 characters wins.
  titles: {
    state: (name: string, duoNow: string, stores: string) => [
      `Apple Store ${name}: iPhone Duo ${duoNow}/${stores} mağazada stokta`,
      `Apple Store ${name}: canlı iPhone Duo stok durumu`,
      `Apple Store ${name}: iPhone Duo stok durumu`,
      `Apple Store ${name}: iPhone stoku`,
    ],
    city: (city: string, code: string, duoNow: string, stores: string) => [
      `Apple Store ${city}, ${code}: iPhone Duo ${duoNow}/${stores} mağazada stokta`,
      `Apple Store ${city}, ${code}: canlı iPhone Duo stok durumu`,
      `Apple Store ${city}, ${code}: iPhone Duo stok durumu`,
      `Apple Store ${city}: iPhone stoku`,
    ],
    store: (name: string, region: string | null) => {
      const r = region ? ` (${region})` : "";
      return [
        `${name}${r}: bugünkü iPhone stoku, teslim alma ve çalışma saatleri`,
        `${name}${r}: bugünkü iPhone stoku ve çalışma saatleri`,
        `${name}${r}: iPhone stoku ve çalışma saatleri`,
        `${name}: bugünkü iPhone stoku, teslim alma ve çalışma saatleri`,
        `${name}: iPhone stoku ve çalışma saatleri`,
        `${name}: iPhone stoku`,
        `${name} – stok`,
      ];
    },
    model: (name: string, storesNow: string) => [
      `${name} stok sorgulama: şu anda ${storesNow} Apple Store'da stokta`,
      `${name} stok durumu: şu anda ${storesNow} Apple Store'da`,
      `${name}: mağazadan teslim alma stoku, canlı`,
    ],
  },

  tokens: {
    tooFewToMeasure: "ölçmek için henüz çok az veri var",
    noneLoggedYet: "henüz kayıt yok",
    noneYet: "henüz yok",
  },

  pattern: {
    none: (days: string) => `Son ${days} günde doğrulanmış stok yenilemesi yok.`,
    nConfirmed: f({ other: "# doğrulanmış stok yenilemesi" }),
    countIn: (count: string, days: string) => `son ${days} günde ${count}`,
    stay: (minutes: string) => `; tükenmeden önce genellikle ~${minutes} dk listede kalıyor`,
    nDays: f({ other: "# gün" }),
    // `count` opens the sentence here ("Son 30 günde 3 doğrulanmış stok yenilemesi …").
    tooFew: (count: string, onDays: string | null, stay: string) => `${cap(count)}${onDays ? ` (${onDays} içinde)` : ""}: bir düzenden söz etmek için henüz çok az${stay}.`,
    usual: (hour: string, weekday: string | null, count: string, stay: string) => `Stoklar genellikle yerel saatle ${fixHour(hour)} civarında yenileniyor${weekday ? `, en yoğun gün ${fixDay(weekday)}` : ""}; ${count}${stay}.`,
  },

  // One: after "… bazında"; other: after "Tüm …" (a real plural). "province" is Turkey's own "il": the Turkish
  // pages are Turkey's.
  regionNouns: {
    state: f({ one: "eyalet", other: "eyaletler" }),
    province: f({ one: "il", other: "iller" }),
    area: f({ one: "bölge", other: "bölgeler" }),
    department: f({ one: "il", other: "iller" }),
    prefecture: f({ one: "bölge", other: "bölgeler" }),
    emirate: f({ one: "emirlik", other: "emirlikler" }),
    canton: f({ one: "kanton", other: "kantonlar" }),
    region: f({ one: "bölge", other: "bölgeler" }),
    county: f({ one: "il", other: "iller" }),
    city: f({ one: "şehir", other: "şehirler" }),
  } as Record<string, Forms>,

  measured: "Nasıl ölçülüyor",

  faqTitle: "Sık sorulan sorular",
  breadcrumb: "Gezinti yolu",
  keepExploring: "Keşfetmeye devam edin",
  browse: {
    storesByState: "Eyalete göre mağazalar",
    allStatesCities: "Tüm eyaletler ve şehirler →",
    liveByModel: "Modele göre canlı stok",
    modelStock: (model: string) => `${model} stok durumu`,
    thisPage: "bu sayfa",
    restockLog: (short: string) => `${short} stok yenileme kaydı`,
    liveMap: "Canlı harita",
    mostStores: "En çok mağaza",
    allStates: "Tüm eyaletler",
    bigCities: "Büyük şehirler",
    cities: "Şehirler",
    // "İl bazında mağazalar": the region word needs no suffix.
    storesBy: (region: string) => `${cap(region)} bazında mağazalar`,
    allStoresIn: ({ country }: { inName: string; country: string }) => <>{daki(country)} {"tüm Apple Store'lar"} →</>,
    allRegions: (regions: string) => `Tüm ${regions}`,
  },
  modelCards: "iPhone modeline göre",
  narrative: {
    lastRestock: (config: ReactNode, at: ReactNode, ago: ReactNode) => <>{" "}Son stok yenilemesi: {config}{at}, {ago}.</>,
    // The store in parentheses: a link cannot take "'da".
    at: (store: ReactNode) => <> ({store})</>,
  },
  statStrip: {
    inStockNow: "Şu anda stokta",
    ofStores: (n: string) => `${n} mağaza içinde`,
    stores: "Mağazalar",
    nCities: f({ other: "# şehir" }),
    tracked: "takip ediliyor",
    modelNow: (short: string) => `Şu anda ${short}`,
    configsInStock: "stokta olan yapılandırma",
    storesWithStock: f({ other: "stoku olan mağaza" }),
    restocks24h: "Stok yenilemesi (24 sa)",
    scoped: (label: string, model: string) => `${label} · ${model}`,
    restocksHint: (week: string, month: string, days: string) => `7 günde ${week} · ${days} günde ${month}`,
    sellOuts: (days: string) => `Tükenme (${days} gün)`,
    // "bir dakikadan kısa" takes no tilde.
    stays: (duration: string) => (/kısa|az$/.test(duration) ? `${duration} kalıyor` : `~${duration} stokta kalıyor`),
    noPairs: "henüz ölçüm yok",
    lastRestock: "Son stok yenilemesi",
    noneYet: "henüz yok",
    inLastDays: (days: string) => `son ${days} günde`,
  },
  product: {
    chooseIphone: "iPhone seçin",
    storage: "Depolama",
    color: "Renk",
    all: "Tümü",
    numbersAre: (unit: ReactNode) => <>Sayılar = şu anda stoku olan {unit} sayısı.</>,
    seen: (ago: ReactNode) => <>{ago} görüldü</>,
    last: (ago: ReactNode) => <>en son {ago}</>,
    notSeenYet: "henüz görülmedi",
    firstCheckPending: "ilk kontrol bekleniyor",
    inStock: "Stokta",
    inStockLower: "stokta",
    none: "yok",
    here: "burada",
    notAvailable: "Stokta yok",
    notCheckedYet: "Henüz kontrol edilmedi",
    availableForPickup: "Mağazadan teslim alınabilir",
    since: (ago: ReactNode) => <> · {ago} stoka girdi</>,
    lastInStock: (ago: ReactNode) => <>En son {ago} stoktaydı</>,
    neverSeen: "Burada henüz stokta görülmedi",
    firstCheckSoon: "İlk kontrol bir dakika içinde",
    buy: "apple.com'dan satın alın",
    checked: (checked: ReactNode, note: ReactNode) => <>{checked} kontrol edildi · {note}</>,
    checkNote: "15 saniyede bir; bildirim varsa 5 saniyede bir",
  },

  source: (source: ReactNode) => <>Kaynak: {source}</>,
  photoCredit: (link: ReactNode) => <>Fotoğraf: {link}</>,
  sources: "Kaynaklar",
  allUsStores: "ABD'deki 269 Apple Store",
  // `where` is a noun phrase ("Türkiye'deki 3 Apple Store"): "… için" asks no suffix of it.
  trackerSource: (where: ReactNode, since: ReactNode, asOf: ReactNode) => <>PickupChecker canlı takibi: {where} için {"iPhone Duo, 18 Pro ve 18 Pro Max'in"} her yapılandırması, {since} tarihinden beri 15 saniyede bir (bildirim kurulu mağazalarda 5 saniyede bir) kontrol ediliyor; bu sayfadaki rakamlar {asOf} itibarıyla geçerlidir.</>,
  live: {
    configsCaption: (stores: ReactNode, model: ReactNode) => <>Her {model} yapılandırmasını şu anda mağazadan teslim için sunan Apple Store sayısı ({stores} mağaza içinde) · canlı</>,
    storage: "Depolama",
    pricesCaption: (model: ReactNode) => <>{"apple.com'da"} {model} fiyatları (kilitsiz, vergiler hariç) ve canlı mağazadan teslim alma stoku</>,
    price: "Fiyat",
    bestColor: "En iyi renk: şu anki mağaza sayısı",
    noRestock: (model: string) => `Henüz kaydedilmiş bir ${model} stok yenilemesi yok.`,
    clockLabel: (model: string) => `ülke genelinde ${model} için`,
    storesWithIt: "Şu anda stoku olan mağazalar",
    pairsInStock: "Stokta olan mağaza × yapılandırma çiftleri",
    restocksLogged: "Kaydedilen stok yenilemeleri",
    medianTime: "Stokta kalma süresi (medyan)",
    underOneMin: (min: string) => `< ${min}`,
  },

  // The ten photos every language covers, plus the five the Turkish pages show through a fixed <Figure>; Turkey
  // has no place photo of its own yet.
  photos: {
    "apple-store-pickup-counter": { alt: "Bir Apple Store'un içinde, üzerinde Pickup yazan ahşap teslim alma tezgâhı", caption: "Mağazadan teslim alınacak siparişler buna benzer bir tezgâhta teslim edilir." },
    "phone-map": { alt: "Açık havada akıllı telefonda harita uygulaması kullanan eller", caption: "Bir stok yenilemesi bir dakika sürdüğünde mesafe, sanıldığından daha önemlidir." },
    "phone-card-payment": { alt: "Elinde iPhone ve kredi kartıyla internetten ödeme yapan bir kadın", caption: "Mağazadan teslim almak için internetten ödeme." },
    "phone-on-box": { alt: "Beyaz kutusunun üzerinde duran yeni bir akıllı telefon", caption: "Kutusundan yeni çıkmış bir telefon." },
    "city-map-phone": { alt: "Telefonda şehir haritasına bakan iki kişi", caption: "Mağazaya gidilecek yolu planlamak." },
    "phone-notification": { alt: "Kilit ekranında bildirimler görünen bir telefonu tutan el", caption: "Bir bildirim kilit ekranına gelir." },
    "apple-store-crowd-inside": { alt: "Bir alışveriş merkezindeki kalabalık Apple Store'un içinde sıra bekleyen insanlar", caption: "Lansman haftasında bir Apple Store'daki kalabalık: mağazaya ulaşan stok dakikalar içinde tükenir." },
    "apple-store-glass-canopy": { alt: "Gece vakti cam cepheli ve ahşap saçaklı bir Apple Store", caption: "Hava karardıktan sonra cam cepheli bir Apple Store." },
    "apple-store-night-vancouver": { alt: "Vancouver'da gece ışıklandırılmış bir Apple Store", caption: "Gece vakti bir Apple Store: mağazadan teslim alma stoku her saatte görünebilir, ama çok daha sık sabahları gelir." },
    "phone-hand-camera": { alt: "Üç kameralı bir iPhone tutan kişi", caption: "İnsanların sıraya girdiği modeller Pro modelleridir." },
    "foldable-hands": { alt: "Açılmış, kitap gibi katlanan bir telefonu tutan iki el", caption: "Başka bir markanın kitap gibi açılan katlanabilir telefonu; iPhone Duo da aynı şekilde açılır." },
    "closed-sign-return-time": { alt: "Bir dükkân kapısında, dönüş saati ayarlanabilen Kapalı tabelası", caption: "Apple bir stok yenileme takvimi yayımlamaz; gözlemlenen düzen, buna en yakın şeydir." },
    "two-iphones-stacked": { alt: "Masada üst üste duran, Apple logoları yukarı bakan koyu renkli iki iPhone", caption: "Aynı telefon, farklı renk: renk, şansınızı depolama alanı kadar değiştirmez." },
    "laptop-typing-code": { alt: "Ekranında kod düzenleyici açık bir dizüstü bilgisayarda yazı yazan eller", caption: "Birkaç satır kodla stok verisi kendi betiğinizde." },
    "terminal-logs": { alt: "Koyu renkli ekranda günlük satırları akan bir terminal penceresi", caption: "Bir sorgulama betiğinin gördüğü: 30 saniyelik aralıkla gelen birer JSON yanıtı." },
  },
};
