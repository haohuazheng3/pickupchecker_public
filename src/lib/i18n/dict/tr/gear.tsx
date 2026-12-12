/**
 * Turkish (Türkiye): gear — a new product's national stock page (where it is now by region, what it costs, three
 * questions) and the extra sections of its restock-times pages (weekdays, «Şu anda kullanılamıyor», how a restock is
 * counted, what to do the moment a store lists it). Same arguments and shapes as dict/en/gear.tsx.
 *
 * As in modules.tsx gearNow / gearTimes: `name` never takes a case suffix (its last sound varies: "4K", "HomeView",
 * "Studio", "M5 Max"): it stands bare before a noun, "için", "var" or "yok", or carries a noun that takes the suffix
 * ("Mac Studio ürününü", "Mac Studio sayfasını"). `label` arrives in the locative ("İstanbul'da", "Türkiye'de") and
 * opens its clause. A version is a "sürüm". Countries, stores and figures take their suffix through words.ts.
 */
import type { Country } from "@/lib/apple/countries";
import { includedRate } from "@/content/country-tax";
import { list } from "@/lib/i18n/format";
import type { Dict } from "../en";
import { L, n, cap, ulkede, ulkedeki, noun, vergi, gunleri, yenileme, suffix } from "./words";

/** "İstanbul'da" → "İstanbul'daki" in front of a noun (as in modules.tsx). */
const ki = (label: string) => (/[dt][ae]$/.test(label) ? `${label}ki` : label);
/** The possessive a written figure takes, by how it is read: "2" → "si", "3" → "ü", "6" → "sı" (as in modules.tsx). */
function possSuffix(figure: string): string {
  if (/\.000\.000$/.test(figure)) return "u";
  if (/\.000$/.test(figure)) return "i";
  return suffix(figure, "acc").replace(/^y/, "s");
}
/** "3'ü", "2'si": that many of a group ("6 sürümden 2'si"). */
const nOf = (x: number): string => `${n(x)}'${possSuffix(n(x))}`;
/** "2'sinde", "3'ünde"; none: "hiçbirinde" ("6 günün 4'ünde"). */
function atNOf(x: number): string {
  if (x === 0) return "hiçbirinde";
  const p = possSuffix(n(x));
  return `${n(x)}'${p}nd${/[aıou]$/.test(p) ? "a" : "e"}`;
}
/** Our region nouns by vowel harmony (as in views.tsx): "illere göre", "eyaletlere göre". */
const backVowel = (w: string) => /[aıou][^aeıioöuü]*$/.test(w);
const gore = (w: string) => `${w}${backVowel(w) ? "lar" : "ler"}${backVowel(w) ? "a" : "e"} göre`;
/**
 * `days` arrives as "4 of 6" (English doc): the two figures, the smaller being the days with a restock. Read them
 * whatever the wording around them, so the sentence can say it in Turkish ("6 günün 4'ünde").
 */
function ofDays(s: string): [number, number] | null {
  const xs = (s.match(/\d[\d.,  ]*/g) ?? []).map((x) => Number(x.replace(/\D/g, "")));
  return xs.length >= 2 ? [Math.min(xs[0], xs[1]), Math.max(xs[0], xs[1])] : null;
}
/** "Türkiye'de" at the head of a sentence. */
const inC = (c: Country) => cap(ulkede(c.cc));

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `${ulkedeki(c.cc)} hangi Apple Store'larda şu anda ${name} var?`,
    nearLead: (o) => {
      const where = ulkedeki(o.c.cc);
      if (o.k === 0) {
        return o.n === 1
          ? `Şu anda ${where} Apple Store'da mağazadan teslim alınabilir ${o.name} yok; ilk öğrenen olmak için o mağazaya bir bildirim kurun: mağaza ürünü listeledikten saniyeler sonra gönderilir.`
          : `Şu anda ${where} ${n(o.n)} Apple Store'un hiçbirinde mağazadan teslim alınabilir ${o.name} yok; bu yüzden «yakınımda» sorusunun cevabı, stokun önce hangi mağazada yenileneceğine bağlı. Ulaşabileceğiniz mağazalara kurduğunuz bildirim, içlerinden biri ürünü listeledikten saniyeler sonra gönderilir.`;
      }
      // "Apple Akasya (İstanbul; 2 sürümden 1'i)": commas would run the store and city names together in the list.
      const items = o.have.slice(0, 5).map((h) => `${h.store} (${h.city}${o.versions > 1 ? `; ${n(o.versions)} sürümden ${nOf(h.configs)}` : ""})`);
      if (o.k > 5) items.push(`${n(o.k - 5)} mağaza daha`);
      const at = o.n === 1 ? `${where} Apple Store'da` : `${where} ${n(o.n)} Apple Store'un ${atNOf(o.k)}`;
      return `Şu anda ${at} mağazadan teslim alınabilir ${o.name} var: ${list(L, items, 6)}.`;
    },
    nearHead: (c) => [cap(noun(c)), "Şu anda stoklu mağaza"],
    nearCaption: (name, c) => `${inC(c)} ${gore(noun(c))} ${name} mağazadan teslim alma stoku (son kontrol itibarıyla)`,
    nearMe: (name, _c, alert) => `Tüm mağazaları bulunduğunuz yere göre sıralamak için bu sayfadaki bildirim ayarlarını açın ve «Yakınımda» seçeneğine dokunun: mesafeler kara yoluna göre, kilometre cinsinden ve tahminidir; her mağazada yol tarifi bağlantısı vardır. [${name} bildirimi kurun](${alert}).`,
    priceH2: (name, c) => `${inC(c)} ${name} fiyatı ne kadar?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `${cap(ulkedeki(o.c.cc))} Apple fiyatları, ${o.note}: ${list(L, o.tiers.map((t) => `${t.label} için ${t.price}`), o.tiers.length)}. Her Apple Store, apple.com ile aynı fiyatı uygular.`
      : `${inC(o.c)} ${o.name} için Apple'ın fiyatı ${o.tiers[0]?.price ?? ""}, ${o.note}; bu fiyat her Apple Store'da ve apple.com'da aynıdır.`),
    priceHead: ["Sürüm", "Apple fiyatı"],
    priceCaption: (name, c) => `${name}: ${ulkedeki(c.cc)} Apple fiyatları`,
    pickup: (name) => `Mağazadan teslim almanın ek bir ücreti yoktur: ${name} ürününü Mağaza İçinde Teslim Alma seçili olarak ayırttığınızda ödemeyi apple.com'da yaparsınız; mağaza ürünü seçtiğiniz zaman aralığı için sizin adınıza ayırır. Gelirken sipariş onayınızı ve kimliğinizi yanınıza alın.`,
    faq: {
      priceQ: (name, c) => `${inC(c)} ${name} fiyatı ne kadar?`,
      taxQ: (name, c) => `${inC(c)} ${name} fiyatına ${c.pricesIncludeTax && includedRate(c) != null ? vergi(c) : "vergi"} dahil mi?`,
      /** Hong Kong's prices "include" a tax that does not exist: the answer says so instead of "Evet". */
      taxA: (o) => (o.included
        ? includedRate(o.c) == null
          ? `${inC(o.c)} vergi eklenmez: ${o.name} için Apple'ın fiyatı ${o.price} (${o.note}); mağazadan teslim alırken ödediğiniz tutar budur.`
          : `Evet. ${inC(o.c)} ${o.name} için Apple'ın fiyatı ${o.price}, ${o.note}; mağazadan teslim alırken ödediğiniz tutar budur, üzerine bir şey eklenmez.`
        : `Hayır. ${inC(o.c)} ${o.name} için Apple'ın fiyatı ${o.price}, ${o.note}; vergi ödeme sırasında eklenir.`),
      reserveQ: (name, c) => `${inC(c)} ${name} için mağazadan teslim almak üzere ayırtma yapabilir miyim?`,
      reserveA: (o) => `Evet, bir mağaza ürünü listelediği anda: ${o.name} ürününü apple.com'da Mağaza İçinde Teslim Alma seçeneğiyle satın alırsınız ve mağaza ürünü seçtiğiniz zaman aralığı için sizin adınıza ayırır.${o.k === 0 ? " Şu anda hiçbir mağaza listelemiyor; ilk öğrenen olmanın yolu bir bildirim kurmak." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Haftanın gününe göre", unavailable: "«Kullanılamıyor»", method: "Nasıl sayılıyor", buying: "Listelendiği anda" },
    weekdaysH2: (name, label) => `${cap(label)} ${name} en çok haftanın hangi günü stoka giriyor?`,
    /** `day` may arrive in English ("Tuesday"): gunleri turns it into "Salı günleri". */
    weekdaysLead: (o) => <>{cap(o.label)} en çok {o.name} stok yenilemesi <b className="text-ink">{gunleri(o.day)}</b> geldi: {n(o.span)} günlük takipte {yenileme(o.n)}nden {nOf(o.k)}.</>,
    weekdayHead: "Haftanın günü",
    weekdaysNote: "Günler her mağazanın kendi yerel günüdür. Şu ana kadar daha çok stok yenilemesi görülen bir gün bir örüntüdür, söz değil.",
    unavailableH2: (name) => `apple.com neden her mağazada ${name} için «Şu anda kullanılamıyor» diyor?`,
    unavailableLead: (name) => `Çünkü Apple, mağazadan teslim almayı yalnızca bir mağazanın satışa ayırdığı bir ${name} varken gösterir; çoğu zaman da yakınınızdaki hiçbir mağazada yoktur.`,
    /** `median` arrives as "95 sn" (no "about"): "yaklaşık" goes in front, as gearNow.fMedian does. */
    unavailableBody: (o) => {
      const d = o.days ? ofDays(o.days) : null;
      return [
        `Apple'ın teslim alma sayfasındaki «Şu anda kullanılamıyor», o mağazanın seçtiğiniz zaman aralığında teslim edebileceği ürün olmadığı anlamına gelir. Cevap mağaza mağaza verilir: gelen bir sevkiyat yalnızca onu teslim alan mağazada görünür.`,
        o.median
          ? `Bir stok yenilemesi, elle yapacağınız bir sonraki kontrolü nadiren bekler: ${o.label} bir ${o.name} listelemesinin medyan süresi, Apple onu yeniden tükenmiş gösterene kadar yaklaşık ${o.median} oldu.`
          : `Bir stok yenilemesi, elle yapacağınız bir sonraki kontrolden önce bitmiş olabilir: bir listeleme, ürünler satın alınmadığı sürece kalır; bu sayfadaki süresi ölçülen listelemeler bunun ne kadar sürdüğünü gösterir.`,
        o.days
          ? `«Kullanılamıyor» yarın hakkında hiçbir şey söylemez: ${d ? `${o.label} takip edilen ${n(d[1])} günün ${atNOf(d[0])} en az bir ${o.name} stok yenilemesi oldu.` : `${o.label} takipteki günlerde en az bir ${o.name} stok yenilemesi oldu (${o.days}).`}`
          : `«Kullanılamıyor» yarın hakkında hiçbir şey söylemez: yalnızca sorduğunuz andaki mağazayı anlatır.`,
      ];
    },
    methodH2: (name) => `PickupChecker bir ${name} stok yenilemesini nasıl sayıyor?`,
    method: (o) => [
      `${ki(o.label)} her Apple Store, Apple'ın kendi teslim alma sayfasında kontrol edilir: her mağaza 15 saniyede bir, bildirim kurulu mağazalar 5 saniyede bir.`,
      `Stok yenilemesi, bir ${o.name} sürümünün bir mağazada «stokta yok» durumundan «mağazadan teslim alınabilir» durumuna geçmesidir; birbiriyle uyuşan iki kontrolle doğrulanır.`,
      `Bir mağazada ürünü ilk kez görmemiz stok yenilemesi sayılmaz: o anda değişen bir şey yoktur.`,
      `Tükenip iki dakika içinde geri gelen bir sürüm aynı stok yenilemesidir, yeni bir stok yenilemesi değildir.`,
      `Saatler ve tarihler her mağazanın kendi yerel saatine göredir; listede kalma süresi, ürünü ilk gören kontrolden artık görmeyen ilk kontrole kadar sürer.`,
    ],
    buyingH2: (name) => `Bir mağaza ${name} ürününü listelediği anda ne yapmalıyım?`,
    buyingLead: (name) => `Hemen apple.com'da ayırtın: ${name}, ancak sipariş tamamlandığında sizin adınıza ayrılır; o zamana kadar sıradaki alıcı onu alabilir.`,
    buying: (o) => [
      `Bildirimdeki mağaza bağlantısını ya da apple.com'daki ${o.name} sayfasını açın${o.many ? " ve o mağazanın listelediği sürümü seçin" : ""}.`,
      `O mağaza için Mağaza İçinde Teslim Alma seçeneğini ve en erken zaman aralığını seçin.`,
      `Hemen ödeyin: Apple Hesabınıza önceden giriş yapmış ve bir ödeme yöntemi kaydetmiş olmak, bir listelemeyi kaçırmanıza yol açan adımları ortadan kaldırır.`,
      `Ürünü, seçtiğiniz zaman aralığında sipariş onayınız ve kimliğinizle teslim alın.`,
    ],
  },
};
