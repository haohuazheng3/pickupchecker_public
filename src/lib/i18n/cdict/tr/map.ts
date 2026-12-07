import type { CDict } from "../en";

/**
 * Turkish (Türkiye): client strings for the map (the live pickup-stock map). {model} is "Duo" or "iPhone", never
 * translated. {in} is `inCountry` ("Türkiye genelindeki"): "genelindeki" keeps the country name free of a case suffix.
 */
export const map: CDict["map"] = {
  title: "Mağazadan teslim alma stok haritası",
  leadUs: "ABD'deki {n} Apple Store'un tamamı",
  leadOne: "{in} Apple Store",
  leadAll: "{in} {n} Apple Store'un tamamı",
  leadTail: ", canlı. Daha büyük nokta = stokta daha fazla {model} yapılandırması.",
  inCountry: "{country} genelindeki",
  // {ago} is the live counter ("7 sn önce").
  updated: "{ago} güncellendi",
  waiting: "İlk tarama bekleniyor",
  allModels: "Tüm iPhone'lar",
  storage: "Depolama alanı",
  anyStorage: "Tüm depolama alanları",
  color: "Renk",
  anyColor: "Tüm renkler",
  mapLabelUs: "ABD'deki Apple Store'ların haritası",
  mapLabel: "{in} Apple Store'ların haritası",
  loading: "Harita yükleniyor…",
  errors: {
    library: "Harita kitaplığı yüklenemedi.",
    webgl: "Bu tarayıcı haritayı çizemiyor (WebGL2 kapalı veya desteklenmiyor)",
    tiles: "Harita döşemeleri kullanılamıyor ({reason})",
    network: "ağ",
    tail: "{error}. Mağaza listesi çalışmaya devam ediyor.",
  },
  locating: "Konum bulunuyor…",
  nearMe: "📍 Yakınımda",
  regions: { "Lower 48": "Bitişik 48 eyalet", Alaska: "Alaska", Hawaii: "Hawaii", "Puerto Rico": "Porto Riko" } as Record<string, string>,
  allOf: "{country} geneli",
  legend: { inStock: "stokta", none: "stokta yok", unchecked: "henüz kontrol edilmedi" },
  rightNow: "Şu anda",
  // Follows the big count of stores with stock: "2 / 3 mağaza".
  ofStores: "/ {n} mağaza",
  configs: { one: "Stokta {n} {model} yapılandırması", other: "Stokta {n} {model} yapılandırması" },
  noneListed: "Şu anda bu yapılandırmayı listeleyen mağaza yok.",
  firstSweep: "İlk tarama sürüyor.",
  selected: "Seçili mağaza",
  close: "Kapatın",
  checked: "{city}, {region} · {ago} kontrol edildi",
  openStore: "Mağaza sayfasını açın →",
  alertHere: "Bu mağaza için haber ver",
  withStock: "Stoku olan mağazalar",
  tapDot: "Ayrıntılar için bir noktaya dokunun.",
  nothingMatching: "Şu anda filtrenize uyan bir şey yok.",
  popupCount: "{n} yapılandırma stokta",
  popupNone: "stokta yok",
  byRegion: "{noun} bazında",
  // {nouns} is a region noun (`other` below, lower case): a count after a colon needs no suffix on any of them.
  regionsHave: "{model} stoku bulunan {nouns} sayısı: {n} / {total}.",
  usNoun: "Eyalet",
  usNouns: "eyalet ve bölge",
  usHeader: "Eyalet",
  table: { stores: "Mağaza", withStock: "Stoku olan", configs: "Yapılandırma", share: "Oran", page: "sayfa" },
  // Turkish nouns keep one form after a number, so the two keys are used by role instead: `one` starts the heading
  // and the table header (capital first letter, "İl": JavaScript would upper-case "il" to "Il"), `other` sits inside
  // a sentence (lower case). "province" is Turkey's own "il".
  nouns: {
    state: { one: "Eyalet", other: "eyalet" },
    province: { one: "İl", other: "il" },
    area: { one: "Bölge", other: "bölge" },
    department: { one: "İl", other: "il" },
    prefecture: { one: "Bölge", other: "bölge" },
    emirate: { one: "Emirlik", other: "emirlik" },
    canton: { one: "Kanton", other: "kanton" },
    county: { one: "İl", other: "il" },
    region: { one: "Bölge", other: "bölge" },
    city: { one: "Şehir", other: "şehir" },
  } as Record<string, { one: string; other: string }>,
};
