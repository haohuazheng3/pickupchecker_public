import type { CDict } from "../en";

/** Spanish (Mexico) client strings: content — the first-screen stock checker and the navigation skeletons. */
export const content: CDict["content"] = {
  quickCheck: {
    model: "Modelo de iPhone",
    search: "Código postal, ciudad o Apple Store",
    useLocation: "Usar mi ubicación",
    nearMe: "📍 Cerca de mí",
    locationOff: "La ubicación está desactivada para este sitio. Escribe un código postal.",
    storesNow: "**{n} de {total}** Apple Store de EE. UU. tienen el {what} para recolección ahora",
    nearestTo: " · los más cercanos a {place}",
    you: "ti",
    noMatch: "Sin resultados. Prueba con un código postal de 5 dígitos o una ciudad.",
    inStock: "{n}/{total} disponibles",
    soldOut: "Agotado",
    alertMe: "Avísame cuando esté disponible",
    allStores: "Las {n} tiendas →",
    here: "aquí",
  },
  skeleton: {
    loading: "Cargando",
  },
};
