/**
 * Textos en español de México: gear — la página nacional de disponibilidad de los productos nuevos (Apple HomeView,
 * Apple TV 4K, Mac Studio) y las secciones añadidas a sus páginas de horas de resurtido. `name` llega tal como lo muestra
 * la página; su artículo y su pronombre salen de words (el / del / al / loW: «el Apple TV 4K», «la Mac Studio», como
 * escribe apple.com/mx), nunca de un «el» escrito a mano, y nada más concuerda con el producto. `label` es un lugar con
 * su preposición («en Ciudad de México»), `c` el país y `note` la nota de impuestos ya en español (views.taxNote).
 */
import type { Dict } from "../en";
import { list } from "@/lib/i18n/format";
import { L, aprox, cap, del, dePais, dias, el, elW, enPais, loW, losDias, n, noun, reposiciones, v } from "./words";

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `¿Qué Apple Store ${dePais(c.cc)} tienen ${el(name)} en este momento?`,
    nearLead: (o) => {
      const items = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store}, en ${h.city} (${n(h.configs)} de ${n(o.versions)} versiones)` : `${h.store}, en ${h.city}`));
      const shown = list(L, o.k > 5 ? [...items, `${n(o.k - 5)} más`] : items, 6);
      if (o.k === 0) {
        return `${o.n === 1 ? `El Apple Store ${dePais(o.c.cc)} no tiene` : `Ninguno de los ${n(o.n)} Apple Store ${dePais(o.c.cc)} tiene`} ahora ${el(o.name)} disponible para recoger, así que «cerca de mí» depende de qué tienda resurta primero: una alerta en las tiendas a las que puedas llegar te avisa segundos después de que una ${loW(o.name)} ponga disponible.`;
      }
      if (o.n === 1) return `El Apple Store ${dePais(o.c.cc)} tiene ahora ${el(o.name)} disponible para recoger: ${shown}.`;
      return `${n(o.k)} de los ${n(o.n)} Apple Store ${dePais(o.c.cc)} ${v(o.k, "tiene", "tienen")} ahora ${el(o.name)} disponible para recoger: ${shown}.`;
    },
    nearHead: (c) => [cap(noun(c).one), "Tiendas con disponibilidad ahora"],
    nearCaption: (name, c) => `Disponibilidad ${del(name)} para recolección por ${noun(c).one} ${enPais(c.cc)}, en la última revisión`,
    nearMe: (name, c, alert) => `Para ordenar todas las tiendas desde donde estás, abre la configuración de alertas de esta página y toca «Cerca de mí»: las distancias son por carretera, en ${c.unit === "mi" ? "millas" : "kilómetros"} y estimadas, y cada tienda tiene un enlace de cómo llegar. [Crea una alerta ${del(name)}](${alert}).`,
    priceH2: (name, c) => `¿Cuánto cuesta ${el(name)} ${enPais(c.cc)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Precios de Apple ${enPais(o.c.cc)}, ${o.note}: ${list(L, o.tiers.map((t) => `${t.price} la versión ${t.label}`), 6)}. Todos los Apple Store cobran lo mismo que apple.com.`
      : `El precio de Apple para ${el(o.name)} ${enPais(o.c.cc)} es de ${o.tiers[0]?.price ?? ""}, ${o.note}, el mismo en todos los Apple Store y en apple.com.`),
    priceHead: ["Versión", "Precio de Apple"],
    priceCaption: (name, c) => `${name}: precios de Apple ${enPais(c.cc)}`,
    pickup: (name) => `La recolección no cuesta nada extra: pagas en apple.com al comprar ${el(name)} con «Recolección» seleccionada, y la tienda te ${loW(name)} guarda para el horario que elijas. Lleva la confirmación del pedido y una identificación oficial.`,
    faq: {
      priceQ: (name, c) => `¿Cuánto cuesta ${el(name)} ${enPais(c.cc)}?`,
      taxQ: (name, c) => `¿El precio ${del(name)} ${enPais(c.cc)} incluye impuestos?`,
      taxA: (o) => (o.included
        ? `Sí: el precio de Apple ${enPais(o.c.cc)}, ${o.price} para ${el(o.name)}, ya incluye los impuestos (${o.note}), así que es lo que pagas al recoger${loW(o.name)}.`
        : `No: el precio de Apple ${enPais(o.c.cc)}, ${o.price} para ${el(o.name)}, se indica ${o.note}; los impuestos se suman al pagar.`),
      reserveQ: (name, c) => `¿Puedo reservar ${el(name)} para recoger${loW(name)} ${enPais(c.cc)}?`,
      reserveA: (o) => `Sí, en cuanto una tienda ${loW(o.name)} tenga disponible: compras ${el(o.name)} en apple.com eligiendo «Recolección» y te ${loW(o.name)} guardan para tu horario.${o.k === 0 ? ` En este momento ninguna tienda ${loW(o.name)} tiene, así que una alerta es la forma de ser el primero.` : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Por día de la semana", unavailable: "«No disponible»", method: "Cómo se cuenta", buying: "Cuando aparece" },
    weekdaysH2: (name, label) => `¿Qué día de la semana se resurte más ${el(name)} ${label}?`,
    weekdaysLead: (o) => <><b className="text-ink">{cap(losDias(o.day))}</b>{` es cuando más se ha resurtido ${elW(o.name)} `}{o.name} {o.label}: {n(o.k)} de {reposiciones(o.n)}, en {dias(o.span)} de seguimiento.</>,
    weekdayHead: "Día de la semana",
    weekdaysNote: "Cuenta el día local de cada tienda. Que un día haya tenido más resurtidos hasta ahora es una tendencia, no una promesa.",
    unavailableH2: (name) => `¿Por qué apple.com dice que ${el(name)} no está disponible en ninguna tienda?`,
    unavailableLead: (name) => `Porque Apple solo muestra la recolección mientras una tienda tiene unidades ${del(name)} apartadas para vender, y casi siempre ninguna tienda cerca de ti las tiene.`,
    unavailableBody: (o) => [
      "«No está disponible por el momento» en la página de recolección de Apple significa que esa tienda no tiene unidades para entregarte en el horario que elegiste. Se responde tienda por tienda: un envío solo aparece en la tienda que lo recibió.",
      o.median
        ? `Un resurtido rara vez espera a la siguiente revisión a mano: la aparición mediana ${del(o.name)} ${o.label} duró ${aprox(o.median)} antes de volver a agotarse.`
        : "Un resurtido puede desaparecer antes de la siguiente revisión a mano: una aparición dura mientras nadie compre las unidades, y las apariciones medidas de esta página muestran cuánto ha durado eso.",
      o.days
        ? `«No disponible» no dice nada de mañana: ${o.days} días de seguimiento ${o.label} tuvieron al menos un resurtido ${del(o.name)}.`
        : "«No disponible» no dice nada de mañana: solo describe la tienda en el momento en que preguntaste.",
    ],
    methodH2: (name) => `¿Cómo cuenta PickupChecker un resurtido ${del(name)}?`,
    method: (o) => [
      `Cada Apple Store ${o.label} se revisa en la propia página de recolección de Apple: cada tienda cada 15 segundos, y las tiendas con alerta cada 5 segundos.`,
      `Un resurtido es una versión ${del(o.name)} que pasa de no disponible a disponible en una tienda, confirmada por dos revisiones que coinciden.`,
      "La primera vez que se ve una tienda con disponibilidad no cuenta: en ese momento no cambió nada.",
      "Una versión que se agota y vuelve antes de dos minutos es el mismo resurtido, no uno nuevo.",
      "Las horas y las fechas son las locales de cada tienda; una aparición dura desde la revisión que la vio primero hasta la primera que ya no la vio.",
    ],
    buyingH2: (name) => `¿Qué hago en cuanto una tienda tenga ${el(name)}?`,
    buyingLead: (name) => `Compra ${el(name)} en apple.com de inmediato: nada queda apartado para ti hasta que se completa el pedido, y mientras tanto el siguiente comprador se ${loW(name)} puede llevar.`,
    buying: (o) => [
      `Abre el enlace de la tienda en la alerta, o ${el(o.name)} en apple.com${o.many ? ", y elige la versión que tiene esa tienda" : ""}.`,
      "Elige «Recolección» en esa tienda y el primer horario disponible.",
      "Paga de inmediato: con la sesión iniciada en tu Cuenta de Apple y un método de pago guardado de antemano te ahorras los pasos que hacen perder un resurtido.",
      "Recoge tu pedido en tu horario con la confirmación y una identificación oficial.",
    ],
  },
};
