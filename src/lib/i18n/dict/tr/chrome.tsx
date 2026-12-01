import type { ReactNode } from "react";
import type { Dict } from "../en";
import { cap } from "./words";

/** Turkish (Türkiye): chrome — footer, 404 page. */
export const chrome: Dict["chrome"] = {
  footer: {
    blurb: "ABD'deki 269 Apple Store için iPhone stok bildirimleri (mağazadan teslim alma): her mağaza 15 saniyede bir, bildirim kurduğunuz mağazalar 5 saniyede bir kontrol edilir.",
    // `allStores` is a noun phrase ("Türkiye'deki 3 Apple Store"): "… için" asks no suffix of it.
    blurbIn: (allStores: string) => `${cap(allStores)} için iPhone stok bildirimleri (mağazadan teslim alma): her mağaza 15 saniyede bir, bildirim kurduğunuz mağazalar 5 saniyede bir kontrol edilir.`,
    trademark: "Apple Inc. ile bağlantılı değildir ve Apple Inc. tarafından desteklenmemektedir. Apple, iPhone ve Apple Store, Apple Inc.'in ticari markalarıdır.",
    product: "Ürün",
    duoStock: "iPhone Duo stok durumu",
    proStock: "iPhone 18 Pro stok durumu",
    proMaxStock: "iPhone 18 Pro Max stok durumu",
    restockLog: "Stok yenileme kaydı",
    liveMap: "Canlı harita",
    storesByState: "Eyalete göre mağazalar",
    pricing: "Fiyatlar",
    company: "Şirket",
    howItWorks: "Nasıl çalışır",
    getApp: "Uygulamayı edinin",
    about: "Hakkımızda",
    contact: "İletişim",
    allStates: "Tüm eyaletler ve şehirler →",
    storesIn: "Apple Store'lar",
    allStores: "Tüm mağazalar →",
    legal: "Yasal",
    privacy: "Gizlilik",
    terms: "Koşullar",
    refunds: "İadeler",
    englishOnly: "İngilizce",
    questions: "iPhone Duo hakkında sorular",
    restockTimes: "Apple, iPhone Duo stoklarını ne zaman yeniliyor?",
    configsPage: "Hangi iPhone Duo yapılandırmasının stoku en sık yenileniyor?",
    shortagePage: "iPhone Duo kıtlığı hafifliyor mu?",
    channelsPage: "Apple Store mu, operatör mü, satıcı mı?",
    apiPage: "Ücretsiz stok API'si",
    countries: "Ülkeler",
    status: "Hizmet durumu",
  },
  notFound: {
    title: "Burada bir şey yok",
    body: (stores: ReactNode, map: ReactNode) => <>Bu sayfa mevcut değil. Bunun yerine {stores} veya {map} sayfasına göz atın.</>,
    stores: "mağaza listesi",
    map: "canlı harita",
    home: "Ana sayfaya dönün",
  },
};
