import type { CDict } from "../en";

/**
 * Turkish (Türkiye): client strings for install (the /install guide and its drawn phone screens). The mock labels
 * are the words iOS, Android and Chrome show in Turkish: Paylaş, Ana Ekrana Ekle, Ekle, İzin Ver, Ayarlar,
 * Bildirimler (iOS); Ana ekrana ekle, İzin ver (Android and Chrome).
 */
export const install: CDict["install"] = {
  hero: {
    eyebrow: "Ana Ekran uygulaması · indirme yok",
    title: "Bildirimler kilit ekranınızda.",
    lead: "PickupChecker'ı Ana Ekranınıza ekleyin ve bildirimlere izin verin. Stok yenilemeleri saniyeler içinde kilit ekranınıza ulaşır.",
    seeSteps: "Adımları görün",
    sendTest: "Test gönderin",
    turnOn: "Bildirimleri açın",
    // {label} is a device name in the nominative, after a colon.
    already: "**✓ Her şey hazır.** Bildirimlerin gittiği yer: {label}. Aşağıdaki adımlarla bu cihazı da ekleyebilirsiniz. {link}",
    myAlerts: "Bildirimlerim",
  },
  progress: {
    homeScreen: "Ana Ekranda",
    signedIn: "Giriş yapıldı",
    on: "Bildirimler açık",
    blocked: "Ayarlarda engellenmiş: {n}. adıma bakın.",
  },
  steps: {
    title: "Bildirimleri kurun",
    intro: {
      ios: "iPhone ve iPad'de bildirimler yalnızca Ana Ekran uygulamasından çalışır.",
      android: "Android'de yüklemek isteğe bağlıdır; Chrome kendi başına da bildirim gönderebilir.",
      desktop: "Tarayıcıda çalışır. Yükleme gerekmez.",
    },
    tabsLabel: "Cihazınız",
    tabs: { ios: "iPhone / iPad", android: "Android", desktop: "Bilgisayar" },
    ios: {
      safari: { title: "pickupchecker.com adresini Safari'de açın", text: "Yalnızca Safari. Chrome veya başka bir uygulamanın içindeki tarayıcı olmaz." },
      share: { title: "Paylaş düğmesine dokunun", text: "iPhone'da alt çubukta, iPad'de üstte." },
      choose: { title: "«Ana Ekrana Ekle» seçeneğini belirleyin", text: "Görmüyorsanız aşağı kaydırın." },
      add: { title: "«Ekle» düğmesine dokunun", text: "PickupChecker adını değiştirmeyin." },
      open: { title: "Ana Ekrandan açın ve giriş yapın", text: "Uygulamanın kendi girişi vardır. Aynı e-posta, aynı bildirimler." },
      allow: { title: "«Bildirimleri açın» düğmesine, ardından «İzin Ver» seçeneğine dokunun", text: "Düğme «Bildirimlerim» sayfasındadır. iPhone bir kez sorar." },
    },
    android: {
      chrome: { title: "pickupchecker.com adresini Chrome'da açın", text: "Samsung Internet ve Edge de olur. Uygulama içi tarayıcılar olmaz." },
      install: { title: "Uygulamayı yükleyin", text: "Tek dokunuş, uygulama mağazası yok." },
      menu: { title: "Menü ⋮ → «Ana ekrana ekle»", text: "Bazen **Uygulamayı yükle** olarak görünür." },
      open: { title: "PickupChecker'ı açın ve giriş yapın", text: "Ana Ekrandan veya uygulama çekmecesinden. Aynı e-posta, aynı bildirimler." },
      allow: { title: "«Bildirimleri açın» düğmesine, ardından «İzin ver» seçeneğine dokunun", text: "Android bir kez sorar. Chrome sekmesinde de çalışır." },
    },
    desktop: {
      // A computer is clicked, not tapped.
      allow: { title: "«Bildirimleri açın» düğmesine tıklayın", text: "Chrome, Edge, Firefox, Safari 16 veya sonrası. Tarayıcı bir kez sorar." },
      install: { title: "İsteğe bağlı: uygulama olarak yükleyin", text: "Chrome veya Edge'de: adres çubuğundaki yükleme simgesi. Tarayıcı kapalıyken bile bildirim gönderir." },
      phone: { title: "Telefonunuzda da", text: "Telefonunuzda aynı e-postayla giriş yapın. Bildirimleri açık olan her cihaz, her stok bildirimini alır." },
    },
  },
  action: {
    install: "PickupChecker'ı yükleyin",
    on: "✓ Bu cihazda bildirimler açık.",
    sendTest: "Test gönderin",
    needsInstall: "Ana Ekran uygulamasını açtığınızda kullanılabilir.",
    signInFirst: "Önce giriş yapın",
    signInThenOn: "Giriş yapın, ardından açın",
    turnOn: "Bildirimleri açın",
    denied: "Engellenmiş. Ayarlar'da PickupChecker için izin verin, ardından sayfayı yeniden yükleyin.",
  },
  notes: [
    { q: "iPhone'da neden Safari?", a: "Bir siteyi Ana Ekrana yalnızca Safari ekleyebilir. Uygulama içi tarayıcılar ekleyemez." },
    { q: "Peki ya pil?", a: "Telefonunuzda hiçbir şey çalışmaz. Kontrolleri sunucularımız yapar." },
    { q: "Peki ya e-posta?", a: "Bildirimleri açık olan bir cihaz yok mu? O zaman stok bildirimi e-postanıza gelir." },
    { q: "Birden fazla cihaz?", a: "Her birinde aynı e-postayla giriş yapın. Her cihaz, her stok bildirimini alır." },
  ],
  cta: { title: "Henüz bildiriminiz yok mu?", button: "Bildirim oluşturun" },

  mocks: {
    share: "Paylaş",
    shareSheet: { copy: "Kopyala", readingList: "Okuma Listesi'ne Ekle", bookmark: "Yer İmi Ekle", favorites: "Favorilere Ekle", addToHome: "Ana Ekrana Ekle", markup: "İşaretle" },
    addDialog: { cancel: "Vazgeç", title: "Ana Ekrana Ekle", add: "Ekle", note: "Bu web sitesine hızlıca erişebilmeniz için Ana Ekranınıza bir simge eklenecek." },
    iosAlert: { title: "“PickupChecker” Size Bildirim Göndermek İstiyor", text: "Bildirimler; uyarıları, sesleri ve simge işaretlerini içerebilir. Bunlar Ayarlar'da yapılandırılabilir.", dontAllow: "İzin Verme", allow: "İzin Ver" },
    chromeMenuLabel: "Menü",
    chromeMenu: { before: ["Yeni sekme", "Geçmiş", "İndirilenler", "Yer işaretleri", "Paylaş…"], add: "Ana ekrana ekle", after: ["Masaüstü sitesi"] },
    androidAlert: { title: "PickupChecker uygulamasının size bildirim göndermesine izin verilsin mi?", dontAllow: "İzin verme", allow: "İzin ver" },
    desktopAlert: { wantsTo: "pickupchecker.com şunu yapmak istiyor:", show: "Bildirimleri göster", block: "Engelle", allow: "İzin ver" },
    desktopInstall: { callout: "Yükle", title: "PickupChecker yüklensin mi?", text: "Kendi penceresinde açılır", cancel: "İptal", install: "Yükle" },
    // Apple's own pickup wording in Turkey: «Mevcut (Bugün)».
    lockScreen: { date: "29 Ekim Perşembe", now: "şimdi", title: "iPhone 18 Pro 256GB Siyah", body: "Apple Zorlu Center · İstanbul — Mevcut (Bugün). apple.com üzerinden ayırtmak için dokunun." },
  },
};
