/**
 * Turkish (Türkiye): notification texts — push, alert email, "notifications stopped" email, device names, Stripe
 * checkout line. Plain TS, types only: the poller sends these too. A name the caller passes in (store, device, time)
 * never takes a case suffix here: it follows a colon or a dash instead ("Alıcı: iPhone (Safari)").
 */
import type { NotifyText } from "./en";

export const notifyTr: NotifyText = {
  pushTitle: (cfg: string) => cfg,
  pushBody: (where: string, quote: string | null) => `${where}${quote ? ` — ${quote}` : ""}. apple.com üzerinden ayırtmak için dokunun.`,
  stillInStock: "Hâlâ stokta",
  testTitle: "PickupChecker bildirimleri açık",
  testBody: (time: string, device: string) => `Test gönderildi: ${time}. Alıcı: ${device}. Stok bildirimleri de aynı şekilde, saniyeler içinde gelir.`,
  device: {
    iphoneApp: "iPhone (Ana Ekran uygulaması)",
    iphoneSafari: "iPhone (Safari)",
    androidApp: "Android (yüklü uygulama)",
    android: (browser: string) => `Android${browser ? ` (${browser})` : ""}`,
    computer: (browser: string) => `bilgisayar${browser ? ` (${browser})` : ""}`,
    // Always follows "Alıcı:" / "alıcı:".
    other: "bu cihaz",
  },
  email: {
    subject: (cfg: string, store: string, more: number) => `Stokta: ${cfg} — ${store}${more > 0 ? ` (+${more} bildirim daha)` : ""}`,
    intro: "İyi haber — şu anda mağazadan teslim alınabilir:",
    reserve: "Ayırtın",
    store: "Mağaza",
    tip: "Teslim alma stoku hızla tükenir: Apple Store uygulamasını veya apple.com sitesini açın, «Teslim Alma» seçeneğini belirleyin ve mağazayı seçin.",
    manage: (url: string) => `Bu bildirimi yönetin veya duraklatın: ${url}`,
    htmlTitle: "Şu anda mağazadan teslim alınabilir",
    htmlReserve: "apple.com üzerinden ayırtın",
    htmlStorePage: "Mağaza sayfası →",
    htmlTip: "Teslim alma stoku hızla tükenir: Apple Store uygulamasından veya apple.com üzerinden ayırtın, <b>Teslim Alma</b> seçeneğini belirleyin ve mağazayı seçin.",
    htmlManage: "Bu bildirimi yönetin veya duraklatın",
    cancel: (url: string) => `iPhone'unuzu aldınız mı? İstediğiniz zaman iptal edin: ${url}`,
    htmlGotIt: "iPhone'unuzu aldınız mı?",
    htmlCancel: "İstediğiniz zaman iptal edin",
    nudge: (url: string) => `Bu ileti e-postayla geldi, çünkü hesabınızda bildirimleri açık olan bir telefon yok. Telefon bildirimi, stok yenilemesinden yaklaşık 3 saniye sonra ulaşır: PickupChecker'ı Ana Ekrandan açın ve «Bildirimleri açın» düğmesine dokunun: ${url}`,
    htmlNudge: (url: string) => `Bu ileti e-postayla geldi, çünkü hesabınızda bildirimleri açık olan bir telefon yok. <b>Telefon bildirimi</b>, stok yenilemesinden <b>yaklaşık 3 saniye</b> sonra ulaşır: PickupChecker'ı Ana Ekrandan açın ve <b>Bildirimleri açın</b> düğmesine dokunun. <a href="${url}" style="color:#0a7f3f">Nasıl kurulur →</a>`,
  },
  checkoutSubmit: (plan: string, limit: number, fastSec: number, checkSec: number, alertSec: number) => `${plan}: ${limit} bildirim. Mağazalarınız ${fastSec} saniyede bir kontrol edilir (tüm mağazalar ${checkSec} saniyede bir); bir stok yenilemesi doğrulandıktan yaklaşık ${alertSec} saniye sonra anlık bildirim gelir. Aylık ödenir, istediğiniz zaman iptal edebilirsiniz.`,
  stopped: {
    deviceWord: { ios: "iPhone", android: "Android telefon", desktop: "bilgisayar", other: "cihaz" },
    // The device word sits in brackets or after a colon: "iPhone'unuzda" / "bilgisayarınızda" would need a suffix.
    subject: (device: string) => `Bildirimler durdu (${device}): PickupChecker'ı Ana Ekrandan açın`,
    gone: (device: string) => `Şu cihazınız artık PickupChecker bildirimlerini kabul etmiyor: ${device} (bildirim servisi, aboneliğin artık olmadığını bildirdi).`,
    byEmail: "Siz bildirimleri yeniden açana kadar kurallarınızın stok bildirimleri e-postayla gelecek.",
    reopenIos: "PickupChecker'ı Ana Ekrandan açın (Safari'den değil) ve Hesap sayfasında «Bildirimleri açın» düğmesine dokunun.",
    reopenOther: "PickupChecker'ı açın, Hesap sayfasına gidin ve «Bildirimleri açın» düğmesine dokunun.",
    causes: "Sık görülen nedenler: uygulamanın Ana Ekrandan kaldırılması, bildirimlerin Ayarlar'da kapatılması veya telefonun geri yüklenmesi.",
  },
  nudge: {
    subject: "iPhone Duo stok bildirimlerini telefonunuzda, yaklaşık 3 saniye sonra alın",
    intro: "PickupChecker bildirimleriniz e-postayla geliyor, çünkü hesabınızda bildirimleri açık olan bir telefon yok. E-posta yavaş yoldur: tipik bir iPhone Duo stok yenilemesi yaklaşık bir dakikada tükenir; telefon bildirimi ise biz stok yenilemesini doğruladıktan yaklaşık 3 saniye sonra ulaşır.",
    howTitle: "Bir dakikadan kısa sürede açın:",
    stepsIos: ["iPhone'unuzda pickupchecker.com adresini Safari'de açın, Paylaş düğmesine, ardından «Ana Ekrana Ekle» seçeneğine dokunun.", "PickupChecker'ı Ana Ekrandan açın (Safari'den değil) ve giriş yapın.", "Hesap sayfasında «Bildirimleri açın» düğmesine, ardından «İzin Ver» seçeneğine dokunun."],
    stepsOther: "Android'de veya bilgisayarda: pickupchecker.com/account adresini açın ve «Bildirimleri açın» düğmesine dokunun.",
    after: "Bir cihazda açılana kadar bildirimleriniz e-postayla gelmeye devam eder; açıldıktan sonra anlık bildirim olarak gelir ve e-posta durur.",
    cta: (url: string) => `Resimli kurulum kılavuzu: ${url}`,
  },
  cancelled: {
    subject: (plan: string) => `PickupChecker ${plan} planınız iptal edildi`,
    intro: (plan: string) => `PickupChecker ${plan} aboneliğiniz iptal edildi: yenilenmeyecek ve sizden tekrar ücret alınmayacak.`,
    until: (date: string) => `Bildirimleriniz, ödemesini yaptığınız dönemin sonu olan ${date} tarihine kadar çalışmaya devam eder. Sonra kendiliğinden durur; başka bir şey yapmanız gerekmez.`,
    resume: (url: string) => `Fikrinizi mi değiştirdiniz? O tarihten önce hesabınızı açıp "Aboneliği sürdürün" düğmesine dokunun: ${url}`,
    confirm: "Bu e-postayı iptal onayı olarak saklayın.",
  },
};
