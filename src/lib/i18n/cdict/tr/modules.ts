import type { CDict } from "../en";

/** Turkish (Türkiye): client strings for modules (MiniMap, and the other-trackers footnote). */
export const modules: CDict["modules"] = {
  minimap: {
    // {label} is a store's name: "Apple Akasya mağazasını …" needs no suffix on it.
    aria: "{label} mağazasını canlı haritada açın",
    cta: "Canlı haritada açın →",
  },
  reports: {
    legend: "Diğer takip sitelerine göre ({sources}), {range}",
    note: "{mark}: {links} tarafından {range} için yayımlanan {what}. Bunlar o sitelerin gözlemleridir; PickupChecker'ın doğruladığı stok yenilemeleri değildir ve hiçbir rakamımıza dahil edilmez.",
    what: "{models} stok yenilemeleri",
    whatAny: "stok yenilemeleri",
    markDashed: "Kesikli çizgi",
    markDashedRings: "Kesikli halkalar",
    markHollowDots: "İçi boş noktalar",
  },
};
