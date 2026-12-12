/**
 * German strings: gear — a new product's national stock page (where it is now by region, what it costs, three
 * questions) and the extra sections of its restock-times pages (weekdays, „nicht verfügbar“, how a restock is
 * counted, what to do when a store lists it). As in modules.gearNow / gearTimes, every sentence writes the product
 * through `gearName` (util.ts): an "Apple …" name stands bare ("Apple TV 4K"), a Mac takes its article and case
 * ("der Mac Studio", "den Mac Studio", "des Mac Studio"); the pronoun is `ihnEs` ("ihn" / "es"). `label` is the page's
 * German place phrase ("in Bayern", "bei Apple Rosenstraße"); `c` the country, named with inLand / regionWord.
 */
import type { Country } from "@/lib/apple/countries";
import { list } from "@/lib/i18n/format";
import type { Dict } from "../en";
import { LANG, cap, gearName, ihnEs, inLand, n, plural, regionWord } from "./util";

/** "A, B und 3 weitere". */
const words = (items: string[], more: number, c: Country) => list(LANG, more > 0 ? [...items, `${n(more, c.cc)} weitere`] : items, 99);
const km = (c: Country) => (c.unit === "mi" ? "Meilen" : "Kilometern");

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `Welche Apple Stores ${inLand(c.cc)} haben ${gearName.akk(name)} gerade vorrätig?`,
    nearLead: (o) => {
      const cc = o.c.cc;
      if (o.k === 0) {
        return o.n === 1
          ? `Der Apple Store ${inLand(cc)} bietet ${gearName.akk(o.name)} gerade nicht zur Abholung an – „in meiner Nähe“ heißt also: Wann füllt er auf? Ein Alarm kommt Sekunden, nachdem er ${ihnEs(o.name)} anbietet.`
          : `Keiner der ${n(o.n, cc)} Apple Stores ${inLand(cc)} bietet ${gearName.akk(o.name)} gerade zur Abholung an – „in meiner Nähe“ heißt also: Welcher Store füllt zuerst auf? Ein Alarm für die Stores, die Sie erreichen, kommt Sekunden, nachdem einer davon ${ihnEs(o.name)} anbietet.`;
      }
      const shown = o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store} in ${h.city} (${n(h.configs, cc)} von ${n(o.versions, cc)} Varianten)` : `${h.store} in ${h.city}`));
      const where = words(shown, o.k > 5 ? o.k - 5 : 0, o.c);
      return o.n === 1
        ? `Der Apple Store ${inLand(cc)} bietet ${gearName.akk(o.name)} gerade zur Abholung an: ${where}.`
        : `${n(o.k, cc)} von ${plural(o.n, "Apple Store", "Apple Stores", cc)} ${inLand(cc)} ${o.k === 1 ? "bietet" : "bieten"} ${gearName.akk(o.name)} gerade zur Abholung an: ${where}.`;
    },
    nearHead: (c) => [cap(regionWord(c)), "Stores mit Bestand jetzt"],
    nearCaption: (name, c) => `${name}: Abhol-Verfügbarkeit nach ${regionWord(c)} ${inLand(c.cc)}, Stand letzte Prüfung`,
    nearMe: (name, c, alert) => `Um jeden Store nach Ihrem Standort zu sortieren, öffnen Sie die Alarm-Einrichtung auf dieser Seite und tippen auf „In der Nähe“: Entfernungen per Straße in ${km(c)}, geschätzt, und jeder Store verlinkt die Route. [Alarm für ${gearName.akk(name)} einrichten](${alert}).`,
    priceH2: (name, c) => `Was kostet ${gearName.nom(name)} ${inLand(c.cc)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Apples Preise ${inLand(o.c.cc)} (${o.note}): ${list(LANG, o.tiers.map((t) => `${t.price} für ${t.label}`), 99)}. Jeder Apple Store verlangt dasselbe wie apple.com.`
      : `Apples Preis für ${gearName.akk(o.name)} ${inLand(o.c.cc)} beträgt ${o.tiers[0]?.price ?? ""} (${o.note}) – in jedem Apple Store genauso wie auf apple.com.`),
    priceHead: ["Variante", "Apples Preis"],
    priceCaption: (name, c) => `${name}: Apples Preise ${inLand(c.cc)}`,
    pickup: (name) => `Die Abholung kostet nichts extra: Sie bezahlen auf apple.com, wenn Sie ${gearName.akk(name)} mit Abholung im Store bestellen, und der Store legt ${ihnEs(name)} für Ihr gewähltes Zeitfenster zurück. Bringen Sie die Bestellbestätigung und einen Lichtbildausweis mit.`,
    faq: {
      priceQ: (name, c) => `Was kostet ${gearName.nom(name)} ${inLand(c.cc)}?`,
      taxQ: (name, c) => `Ist die Steuer im Preis ${gearName.von(name)} ${inLand(c.cc)} enthalten?`,
      taxA: (o) => (o.included
        ? `Ja: Apples Preis ${inLand(o.c.cc)}, ${o.price} für ${gearName.akk(o.name)}, ist ein Endpreis (${o.note}). Genau diesen Betrag zahlen Sie für eine Abholung.`
        : `Nein: Apples Preis ${inLand(o.c.cc)}, ${o.price} für ${gearName.akk(o.name)}, gilt ${o.note}; die Steuer kommt an der Kasse dazu.`),
      reserveQ: (name, c) => `Kann ich ${gearName.akk(name)} ${inLand(c.cc)} zur Abholung reservieren?`,
      reserveA: (o) => `Ja, sobald ein Store ${ihnEs(o.name)} anbietet: Sie kaufen ${gearName.akk(o.name)} auf apple.com mit Abholung im Store, und der Store legt ${ihnEs(o.name)} für Ihr Zeitfenster zurück.${o.k === 0 ? ` Im Moment bietet ${ihnEs(o.name)} kein Store an – mit einem Alarm erfahren Sie zuerst davon.` : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Nach Wochentag", unavailable: "„Nicht verfügbar“", method: "So wird gezählt", buying: "Beim Restock" },
    weekdaysH2: (name, label) => `An welchem Wochentag ist ${gearName.nom(name)} ${label} am häufigsten wieder verfügbar?`,
    weekdaysLead: (o) => <>Der <b className="text-ink">{o.day}</b> brachte bisher die meisten Restocks {gearName.von(o.name)} {o.label}: {n(o.k)} von {n(o.n)}, nach {o.span === 1 ? "einem Tag" : `${n(o.span)} Tagen`} Erfassung.</>,
    weekdayHead: "Wochentag",
    weekdaysNote: "Es zählt jeweils der lokale Tag des Stores. Ein Wochentag mit bisher mehr Restocks ist ein Muster, kein Versprechen.",
    unavailableH2: (name) => `Warum zeigt apple.com ${gearName.akk(name)} in jedem Store als „nicht verfügbar“?`,
    unavailableLead: (name) => `Weil Apple die Abholung nur anzeigt, solange ein Store ${gearName.akk(name)} zum Verkauf bereithält – und meistens tut das kein Store in Ihrer Nähe.`,
    unavailableBody: (o) => [
      `„Derzeit nicht verfügbar“ auf Apples Abholseite heißt: Dieser Store hat für das gewählte Zeitfenster nichts zum Abholen. Die Antwort gilt Store für Store – eine Lieferung erscheint nur bei dem Store, der sie bekommen hat.`,
      o.median
        ? `Ein Restock wartet selten auf die nächste Prüfung von Hand: Im Median stand ${gearName.nom(o.name)} ${o.label} etwa ${o.median} auf Apples Abholseite, bevor Apple wieder „nicht verfügbar“ zeigte.`
        : `Ein Restock kann weg sein, bevor Sie das nächste Mal von Hand nachsehen: Ein Angebot steht nur, solange niemand die Geräte kauft, und die gemessenen Angebote auf dieser Seite zeigen, wie lange das bisher war.`,
      o.days
        ? `„Nicht verfügbar“ sagt nichts über morgen: An ${o.days} erfassten Tagen gab es ${o.label} mindestens einen Restock ${gearName.von(o.name)}.`
        : `„Nicht verfügbar“ sagt nichts über morgen: Es beschreibt nur den Store in dem Moment, in dem Sie nachgesehen haben.`,
    ],
    methodH2: (name) => `Wie zählt PickupChecker einen Restock ${gearName.von(name)}?`,
    method: (o) => [
      `Geprüft wird ${o.label} auf Apples eigener Abholseite: jeder Store alle 15 Sekunden, Stores mit Alarm alle 5 Sekunden.`,
      `Ein Restock ist eine Variante ${gearName.von(o.name)}, die in einem Store von nicht verfügbar auf verfügbar wechselt, bestätigt durch zwei übereinstimmende Prüfungen.`,
      `Die erste Sichtung eines Stores zählt nicht: Da hat sich nichts geändert.`,
      `Ist eine Variante ausverkauft und binnen zwei Minuten wieder da, ist das derselbe Restock, kein neuer.`,
      `Uhrzeiten und Daten gelten in der Ortszeit des jeweiligen Stores; die Angebotsdauer läuft von der Prüfung, die das Angebot zuerst sah, bis zur ersten, die es nicht mehr sah.`,
    ],
    buyingH2: (name) => `Was tun, sobald ein Store ${gearName.akk(name)} anbietet?`,
    buyingLead: (name) => `Reservieren Sie sofort auf apple.com: Zurückgelegt ist ${gearName.nom(name)} erst, wenn die Bestellung durch ist – bis dahin kann ${ihnEs(name)} jemand anderes kaufen.`,
    buying: (o) => [
      `Öffnen Sie den Store-Link im Alarm oder die Seite ${gearName.von(o.name)} auf apple.com${o.many ? " und wählen Sie die Variante, die dieser Store anbietet" : ""}.`,
      `Wählen Sie Abholung in diesem Store und das früheste Zeitfenster.`,
      `Bezahlen Sie sofort: Wer vorher bei seinem Apple Account angemeldet ist und eine Zahlungsmethode hinterlegt hat, spart sich genau die Schritte, die ein Angebot kosten.`,
      `Holen Sie ${ihnEs(o.name)} in Ihrem Zeitfenster ab, mit Bestellbestätigung und Lichtbildausweis.`,
    ],
  },
};
