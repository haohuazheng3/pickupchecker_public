/**
 * Dutch strings: gear — a new product's national stock page (where it is now by region, what it costs, three
 * questions) and the extra sections of its restock-times pages (weekdays, “niet beschikbaar”, how a restock is
 * counted, what to do when a store lists it). As in modules.gearNow / gearTimes, `name` is written with "een" /
 * "geen", bare, or inside a compound ("Mac Studio-aanvulling", "-uitvoering"), never with "de" / "het". `label` is the
 * page's Dutch place phrase ("in Noord-Holland", "bij Apple Haarlem"); `c` the country, named in Dutch.
 */
import type { Country, CountryCode } from "@/lib/apple/countries";
import { list, num } from "@/lib/i18n/format";
import { countryLabel } from "@/lib/i18n/places";
import type { Dict } from "../en";

const L = "nl" as const;
const n$ = (v: number) => num(L, v);
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const cnt = (x: number, one: string, many: string) => `${n$(x)} ${x === 1 ? one : many}`;
const ARTICLE: Partial<Record<CountryCode, string>> = { us: "de ", uk: "het ", ae: "de " };
/** "in Nederland", "in de Verenigde Staten". */
const inC = (c: Country) => `in ${ARTICLE[c.cc] ?? ""}${countryLabel(c.cc, L)}`;
const NOUN: Record<string, string> = {
  state: "staat", province: "provincie", area: "gebied", department: "departement", prefecture: "prefectuur",
  emirate: "emiraat", canton: "kanton", region: "gewest", county: "provincie", city: "stad",
};
/** The country's word for its regions, in Dutch (as views.tsx). */
const noun = (c: Country) => NOUN[c.regionNoun ?? "area"] ?? NOUN.area;
/** "A, B en nog 3". */
const words = (items: string[], more: number) => list(L, more > 0 ? [...items, `nog ${n$(more)}`] : items, 99);
const km = (c: Country) => (c.unit === "mi" ? "mijlen" : "kilometers");

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `Welke Apple Stores ${inC(c)} hebben nu een ${name}?`,
    nearLead: (o) => {
      if (o.k === 0) {
        return o.n === 1
          ? `De Apple Store ${inC(o.c)} heeft nu geen ${o.name} om af te halen, dus “in de buurt” draait om wanneer die winkel aanvult: een alert gaat seconden nadat hij er een aanbiedt de deur uit.`
          : `Geen van de ${n$(o.n)} Apple Stores ${inC(o.c)} heeft nu een ${o.name} om af te halen, dus “in de buurt” draait om welke winkel als eerste aanvult: een alert op de winkels waar je kunt komen, gaat seconden nadat een van die winkels er een aanbiedt de deur uit.`;
      }
      const shown = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store} in ${h.city} (${n$(h.configs)} van ${n$(o.versions)} uitvoeringen)` : `${h.store} in ${h.city}`));
      const where = words(shown, o.k > 5 ? o.k - 5 : 0);
      return o.n === 1
        ? `De Apple Store ${inC(o.c)} heeft nu een ${o.name} om af te halen: ${where}.`
        : `${n$(o.k)} van de ${cnt(o.n, "Apple Store", "Apple Stores")} ${inC(o.c)} ${o.k === 1 ? "heeft" : "hebben"} nu een ${o.name} om af te halen: ${where}.`;
    },
    nearHead: (c) => [cap(noun(c)), "Winkels met voorraad nu"],
    nearCaption: (name, c) => `Winkels met een ${name} om af te halen, per ${noun(c)} ${inC(c)}, bij de laatste check`,
    nearMe: (name, c, alert) => `Wil je elke winkel gerangschikt zien vanaf waar je bent? Open de alert-instellingen op deze pagina en tik op In de buurt: afstanden zijn geschat over de weg, in ${km(c)}, en elke winkel linkt naar een routebeschrijving. [Stel een ${name}-alert in](${alert}).`,
    priceH2: (name, c) => `Wat kost een ${name} ${inC(c)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Apples prijzen ${inC(o.c)} (${o.note}): ${list(L, o.tiers.map((t) => `${t.label} voor ${t.price}`), 99)}. Elke Apple Store rekent hetzelfde als apple.com.`
      : `Apples prijs voor een ${o.name} ${inC(o.c)} is ${o.tiers[0]?.price ?? ""} (${o.note}), dezelfde in elke Apple Store en op apple.com.`),
    priceHead: ["Uitvoering", "Apples prijs"],
    priceCaption: (name, c) => `${name}: Apples prijzen ${inC(c)}`,
    pickup: (name) => `Afhalen kost niets extra: je betaalt op apple.com wanneer je een ${name} reserveert met ophalen in de winkel geselecteerd, en de winkel legt je bestelling apart voor het tijdvak dat je kiest. Neem de orderbevestiging en een identiteitsbewijs mee.`,
    faq: {
      priceQ: (name, c) => `Wat kost een ${name} ${inC(c)}?`,
      taxQ: (name, c) => `Zit de belasting al in de prijs van een ${name} ${inC(c)}?`,
      taxA: (o) => (o.included
        ? `Ja: Apples prijs ${inC(o.c)}, ${o.price} voor een ${o.name}, is een eindprijs (${o.note}), dus dat is precies wat je voor afhalen betaalt.`
        : `Nee: Apples prijs ${inC(o.c)}, ${o.price} voor een ${o.name}, is ${o.note}; de belasting komt er bij het afrekenen bij.`),
      reserveQ: (name, c) => `Kan ik een ${name} reserveren om af te halen ${inC(c)}?`,
      reserveA: (o) => `Ja, zodra een winkel er een aanbiedt: je koopt een ${o.name} op apple.com met ophalen in de winkel geselecteerd, en de winkel legt je bestelling apart voor jouw tijdvak.${o.k === 0 ? " Nu heeft geen enkele winkel er een, dus met een alert ben je er als eerste bij." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Per weekdag", unavailable: "“Niet beschikbaar”", method: "Hoe we tellen", buying: "Bij een aanvulling" },
    weekdaysH2: (name, label) => `Op welke weekdag is een ${name} het vaakst weer op voorraad ${label}?`,
    weekdaysLead: (o) => <>Op <b className="text-ink">{o.day}</b> waren er tot nu toe de meeste {o.name}-aanvullingen {o.label}: {n$(o.k)} van de {n$(o.n)}, in {cnt(o.span, "dag", "dagen")} tijd.</>,
    weekdayHead: "Weekdag",
    weekdaysNote: "De eigen lokale dag van elke winkel. Een weekdag met tot nu toe meer aanvullingen is een patroon, geen belofte.",
    unavailableH2: (name) => `Waarom zegt apple.com dat een ${name} in elke winkel niet beschikbaar is?`,
    unavailableLead: (name) => `Omdat Apple ophalen alleen toont zolang een winkel een ${name} apart heeft liggen om te verkopen, en meestal heeft geen enkele winkel bij jou in de buurt dat.`,
    unavailableBody: (o) => [
      `“Niet beschikbaar” op Apples afhaalpagina betekent dat die winkel niets heeft om mee te geven voor het tijdvak dat je koos. Het antwoord geldt per winkel: een levering verschijnt alleen bij de winkel waar ze binnenkwam.`,
      o.median
        ? `Een aanvulling wacht zelden op de volgende check met de hand: de mediane ${o.name}-vermelding ${o.label} stond ongeveer ${o.median} op Apples afhaalpagina voordat Apple weer “niet beschikbaar” toonde.`
        : `Een aanvulling kan weg zijn voor je volgende check met de hand: een vermelding blijft staan zolang niemand de exemplaren koopt, en de gemeten vermeldingen op deze pagina laten zien hoe lang dat was.`,
      o.days
        ? `“Niet beschikbaar” zegt niets over morgen: op ${o.days} gevolgde dagen ${o.label} was er minstens één ${o.name}-aanvulling.`
        : `“Niet beschikbaar” zegt niets over morgen: het beschrijft alleen de winkel op het moment dat je keek.`,
    ],
    methodH2: (name) => `Hoe telt PickupChecker een ${name}-aanvulling?`,
    method: (o) => [
      `De check ${o.label} gebeurt op Apples eigen afhaalpagina: elke winkel elke 15 seconden, en winkels met een alert elke 5 seconden.`,
      `Een aanvulling is een ${o.name}-uitvoering die in één winkel van niet beschikbaar naar beschikbaar gaat, bevestigd door twee checks die overeenkomen.`,
      `De eerste keer dat we een winkel ermee zien, telt niet: toen veranderde er niets.`,
      `Een uitvoering die uitverkoopt en binnen twee minuten terug is, is dezelfde aanvulling, geen nieuwe.`,
      `Uren en datums zijn in de eigen lokale tijd van elke winkel; een vermelding duurt van de check die haar als eerste zag tot de eerste die haar niet meer zag.`,
    ],
    buyingH2: (name) => `Wat moet ik doen zodra een winkel een ${name} aanbiedt?`,
    buyingLead: (name) => `Reserveer meteen op apple.com: een ${name} is pas voor jou gereserveerd als de bestelling erdoor is, en tot die tijd kan de volgende koper hem pakken.`,
    buying: (o) => [
      `Open de winkellink in de alert, of de pagina van ${o.name} op apple.com${o.many ? ", en kies de uitvoering die die winkel heeft" : ""}.`,
      `Kies ophalen in die winkel en het vroegste tijdvak.`,
      `Betaal meteen: ben je vooraf ingelogd met je Apple Account en heb je een betaalmethode opgeslagen, dan vallen precies de stappen weg die je een vermelding kosten.`,
      `Haal hem op in je tijdvak, met de orderbevestiging en een identiteitsbewijs.`,
    ],
  },
};
