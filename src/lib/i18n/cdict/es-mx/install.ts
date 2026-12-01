import type { CDict } from "../en";

/**
 * Spanish (Mexico) client strings: install (the /install guide and its drawn phone screens). The mock labels are the
 * words iOS, Android and Chrome show in Spanish (Latin America): Compartir, Agregar a Inicio, Permitir, Configuración.
 */
export const install: CDict["install"] = {
  hero: {
    eyebrow: "App en la pantalla de inicio · sin descargas",
    title: "Alertas en tu pantalla de bloqueo.",
    lead: "Agrega PickupChecker a tu pantalla de inicio y permite las notificaciones. Los resurtidos llegan a tu pantalla de bloqueo en segundos.",
    seeSteps: "Ver los pasos",
    sendTest: "Enviar una prueba",
    turnOn: "Activar notificaciones",
    already: "**✓ Ya está todo listo.** Las alertas llegan a {label}. Con los pasos de abajo agregas también este dispositivo. {link}",
    myAlerts: "Mis alertas",
  },
  progress: {
    homeScreen: "En la pantalla de inicio",
    signedIn: "Sesión iniciada",
    on: "Notificaciones activadas",
    blocked: "Bloqueadas en Configuración: revisa el paso {n}.",
  },
  steps: {
    title: "Configura las notificaciones",
    intro: {
      ios: "En el iPhone y el iPad, las notificaciones solo funcionan desde la app de la pantalla de inicio.",
      android: "En Android instalarla es opcional; Chrome puede avisarte por sí solo.",
      desktop: "Funciona en el navegador. No hace falta instalar nada.",
    },
    tabsLabel: "Tu dispositivo",
    tabs: { ios: "iPhone / iPad", android: "Android", desktop: "Computadora" },
    ios: {
      safari: { title: "Abre pickupchecker.com en Safari", text: "Solo Safari. Ni Chrome ni el navegador integrado de otra app." },
      share: { title: "Toca Compartir", text: "En la barra inferior en el iPhone y arriba en el iPad." },
      choose: { title: "Elige «Agregar a Inicio»", text: "Desplázate hacia abajo si no lo ves." },
      add: { title: "Toca Agregar", text: "Deja el nombre PickupChecker." },
      open: { title: "Ábrela desde la pantalla de inicio e inicia sesión", text: "La app tiene su propio inicio de sesión. El mismo correo, las mismas alertas." },
      allow: { title: "Toca «Activar notificaciones» y luego Permitir", text: "El botón está en tu página de alertas. El iPhone lo pregunta una sola vez." },
    },
    android: {
      chrome: { title: "Abre pickupchecker.com en Chrome", text: "Samsung Internet y Edge también sirven. Los navegadores integrados de otras apps, no." },
      install: { title: "Instala la app", text: "Un toque, sin tienda de apps." },
      menu: { title: "Menú ⋮ → «Agregar a la pantalla principal»", text: "A veces aparece como **Instalar app**." },
      open: { title: "Abre PickupChecker e inicia sesión", text: "Desde la pantalla de inicio o el cajón de apps. El mismo correo, las mismas alertas." },
      allow: { title: "Toca «Activar notificaciones» y luego Permitir", text: "Android lo pregunta una sola vez. También funciona en la pestaña de Chrome." },
    },
    desktop: {
      allow: { title: "Toca «Activar notificaciones»", text: "Chrome, Edge, Firefox, Safari 16 o posterior. El navegador lo pregunta una sola vez." },
      install: { title: "Opcional: instálala como app", text: "En Chrome o Edge: el ícono de instalar de la barra de direcciones. Avisa incluso con el navegador cerrado." },
      phone: { title: "También en tu celular", text: "Inicia sesión en el celular con el mismo correo. Cada dispositivo con las notificaciones activadas recibe todas las alertas." },
    },
  },
  action: {
    install: "Instalar PickupChecker",
    on: "✓ Las notificaciones están activadas en este dispositivo.",
    sendTest: "Enviar una prueba",
    needsInstall: "Disponible cuando abras la app de la pantalla de inicio.",
    signInFirst: "Inicia sesión primero",
    signInThenOn: "Inicia sesión y actívalas",
    turnOn: "Activar notificaciones",
    denied: "Bloqueadas. Permite PickupChecker en Configuración y vuelve a cargar la página.",
  },
  notes: [
    { q: "¿Por qué Safari en el iPhone?", a: "Solo Safari puede agregar un sitio web a la pantalla de inicio. Los navegadores integrados en otras apps, no." },
    { q: "¿Y la batería?", a: "En tu celular no se ejecuta nada. Las revisiones las hacen nuestros servidores." },
    { q: "¿Y el correo?", a: "¿Ningún dispositivo con las notificaciones activadas? Entonces la alerta te llega por correo." },
    { q: "¿Varios dispositivos?", a: "Inicia sesión con el mismo correo en cada uno. Todos reciben todas las alertas." },
  ],
  cta: { title: "¿Aún no tienes ninguna alerta?", button: "Crea una alerta" },

  mocks: {
    share: "Compartir",
    shareSheet: { copy: "Copiar", readingList: "Agregar a la lista de lectura", bookmark: "Agregar marcador", favorites: "Agregar a Favoritos", addToHome: "Agregar a Inicio", markup: "Marcado" },
    addDialog: { cancel: "Cancelar", title: "Agregar a Inicio", add: "Agregar", note: "Se agregará un ícono a la pantalla de inicio para que puedas acceder rápidamente a este sitio web." },
    iosAlert: { title: "“PickupChecker” quiere enviarte notificaciones", text: "Las notificaciones pueden incluir alertas, sonidos y globos en los íconos. Puedes configurarlas en Configuración.", dontAllow: "No permitir", allow: "Permitir" },
    chromeMenuLabel: "Menú",
    chromeMenu: { before: ["Nueva pestaña", "Historial", "Descargas", "Favoritos", "Compartir…"], add: "Agregar a la pantalla principal", after: ["Sitio de escritorio"] },
    androidAlert: { title: "¿Permitir que PickupChecker te envíe notificaciones?", dontAllow: "No permitir", allow: "Permitir" },
    desktopAlert: { wantsTo: "pickupchecker.com quiere", show: "Mostrar notificaciones", block: "Bloquear", allow: "Permitir" },
    desktopInstall: { callout: "Instalar", title: "¿Instalar PickupChecker?", text: "Se abre en su propia ventana", cancel: "Cancelar", install: "Instalar" },
    lockScreen: { date: "jueves, 29 de octubre", now: "ahora", title: "iPhone 18 Pro 256GB Negro", body: "Apple Antara · Ciudad de México — Disponible Hoy. Toca para reservarlo en apple.com." },
  },
};
