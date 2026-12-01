/**
 * Notification texts in Spanish (Spain): push, alert email, "notifications stopped" email, device names, Stripe
 * checkout line. Plain TS, types only: the poller sends these too.
 */
import type { NotifyText } from "./en";

export const notifyEs: NotifyText = {
  pushTitle: (cfg: string) => cfg,
  pushBody: (where: string, quote: string | null) => `${where}${quote ? ` — ${quote}` : ""}. Toca para reservarlo en apple.com.`,
  stillInStock: "Sigue disponible",
  testTitle: "Las notificaciones de PickupChecker están activadas",
  testBody: (time: string, device: string) => `Prueba enviada a las ${time} a tu ${device}. Las alertas de reposición llegan igual, en segundos.`,
  device: {
    iphoneApp: "iPhone (app de la pantalla de inicio)",
    iphoneSafari: "iPhone (Safari)",
    androidApp: "Android (app instalada)",
    android: (browser: string) => `Android${browser ? ` (${browser})` : ""}`,
    computer: (browser: string) => `ordenador${browser ? ` (${browser})` : ""}`,
    // Always follows "tu" ("a tu dispositivo").
    other: "dispositivo",
  },
  email: {
    subject: (cfg: string, store: string, more: number) => `Disponible: ${cfg} en ${store}${more > 0 ? ` y ${more} más` : ""}`,
    intro: "Buenas noticias: ya está disponible para recogida en tienda:",
    reserve: "Reservar",
    store: "Tienda",
    tip: "El stock para recogida vuela: abre la app Apple Store o apple.com, elige «Recogida» y selecciona la tienda.",
    manage: (url: string) => `Gestiona o pausa esta alerta: ${url}`,
    htmlTitle: "Disponible para recogida ahora",
    htmlReserve: "Reservar en apple.com",
    htmlStorePage: "Página de la tienda →",
    htmlTip: "El stock para recogida vuela: resérvalo en la app Apple Store o en apple.com, elige <b>Recogida</b> y selecciona la tienda.",
    htmlManage: "Gestiona o pausa esta alerta",
    cancel: (url: string) => `¿Ya tienes tu iPhone? Cancela cuando quieras: ${url}`,
    htmlGotIt: "¿Ya tienes tu iPhone?",
    htmlCancel: "Cancela cuando quieras",
    nudge: (url: string) => `Este correo llegó porque ningún teléfono tiene las notificaciones activadas en su cuenta. Una notificación llega unos 3 segundos después de una reposición: abra PickupChecker desde la pantalla de inicio y toque «Activar notificaciones»: ${url}`,
    htmlNudge: (url: string) => `Este correo llegó porque ningún teléfono tiene las notificaciones activadas en su cuenta. Una <b>notificación llega unos 3 segundos</b> después de una reposición: abra PickupChecker desde la pantalla de inicio y toque <b>Activar notificaciones</b>. <a href="${url}" style="color:#0a7f3f">Cómo hacerlo →</a>`,
  },
  checkoutSubmit: (plan: string, limit: number, fastSec: number, checkSec: number, alertSec: number) => `${plan}: ${limit} alertas. Tus tiendas se comprueban cada ${fastSec} s (todas las tiendas, cada ${checkSec} s) y el aviso llega unos ${alertSec} s después de confirmarse una reposición. Mensual, cancela cuando quieras.`,
  stopped: {
    deviceWord: { ios: "iPhone", android: "móvil Android", desktop: "ordenador", other: "dispositivo" },
    subject: (device: string) => `Las notificaciones se han detenido en tu ${device}: abre PickupChecker desde la pantalla de inicio`,
    gone: (device: string) => `Tu ${device} ha dejado de aceptar las notificaciones de PickupChecker (el servicio de notificaciones indica que la suscripción ya no existe).`,
    byEmail: "Las alertas de reposición de tus reglas te llegarán por correo hasta que vuelvas a activar las notificaciones.",
    reopenIos: "Abre PickupChecker desde tu pantalla de inicio (no desde Safari) y toca «Activar notificaciones» en la página de tu cuenta.",
    reopenOther: "Abre PickupChecker, ve a tu cuenta y toca «Activar notificaciones».",
    causes: "Causas habituales: se quitó la app de la pantalla de inicio, se desactivaron las notificaciones en Ajustes o se restauró el móvil.",
  },
  nudge: {
    subject: "Reciba las alertas de reposición del iPhone Duo en su teléfono, unos 3 segundos después",
    intro: "Sus alertas de PickupChecker llegan por correo porque ningún teléfono tiene las notificaciones activadas en su cuenta. El correo es la vía lenta: una reposición típica del iPhone Duo se agota en un minuto, mientras que una notificación llega unos 3 segundos después de confirmarla.",
    howTitle: "Actívelas en menos de un minuto:",
    stepsIos: ["En su iPhone, abra pickupchecker.com en Safari, toque Compartir y luego «Añadir a pantalla de inicio».", "Abra PickupChecker desde la pantalla de inicio (no desde Safari) e inicie sesión.", "En la página Cuenta, toque «Activar notificaciones» y luego «Permitir»."],
    stepsOther: "En Android o en un ordenador: abra pickupchecker.com/account y toque «Activar notificaciones».",
    after: "Mientras ningún dispositivo esté activado, sus alertas seguirán llegando por correo; después llegarán como notificaciones y el correo se detendrá.",
    cta: (url: string) => `Guía con imágenes: ${url}`,
  },
  cancelled: {
    subject: (plan: string) => `Tu plan ${plan} de PickupChecker está cancelado`,
    intro: (plan: string) => `Tu suscripción ${plan} de PickupChecker está cancelada: no se renovará y no se te volverá a cobrar.`,
    until: (date: string) => `Tus alertas siguen funcionando hasta el ${date}, el final del periodo que ya has pagado. Después se detienen solas; no tienes que hacer nada más.`,
    resume: (url: string) => `¿Has cambiado de opinión? Antes de esa fecha, abre tu cuenta y toca «Reanudar la suscripción»: ${url}`,
    confirm: "Guarda este correo como confirmación de la cancelación.",
  },
};
