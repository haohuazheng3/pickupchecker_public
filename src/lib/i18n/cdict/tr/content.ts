import type { CDict } from "../en";

/** Turkish (Türkiye): client strings for content — the first-screen stock checker and the navigation skeletons. */
export const content: CDict["content"] = {
  quickCheck: {
    model: "iPhone modeli",
    search: "Posta kodu, şehir veya Apple Store",
    useLocation: "Konumumu kullan",
    nearMe: "📍 Yakınımda",
    locationOff: "Bu site için konum kapalı. Bunun yerine bir posta kodu yazın.",
    storesNow: "ABD'deki **{total} Apple Store'un {n} tanesinde** {what} şu anda mağazadan teslim alınabilir",
    // {place}: a postcode, a city, a store, or `you`; "… için" keeps it free of a case suffix.
    nearestTo: " · {place} için en yakın mağazalar",
    you: "konumunuz",
    noMatch: "Sonuç yok. 5 haneli bir posta kodu veya bir şehir deneyin.",
    inStock: "{n}/{total} stokta",
    soldOut: "Tükendi",
    alertMe: "Stoka girince bana haber ver",
    allStores: "{n} mağazanın tümü →",
    here: "burada",
  },
  skeleton: {
    loading: "Yükleniyor",
  },
};
