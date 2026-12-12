/**
 * Notification texts in Spanish (Mexico): push, alert email, "notifications stopped" email, device names, Stripe
 * checkout line. Plain TS, types only: the poller sends these too.
 */
import type { NotifyText } from "./en";

export const notifyEsMX: NotifyText = {
  pushTitle: (cfg: string) => cfg,
  // A Mac is feminine in Mexico ("la Mac Studio"): "reservarla".
  pushBody: (where: string, quote: string | null, model?: string) => `${where}${quote ? ` — ${quote}` : ""}. Toca para ${model && /^Mac/.test(model) ? "reservarla" : "reservarlo"} en apple.com.`,
  stillInStock: "Todavía disponible",
  testTitle: "Las notificaciones de PickupChecker están activadas",
  testBody: (time: string, device: string) => `Prueba enviada a las ${time} a tu ${device}. Las alertas de resurtido llegan igual, en segundos.`,
  device: {
    iphoneApp: "iPhone (app de la pantalla de inicio)",
    iphoneSafari: "iPhone (Safari)",
    androidApp: "Android (app instalada)",
    android: (browser: string) => `Android${browser ? ` (${browser})` : ""}`,
    computer: (browser: string) => `computadora${browser ? ` (${browser})` : ""}`,
    // Always follows "tu" ("a tu dispositivo").
    other: "dispositivo",
  },
  email: {
    subject: (cfg: string, store: string, more: number) => `Disponible: ${cfg} en ${store}${more > 0 ? ` y ${more} más` : ""}`,
    intro: "Buenas noticias: ya está disponible para recolección en la tienda:",
    reserve: "Reservar",
    store: "Tienda",
    tip: "La disponibilidad para recolección en la tienda dura muy poco: abre la app Apple Store o apple.com, elige «Recolección» y selecciona la tienda.",
    manage: (url: string) => `Administra o pausa esta alerta: ${url}`,
    htmlTitle: "Disponible ahora para recolección en la tienda",
    htmlReserve: "Reservar en apple.com",
    htmlStorePage: "Página de la tienda →",
    htmlTip: "La disponibilidad para recolección en la tienda dura muy poco: resérvalo en la app Apple Store o en apple.com, elige <b>Recolección</b> y selecciona la tienda.",
    htmlManage: "Administra o pausa esta alerta",
    cancel: (url: string) => `¿Ya lo compraste? Cancela cuando quieras: ${url}`,
    htmlGotIt: "¿Ya lo compraste?",
    htmlCancel: "Cancela cuando quieras",
    nudge: (url: string) => `Este correo llegó porque ningún celular tiene las notificaciones activadas en tu cuenta. Una notificación llega unos 3 segundos después de un resurtido: abre PickupChecker desde la pantalla de inicio y toca «Activar notificaciones»: ${url}`,
    htmlNudge: (url: string) => `Este correo llegó porque ningún celular tiene las notificaciones activadas en tu cuenta. Una <b>notificación llega unos 3 segundos</b> después de un resurtido: abre PickupChecker desde la pantalla de inicio y toca <b>Activar notificaciones</b>. <a href="${url}" style="color:#0a7f3f">Cómo hacerlo →</a>`,
  },
  checkoutSubmit: (plan: string, limit: number, fastSec: number, checkSec: number, alertSec: number) => `${plan}: ${limit} alertas. Tus tiendas se revisan cada ${fastSec} s (todas las tiendas, cada ${checkSec} s) y la notificación llega unos ${alertSec} s después de confirmarse un resurtido. Mensual, cancela cuando quieras.`,
  stopped: {
    deviceWord: { ios: "iPhone", android: "celular Android", desktop: "computadora", other: "dispositivo" },
    subject: (device: string) => `Las notificaciones se detuvieron en tu ${device}: abre PickupChecker desde la pantalla de inicio`,
    gone: (device: string) => `Tu ${device} dejó de aceptar las notificaciones de PickupChecker (el servicio de notificaciones indica que la suscripción ya no existe).`,
    byEmail: "Las alertas de resurtido de tus reglas te llegarán por correo hasta que vuelvas a activar las notificaciones.",
    reopenIos: "Abre PickupChecker desde tu pantalla de inicio (no desde Safari) y toca «Activar notificaciones» en la página de tu cuenta.",
    reopenOther: "Abre PickupChecker, ve a tu cuenta y toca «Activar notificaciones».",
    causes: "Causas comunes: se quitó la app de la pantalla de inicio, se desactivaron las notificaciones en Configuración o se restauró el celular.",
  },
  nudge: {
    subject: "Recibe las alertas de resurtido del iPhone Duo en tu celular, unos 3 segundos después",
    intro: "Tus alertas de PickupChecker llegan por correo porque ningún celular tiene las notificaciones activadas en tu cuenta. El correo es la vía lenta: un resurtido típico del iPhone Duo se agota en un minuto, mientras que una notificación llega unos 3 segundos después de confirmarlo.",
    howTitle: "Actívalas en menos de un minuto:",
    stepsIos: ["En tu iPhone, abre pickupchecker.com en Safari, toca Compartir y luego «Agregar a Inicio».", "Abre PickupChecker desde la pantalla de inicio (no desde Safari) e inicia sesión.", "En la página Cuenta, toca «Activar notificaciones» y luego «Permitir»."],
    stepsOther: "En Android o en una computadora: abre pickupchecker.com/account y toca «Activar notificaciones».",
    after: "Mientras ningún dispositivo esté activado, tus alertas seguirán llegando por correo; después llegarán como notificaciones y el correo se detendrá.",
    cta: (url: string) => `Guía con imágenes: ${url}`,
  },
  cancelled: {
    subject: (plan: string) => `Tu plan ${plan} de PickupChecker está cancelado`,
    intro: (plan: string) => `Tu suscripción ${plan} de PickupChecker está cancelada: no se renovará y no se te volverá a cobrar.`,
    until: (date: string) => `Tus alertas siguen funcionando hasta el ${date}, el final del periodo que ya pagaste. Después se detienen solas; no tienes que hacer nada más.`,
    resume: (url: string) => `¿Cambiaste de opinión? Antes de esa fecha, abre tu cuenta y toca "Reanudar la suscripción": ${url}`,
    confirm: "Guarda este correo como confirmación de la cancelación.",
  },
};
