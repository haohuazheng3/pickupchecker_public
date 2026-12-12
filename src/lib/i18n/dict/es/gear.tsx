/**
 * Textos en español de España: gear — la página nacional de stock de los productos nuevos (Apple HomeView, Apple TV 4K,
 * Mac Studio) y las secciones añadidas a sus páginas de horas de reposición. `name` llega tal como lo muestra la página
 * y, como en gearNow y gearTimes, va con artículo masculino («el Mac Studio», «del Apple TV 4K»: así lo escribe Apple
 * España). `label` es un lugar con su preposición («en Madrid», «en España»), `c` el país y `note` la nota de impuestos
 * ya en español (views.taxNote).
 */
import type { Dict } from "../en";
import { list } from "@/lib/i18n/format";
import { L, aprox, cap, dePais, dias, enPais, losDias, n, noun, reposiciones, v } from "./words";

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `¿Qué Apple Store ${dePais(c.cc)} tienen el ${name} ahora mismo?`,
    nearLead: (o) => {
      const items = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store}, en ${h.city} (${n(h.configs)} de ${n(o.versions)} versiones)` : `${h.store}, en ${h.city}`));
      const shown = list(L, o.k > 5 ? [...items, `${n(o.k - 5)} más`] : items, 6);
      if (o.k === 0) {
        return `${o.n === 1 ? `El Apple Store ${dePais(o.c.cc)} no tiene` : `Ninguno de los ${n(o.n)} Apple Store ${dePais(o.c.cc)} tiene`} ahora el ${o.name} disponible para recogida, así que «cerca de mí» depende de qué tienda reponga primero: una alerta en las tiendas a las que puedas llegar te avisa segundos después de que una lo ponga disponible.`;
      }
      if (o.n === 1) return `El Apple Store ${dePais(o.c.cc)} tiene ahora el ${o.name} disponible para recogida: ${shown}.`;
      return `${n(o.k)} de los ${n(o.n)} Apple Store ${dePais(o.c.cc)} ${v(o.k, "tiene", "tienen")} ahora el ${o.name} disponible para recogida: ${shown}.`;
    },
    nearHead: (c) => [cap(noun(c).one), "Tiendas con stock ahora"],
    nearCaption: (name, c) => `Stock del ${name} para recogida por ${noun(c).one} ${enPais(c.cc)}, en la última comprobación`,
    nearMe: (name, c, alert) => `Para ordenar todas las tiendas desde donde estás, abre la configuración de alertas de esta página y toca «Cerca de mí»: las distancias son por carretera, en ${c.unit === "mi" ? "millas" : "kilómetros"} y estimadas, y cada tienda enlaza a cómo llegar. [Crea una alerta del ${name}](${alert}).`,
    priceH2: (name, c) => `¿Cuánto cuesta el ${name} ${enPais(c.cc)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Precios de Apple ${enPais(o.c.cc)}, ${o.note}: ${list(L, o.tiers.map((t) => `${t.price} la versión ${t.label}`), 6)}. Todos los Apple Store cobran lo mismo que apple.com.`
      : `El precio de Apple para el ${o.name} ${enPais(o.c.cc)} es de ${o.tiers[0]?.price ?? ""}, ${o.note}, el mismo en todos los Apple Store y en apple.com.`),
    priceHead: ["Versión", "Precio de Apple"],
    priceCaption: (name, c) => `${name}: precios de Apple ${enPais(c.cc)}`,
    pickup: (name) => `Recoger no cuesta nada extra: pagas en apple.com al comprar el ${name} con la recogida en tienda seleccionada, y la tienda te lo guarda para la franja horaria que elijas. Lleva la confirmación del pedido y un documento de identidad.`,
    faq: {
      priceQ: (name, c) => `¿Cuánto cuesta el ${name} ${enPais(c.cc)}?`,
      taxQ: (name, c) => `¿El precio del ${name} ${enPais(c.cc)} incluye impuestos?`,
      taxA: (o) => (o.included
        ? `Sí: el precio de Apple ${enPais(o.c.cc)}, ${o.price} para el ${o.name}, ya lleva los impuestos (${o.note}), así que es lo que pagas al recogerlo.`
        : `No: el precio de Apple ${enPais(o.c.cc)}, ${o.price} para el ${o.name}, se indica ${o.note}; los impuestos se suman al pagar.`),
      reserveQ: (name, c) => `¿Puedo reservar el ${name} para recogerlo ${enPais(c.cc)}?`,
      reserveA: (o) => `Sí, en cuanto una tienda lo tenga: compras el ${o.name} en apple.com con la recogida en tienda seleccionada y la tienda te lo guarda para tu franja horaria.${o.k === 0 ? " Ahora mismo ninguna tienda lo tiene, así que una alerta es la forma de ser el primero." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Por día de la semana", unavailable: "«No disponible»", method: "Cómo se cuenta", buying: "Cuando aparece" },
    weekdaysH2: (name, label) => `¿Qué día de la semana se repone más el ${name} ${label}?`,
    weekdaysLead: (o) => <><b className="text-ink">{cap(losDias(o.day))}</b> es cuando más se ha repuesto el {o.name} {o.label}: {n(o.k)} de {reposiciones(o.n)}, en {dias(o.span)} de seguimiento.</>,
    weekdayHead: "Día de la semana",
    weekdaysNote: "Cuenta el día local de cada tienda. Que un día haya tenido más reposiciones hasta ahora es una tendencia, no una promesa.",
    unavailableH2: (name) => `¿Por qué apple.com dice que el ${name} no está disponible en ninguna tienda?`,
    unavailableLead: (name) => `Porque Apple solo muestra la recogida mientras una tienda tiene un ${name} reservado para vender, y casi siempre ninguna tienda cerca de ti lo tiene.`,
    unavailableBody: (o) => [
      "«No disponible para recogida» en la página de recogida de Apple significa que esa tienda no tiene ninguno que entregarte en la franja elegida. Se responde tienda por tienda: una entrega solo aparece en la tienda que la ha recibido.",
      o.median
        ? `Una reposición rara vez espera a la siguiente comprobación a mano: la aparición mediana del ${o.name} ${o.label} duró ${aprox(o.median)} antes de volver a agotarse.`
        : "Una reposición puede desaparecer antes de la siguiente comprobación a mano: una aparición dura mientras nadie compre las unidades, y las apariciones medidas de esta página muestran cuánto ha durado eso.",
      o.days
        ? `«No disponible» no dice nada de mañana: ${o.days} días de seguimiento ${o.label} han tenido al menos una reposición del ${o.name}.`
        : "«No disponible» no dice nada de mañana: solo describe la tienda en el momento en que has preguntado.",
    ],
    methodH2: (name) => `¿Cómo cuenta PickupChecker una reposición del ${name}?`,
    method: (o) => [
      `Cada Apple Store ${o.label} se comprueba en la propia página de recogida de Apple: cada tienda cada 15 segundos, y las tiendas con alerta cada 5 segundos.`,
      `Una reposición es una versión del ${o.name} que pasa de no disponible a disponible en una tienda, confirmada por dos comprobaciones que coinciden.`,
      "La primera vez que se ve una tienda con stock no cuenta: en ese momento no ha cambiado nada.",
      "Una versión que se agota y vuelve en menos de dos minutos es la misma reposición, no una nueva.",
      "Las horas y las fechas son las locales de cada tienda; una aparición dura desde la comprobación que la vio primero hasta la primera que ya no la vio.",
    ],
    buyingH2: (name) => `¿Qué hago en cuanto una tienda tenga el ${name}?`,
    buyingLead: (name) => `Resérvalo en apple.com en el acto: el ${name} solo queda apartado para ti cuando el pedido se completa, y hasta entonces el siguiente comprador puede llevárselo.`,
    buying: (o) => [
      `Abre el enlace de la tienda en la alerta, o el ${o.name} en apple.com${o.many ? ", y elige la versión que tiene esa tienda" : ""}.`,
      "Elige la recogida en esa tienda y la primera franja horaria.",
      "Paga enseguida: con la sesión iniciada en tu Cuenta de Apple y un método de pago guardado de antemano te ahorras los pasos que hacen perder una reposición.",
      "Recógelo en tu franja con la confirmación del pedido y un documento de identidad.",
    ],
  },
};
