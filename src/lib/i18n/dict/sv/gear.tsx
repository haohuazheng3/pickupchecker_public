/**
 * Swedish strings: gear — a new product's national stock page (where it is now by region, what it costs, three
 * questions) and the extra sections of its restock-times pages (weekdays, ”inte tillgänglig”, how a restock is
 * counted, what to do when a store lists it). As in modules.gearNow / gearTimes, `name` stands bare ("har Mac Studio
 * för hämtning", "påfyllningar av Apple TV 4K"), never with en / ett or a pronoun, so nothing has to agree with its
 * gender. `label` is the page's Swedish place phrase ("i Skåne", "på Apple Emporia"); `c` the country, named in Swedish.
 */
import type { Country } from "@/lib/apple/countries";
import type { Dict } from "../en";
import { cap, land, n, noun, taxWord, words } from "./util";

const inLand = (c: Country) => `i ${land(c.cc)}`;
/** "A, B och 3 till". */
const join = (items: string[], more: number) => words(more > 0 ? [...items, `${n(more)} till`] : items, 99);
const km = (c: Country) => (c.unit === "mi" ? "engelska mil" : "kilometer");

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `Vilka Apple Store-butiker ${inLand(c)} har ${name} just nu?`,
    nearLead: (o) => {
      if (o.k === 0) {
        return o.n === 1
          ? `Apple Store-butiken ${inLand(o.c)} har inte ${o.name} för hämtning just nu, så ”nära mig” handlar om när den fyller på: en bevakning skickar en notis sekunder efter att butiken listar ${o.name}.`
          : `Ingen av de ${n(o.n)} Apple Store-butikerna ${inLand(o.c)} har ${o.name} för hämtning just nu, så ”nära mig” handlar om vilken butik som fyller på först: en bevakning av butikerna du kan ta dig till skickar en notis sekunder efter att någon av dem fyller på.`;
      }
      const shown = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store} i ${h.city} (${n(h.configs)} av ${n(o.versions)} varianter)` : `${h.store} i ${h.city}`));
      const where = join(shown, o.k > 5 ? o.k - 5 : 0);
      return o.n === 1
        ? `Apple Store-butiken ${inLand(o.c)} har ${o.name} för hämtning just nu: ${where}.`
        : `${n(o.k)} av ${n(o.n)} Apple Store-butiker ${inLand(o.c)} har ${o.name} för hämtning just nu: ${where}.`;
    },
    nearHead: (c) => [cap(noun(c)), "Butiker med lager nu"],
    nearCaption: (name, c) => `${name} att hämta per ${noun(c)} ${inLand(c)}, vid senaste kontrollen`,
    nearMe: (name, c, alert) => `Vill du se alla butiker rangordnade från där du är: öppna bevakningen på sidan och tryck på Nära mig – avstånden är uppskattade längs vägen i ${km(c)}, och varje butik har en vägbeskrivning. [Bevaka ${name}](${alert}).`,
    priceH2: (name, c) => `Vad kostar ${name} ${inLand(c)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Apples priser ${inLand(o.c)}, ${o.note}: ${words(o.tiers.map((t) => `${t.label} för ${t.price}`), 99)}. Alla Apple Store-butiker tar samma pris som apple.com.`
      : `Apples pris för ${o.name} ${inLand(o.c)} är ${o.tiers[0]?.price ?? ""}, ${o.note}, detsamma i alla Apple Store-butiker och på apple.com.`),
    priceHead: ["Variant", "Apples pris"],
    priceCaption: (name, c) => `${name}: Apples priser ${inLand(c)}`,
    pickup: (name) => `Hämtning kostar inget extra: du betalar på apple.com när du reserverar ${name} med hämtning i butik vald, och butiken håller ordern åt dig till den tid du valt. Ta med orderbekräftelsen och en giltig legitimation.`,
    faq: {
      priceQ: (name, c) => `Vad kostar ${name} ${inLand(c)}?`,
      taxQ: (name, c) => `Ingår ${taxWord(c)} i priset för ${name} ${inLand(c)}?`,
      taxA: (o) => (o.included
        ? `Ja: Apples pris ${inLand(o.c)}, ${o.price} för ${o.name}, är ett slutpris (${o.note}), så det är vad du betalar vid hämtning.`
        : `Nej: Apples pris ${inLand(o.c)}, ${o.price} för ${o.name}, är ${o.note}; skatten läggs till i kassan.`),
      reserveQ: (name, c) => `Kan jag reservera ${name} för hämtning ${inLand(c)}?`,
      reserveA: (o) => `Ja, så snart en butik listar ${o.name}: du köper på apple.com med hämtning i butik vald, och butiken håller ordern åt dig till den tid du valt.${o.k === 0 ? ` Just nu har ingen butik ${o.name}, så en bevakning är sättet att hinna först.` : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Per veckodag", unavailable: "”Inte tillgänglig”", method: "Så räknas det", buying: "Vid en påfyllning" },
    weekdaysH2: (name, label) => `Vilken veckodag fylls ${name} på oftast ${label}?`,
    weekdaysLead: (o) => <>Flest påfyllningar av {o.name} {o.label} har kommit på <b className="text-ink">{o.day}ar</b>: {n(o.k)} av {n(o.n)}, under {o.span === 1 ? "en dags" : `${n(o.span)} dagars`} bevakning.</>,
    weekdayHead: "Veckodag",
    weekdaysNote: "Varje butiks egen lokala dag. En veckodag med fler påfyllningar hittills är ett mönster, inget löfte.",
    unavailableH2: (name) => `Varför står det ”inte tillgänglig” för ${name} i alla butiker på apple.com?`,
    unavailableLead: (name) => `För att Apple bara visar hämtning när en butik har ${name} att sälja, och för det mesta gäller det ingen butik nära dig.`,
    unavailableBody: (o) => [
      `”Inte tillgänglig” på Apples sida för hämtning betyder att butiken inte har något att lämna ut för den tid du valt. Svaret gäller butik för butik: en leverans syns bara i butiken som tog emot den.`,
      o.median
        ? `En påfyllning väntar sällan in nästa kontroll för hand: mediantiden som ${o.name} låg ute ${o.label} var cirka ${o.median}, sedan visade Apple ”inte tillgänglig” igen.`
        : `En påfyllning kan vara borta före nästa kontroll för hand: den ligger ute så länge ingen köper exemplaren, och de uppmätta tillfällena på sidan visar hur länge det har varit.`,
      o.days
        ? `”Inte tillgänglig” säger ingenting om i morgon: ${o.days} bevakade dagar ${o.label} hade minst en påfyllning av ${o.name}.`
        : `”Inte tillgänglig” säger ingenting om i morgon: det beskriver bara butiken i det ögonblick du frågade.`,
    ],
    methodH2: (name) => `Hur räknar PickupChecker en påfyllning av ${name}?`,
    method: (o) => [
      `Kontrollen ${o.label} sker på Apples egen sida för hämtning: alla butiker var 15:e sekund och butiker med en bevakning var 5:e sekund.`,
      `En påfyllning är att en ${o.name}-variant går från inte tillgänglig till tillgänglig i en butik, bekräftat av två kontroller som stämmer överens.`,
      `Första observationen av en butik räknas inte: då hade ingenting ändrats.`,
      `En variant som tar slut och är tillbaka inom två minuter är samma påfyllning, inte en ny.`,
      `Timmar och datum anges i varje butiks egen lokala tid; hur länge något låg ute räknas från kontrollen som först såg det till den första som inte längre gjorde det.`,
    ],
    buyingH2: (name) => `Vad ska jag göra när en butik listar ${name}?`,
    buyingLead: (name) => `Reservera direkt på apple.com: butiken håller ${name} åt dig först när ordern har gått igenom, och fram till dess kan nästa köpare hinna före.`,
    buying: (o) => [
      `Öppna butikens länk i notisen, eller sidan för ${o.name} på apple.com${o.many ? ", och välj den variant som butiken listar" : ""}.`,
      `Välj hämtning i den butiken och första lediga tid.`,
      `Betala direkt: är du redan inloggad med ditt Apple-konto och har en betalningsmetod sparad, slipper du just de steg som kostar dig påfyllningen.`,
      `Hämta i din tid med orderbekräftelsen och en giltig legitimation.`,
    ],
  },
};
