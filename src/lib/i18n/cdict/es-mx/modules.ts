import type { CDict } from "../en";

/** Spanish (Mexico) client strings: modules (MiniMap, and the other-trackers footnote). */
export const modules: CDict["modules"] = {
  minimap: {
    aria: "Abrir {label} en el mapa en vivo",
    cta: "Abrir en el mapa en vivo →",
  },
  reports: {
    legend: "Según otros rastreadores ({sources}), {range}",
    note: "{mark}: {what} publicados por {links} para {range}. Son observaciones de esos sitios, no resurtidos confirmados por PickupChecker, y ninguna de nuestras cifras los cuenta.",
    what: "resurtidos del {models}",
    whatAny: "resurtidos",
    markDashed: "En discontinua",
    markDashedRings: "Anillos discontinuos",
    markHollowDots: "Puntos huecos",
  },
};
