/**
 * Stringhe italiane: gear — la pagina nazionale della disponibilità dei nuovi prodotti (Apple HomeView, Apple TV 4K,
 * Mac Studio) e le sezioni aggiunte alle loro pagine degli orari dei rifornimenti. `name` arriva come lo mostra la
 * pagina; l'articolo viene da util (ilProdotto / delProdotto: «l'Apple TV 4K», «il Mac Studio»), mai scritto a mano,
 * e niente altro concorda con il prodotto (nessun pronome «lo/la» riferito al prodotto). `label` è un luogo con la sua
 * preposizione («a Roma», «in Italia»), `c` il paese, `note` la nota sulle tasse già in italiano (views.taxNote).
 */
import type { Dict } from "../en";
import { list } from "@/lib/i18n/format";
import { IT, n as N, ad, cap, dei, delProdotto, ilProdotto, inPaese, pl, regione } from "./util";

/** "il martedì" / "la domenica": the habitual weekday. */
const ilDay = (d: string) => (/^domenic/i.test(d) ? `la ${d}` : `il ${d}`);

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `Quali Apple Store ${inPaese(c.cc)} hanno ${ilProdotto(name)} disponibile in questo momento?`,
    nearLead: (o) => {
      const where = inPaese(o.c.cc);
      const items = o.have.slice(0, 5).map((h) => (o.versions > 1
        ? `${h.store} ${ad(h.city)} (${pl(h.configs, "versione", "versioni")} su ${N(o.versions)})`
        : `${h.store} ${ad(h.city)}`));
      const shown = list(IT, o.k > 5 ? [...items, `altri ${N(o.k - 5)}`] : items, 6);
      if (o.k === 0) {
        return `In questo momento ${o.n === 1 ? `l'Apple Store ${where} non ha` : `nessuno ${dei(o.n)} Apple Store ${where} ha`} ${ilProdotto(o.name)} disponibile per il ritiro, quindi «vicino a me» vuol dire capire quale negozio verrà rifornito per primo: un avviso sui negozi che puoi raggiungere parte pochi secondi dopo che uno di loro l'ha disponibile.`;
      }
      if (o.n === 1) return `In questo momento l'Apple Store ${where} ha ${ilProdotto(o.name)} disponibile per il ritiro: ${shown}.`;
      return `In questo momento ${o.k === 1 ? "1 Apple Store" : `${N(o.k)} Apple Store`} su ${N(o.n)} ${where} ${o.k === 1 ? "ha" : "hanno"} ${ilProdotto(o.name)} disponibile per il ritiro: ${shown}.`;
    },
    nearHead: (c) => [cap(regione(c)), "Negozi che ce l'hanno ora"],
    nearCaption: (name, c) => `Disponibilità ${delProdotto(name)} per il ritiro per ${regione(c)} ${inPaese(c.cc)}, all'ultimo controllo`,
    nearMe: (name, c, alert) => `Per ordinare tutti i negozi in base a dove ti trovi, apri la configurazione degli avvisi in questa pagina e tocca Vicino a me: le distanze sono su strada, in ${c.unit === "mi" ? "miglia" : "chilometri"} e stimate, e ogni negozio ha il link alle indicazioni. [Imposta un avviso per ${ilProdotto(name)}](${alert}).`,
    priceH2: (name, c) => `Quanto costa ${ilProdotto(name)} ${inPaese(c.cc)}?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Prezzi Apple ${inPaese(o.c.cc)}, ${o.note}: ${list(IT, o.tiers.map((t) => `${t.price} per la versione ${t.label}`), 6)}. In ogni Apple Store si paga quanto su apple.com.`
      : `Il prezzo Apple per ${ilProdotto(o.name)} ${inPaese(o.c.cc)} è di ${o.tiers[0]?.price ?? ""}, ${o.note}, lo stesso in tutti gli Apple Store e su apple.com.`),
    priceHead: ["Versione", "Prezzo Apple"],
    priceCaption: (name, c) => `${name}: prezzi Apple ${inPaese(c.cc)}`,
    pickup: (name) => `Il ritiro non costa nulla in più: paghi su apple.com quando acquisti ${ilProdotto(name)} con il ritiro in negozio selezionato, e il negozio tiene da parte l'ordine per la fascia oraria che hai scelto. Porta la conferma dell'ordine e un documento d'identità.`,
    faq: {
      priceQ: (name, c) => `Quanto costa ${ilProdotto(name)} ${inPaese(c.cc)}?`,
      taxQ: (name, c) => `Il prezzo ${delProdotto(name)} ${inPaese(c.cc)} include le tasse?`,
      taxA: (o) => (o.included
        ? `Sì: il prezzo Apple ${inPaese(o.c.cc)}, ${o.price} per ${ilProdotto(o.name)}, comprende già le tasse (${o.note}), quindi è quello che paghi per il ritiro.`
        : `No: il prezzo Apple ${inPaese(o.c.cc)}, ${o.price} per ${ilProdotto(o.name)}, si intende ${o.note}; le tasse si aggiungono al momento del pagamento.`),
      reserveQ: (name, c) => `Posso prenotare ${ilProdotto(name)} per il ritiro ${inPaese(c.cc)}?`,
      reserveA: (o) => `Sì, quando un negozio l'ha disponibile: acquisti ${ilProdotto(o.name)} su apple.com con il ritiro in negozio selezionato, e il negozio tiene da parte l'ordine per la tua fascia oraria.${o.k === 0 ? " In questo momento nessun negozio ce l'ha, quindi un avviso è il modo per arrivare primo." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Per giorno della settimana", unavailable: "«Non disponibile»", method: "Come viene contato", buying: "Quando è disponibile" },
    weekdaysH2: (name, label) => `In quale giorno della settimana ${ilProdotto(name)} torna disponibile più spesso ${label}?`,
    weekdaysLead: (o) => <><b className="text-ink">{cap(ilDay(o.day))}</b> è il giorno con più rifornimenti di {o.name} {o.label}: {N(o.k)} su {N(o.n)}, in {pl(o.span, "giorno", "giorni")} di monitoraggio.</>,
    weekdayHead: "Giorno della settimana",
    weekdaysNote: "Il giorno è quello locale di ciascun negozio. Un giorno con più rifornimenti finora è una tendenza, non una promessa.",
    unavailableH2: (name) => `Perché apple.com dice che ${ilProdotto(name)} non è disponibile in nessun negozio?`,
    unavailableLead: (name) => `Perché Apple mostra il ritiro solo quando un negozio ha unità di ${name} pronte da vendere, e il più delle volte nessun negozio vicino a te ne ha.`,
    unavailableBody: (o) => [
      "«Al momento non disponibile» sulla pagina di ritiro di Apple significa che quel negozio non ne ha da consegnarti per la fascia oraria scelta. La risposta è negozio per negozio: una consegna compare solo nel negozio che l'ha ricevuta.",
      o.median
        ? `Un rifornimento raramente aspetta il prossimo controllo fatto a mano: la disponibilità mediana ${delProdotto(o.name)} ${o.label} è durata circa ${o.median} prima di tornare «non disponibile».`
        : "Un rifornimento può sparire prima del prossimo controllo fatto a mano: una disponibilità dura finché nessuno compra le unità, e le disponibilità cronometrate in questa pagina mostrano quanto è durata finora.",
      o.days
        ? `«Non disponibile» non dice nulla su domani: ${o.days} giorni di monitoraggio ${o.label} hanno avuto almeno un rifornimento di ${o.name}.`
        : "«Non disponibile» non dice nulla su domani: descrive solo il negozio nel momento in cui hai controllato.",
    ],
    methodH2: (name) => `Come conta PickupChecker un rifornimento di ${name}?`,
    method: (o) => [
      `Ogni Apple Store ${o.label} viene controllato sulla pagina di ritiro di Apple: ogni negozio ogni 15 secondi, e i negozi con un avviso ogni 5 secondi.`,
      `Un rifornimento viene contato quando una versione di ${o.name} passa da non disponibile a disponibile in un negozio e due controlli concordi lo confermano.`,
      "La prima volta che un negozio viene visto con disponibilità non conta: in quel momento non è cambiato nulla.",
      "Una versione che si esaurisce e torna entro due minuti è lo stesso rifornimento, non uno nuovo.",
      "Ore e date sono nell'ora locale di ciascun negozio; una disponibilità dura dal controllo che l'ha vista per primo al primo che non la vedeva più.",
    ],
    buyingH2: (name) => `Cosa fare appena un negozio ha ${ilProdotto(name)} disponibile?`,
    buyingLead: (name) => `Acquista subito ${ilProdotto(name)} su apple.com: niente ti viene riservato finché l'ordine non va a buon fine, e fino ad allora il prossimo acquirente può arrivare prima di te.`,
    buying: (o) => [
      `Apri il link del negozio nell'avviso, oppure la pagina ${delProdotto(o.name)} su apple.com${o.many ? ", e scegli la versione disponibile in quel negozio" : ""}.`,
      "Scegli il ritiro in quel negozio e la prima fascia oraria.",
      "Paga subito: con l'accesso già fatto al tuo Account Apple e un metodo di pagamento salvato prima, salti i passaggi che fanno perdere una disponibilità.",
      "Ritira l'ordine nella tua fascia oraria con la conferma dell'ordine e un documento d'identità.",
    ],
  },
};
