/**
 * The sections and questions the iPhone Duo's pages have and the other tracked products' pages (Apple HomeView,
 * Apple TV 4K, Mac Studio) lacked until 2026-12-12 (owner: "补齐全部…三款新产品"): a country's national stock page
 * (where it is now by region, what it costs, three questions) and the restock-times pages of every place and version
 * (weekdays, why every store says "unavailable", how a restock is counted, what to do the moment a store lists it).
 *
 * `name` is always the product's name as the page shows it ("Mac Studio", "Apple HomeView Tabletop Silver"); other
 * languages pick its article and case with their own helpers (German der/das, French le/la/l’, Italian il/lo/l’,
 * Mexican Spanish el/la), as their gearNow and gearTimes modules do. `label` is the place phrase the restock-times
 * page passes around ("in Ohio", "at Apple Easton Town Center"), `c` the country.
 */
import type { Country } from "@/lib/apple/countries";

const nn = (n: number) => n.toLocaleString("en-US");
const an = (name: string) => (/^[aeiou]/i.test(name) ? "an" : "a");
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export const gear = {
  /** A country's national stock page of the product (/{cc}/stock/{product}, English and native versions). */
  country: {
    /** H2 over the stores that have it, by region. */
    nearH2: (name: string, c: Country) => `Which Apple Stores ${c.inName} have the ${name} right now?`,
    /**
     * First sentence of that section: `k` of the `n` stores list it; `have` the first of them (store, city, how many
     * versions it lists; `versions` is how many the country sells, 1 for a product with one version).
     */
    nearLead: (o: { name: string; c: Country; k: number; n: number; versions: number; have: { store: string; city: string; configs: number }[] }) => (o.n === 1
      // A country with one Apple Store (Austria): no "1 of 1".
      ? `${o.k > 0 ? `${o.have[0]?.store ?? "The Apple Store"}, the only Apple Store ${o.c.inName}, lists` : `The only Apple Store ${o.c.inName} does not list`} the ${o.name} for pickup right now${o.k > 0 ? "" : ": an alert on it is sent seconds after it does"}.`
      : o.k === 0
      ? `None of the ${nn(o.n)} Apple Stores ${o.c.inName} lists the ${o.name} for pickup right now, so "near me" is a question of which store restocks first: an alert on the stores you can reach is sent seconds after one lists it.`
      : `${nn(o.k)} of the ${nn(o.n)} Apple Stores ${o.c.inName} list${o.k === 1 ? "s" : ""} the ${o.name} for pickup right now: ${list(o.have.slice(0, 5).map((h) => (o.versions > 1 ? `${h.store} in ${h.city} (${h.configs} of ${o.versions} versions)` : `${h.store} in ${h.city}`)))}${o.k > 5 ? `, and ${nn(o.k - 5)} more` : ""}.`),
    /** The table by region: head and caption. */
    nearHead: (c: Country) => [cap(c.regionNoun ?? "region"), "Stores with it now"],
    nearCaption: (name: string, c: Country) => `${name} pickup stock by ${c.regionNoun ?? "region"} ${c.inName}, at the last check`,
    /** Closing paragraph (markdown link to the alert setup). */
    nearMe: (name: string, c: Country, alert: string) => `To rank every store from where you are, open the alert setup on this page and tap Near me: distances are by road in ${c.unit === "mi" ? "miles" : "kilometres"}, estimated, and each store links to directions. [Set ${an(name)} ${name} alert](${alert}).`,
    /** H2 over the price. */
    priceH2: (name: string, c: Country) => `How much is the ${name} ${c.inName}?`,
    /**
     * Apple's price where the page is: one amount, or one per version (`tiers`, labels as the page shows them: "M5 Max",
     * "Tabletop"). `note` is the country's tax note ("VAT (19%) included", "before GST/HST and provincial sales tax").
     */
    priceLead: (o: { name: string; c: Country; tiers: { label: string; price: string }[]; note: string }) => (o.tiers.length > 1
      ? `Apple's prices ${o.c.inName}: ${list(o.tiers.map((t) => `${t.price} for the ${t.label}`))}, ${o.note}. Every Apple Store charges what apple.com does.`
      : `Apple's price for the ${o.name} ${o.c.inName} is ${o.tiers[0]?.price ?? ""}, ${o.note}, the same at every Apple Store and on apple.com.`),
    /** The price table: head and caption. */
    priceHead: ["Version", "Apple's price"],
    priceCaption: (name: string, c: Country) => `${name}: Apple's prices ${c.inName}`,
    /** Paragraph under the price: how paying for a pickup works. */
    pickup: (name: string) => `A pickup costs nothing extra: you pay on apple.com when you reserve the ${name} with in-store pickup selected, and the store holds it for the time slot you chose. Bring the order confirmation and an ID.`,
    faq: {
      priceQ: (name: string, c: Country) => `How much is the ${name} ${c.inName}?`,
      taxQ: (name: string, c: Country) => `Is tax included in the ${name} price ${c.inName}?`,
      /** `included`: the country's prices include tax (VAT, GST, consumption tax); `note` its tax note; `price` the lowest price. */
      taxA: (o: { name: string; c: Country; included: boolean; note: string; price: string }) => (o.included && /^no /i.test(o.note)
        // Hong Kong: nothing to include ("no sales tax in Hong Kong").
        ? `There is no tax to add: Apple's price ${o.c.inName}, ${o.price} for the ${o.name}, is what you pay for a pickup (${o.note}).`
        : o.included
        ? `Yes: Apple's price ${o.c.inName}, ${o.price} for the ${o.name}, has the tax in it (${o.note}), so it is what you pay for a pickup.`
        : `No: Apple's price ${o.c.inName}, ${o.price} for the ${o.name}, is ${o.note}; the tax is added at checkout.`),
      reserveQ: (name: string, c: Country) => `Can I reserve the ${name} for pickup ${c.inName}?`,
      reserveA: (o: { name: string; k: number }) => `Only once a store lists it, not before: you buy the ${o.name} on apple.com with in-store pickup selected, and the store holds it for your time slot.${o.k === 0 ? " Right now no store lists it, so an alert is the way to be first." : ""}`,
    },
  },

  /** The restock-times pages of a product, a version, a place (/{product}-restock-times…, GearTimesPage). */
  times: {
    /** In-page navigation names of the four sections. */
    nav: { weekdays: "By weekday", unavailable: "“Unavailable”", method: "How it is counted", buying: "When it is listed" },
    weekdaysH2: (name: string, label: string) => `On which day of the week is the ${name} restocked most ${label}?`,
    /** `day` the busiest weekday ("Tuesday"), with `k` of the `n` restocks over `span` days of tracking. */
    weekdaysLead: (o: { day: string; k: number; n: number; span: number; name: string; label: string }) => <><b className="text-ink">{o.day}</b> has carried the most {o.name} restocks {o.label}: {nn(o.k)} of {nn(o.n)}, over {nn(o.span)} days of tracking.</>,
    weekdayHead: "Weekday",
    /** Under the weekday table. */
    weekdaysNote: "Each store's own local day. A weekday with more restocks so far is a pattern, not a promise.",
    unavailableH2: (name: string) => `Why does apple.com say the ${name} is unavailable at every store?`,
    /** Bold first sentence: the answer. */
    unavailableLead: (name: string) => `Because Apple shows pickup only while a store has ${an(name)} ${name} set aside to sell, and most of the time no store near you does.`,
    /**
     * The paragraphs that follow. `median` "about 95 seconds" once enough listings are timed (else null); `days` how many
     * of the tracked days had at least one restock ("4 of 6"), null before the first.
     */
    unavailableBody: (o: { name: string; label: string; median: string | null; days: string | null }) => [
      `“Currently unavailable” on Apple's pickup page means that store has none to hand over for the slot you picked. It is answered store by store: a delivery shows up only at the store that received it.`,
      o.median
        ? `A restock rarely waits for the next check by hand: the median ${o.name} listing ${o.label} lasted ${o.median} before Apple showed it as gone again.`
        : `A restock can be gone before the next check by hand: a listing lasts as long as nobody buys the units, and the timed listings on this page show how long that has been.`,
      o.days
        ? `“Unavailable” says nothing about tomorrow: ${o.days} days of tracking ${o.label} had at least one ${o.name} restock.`
        : `“Unavailable” says nothing about tomorrow: it only describes the store at the moment you asked.`,
    ],
    methodH2: (name: string) => `How does PickupChecker count ${an(name)} ${name} restock?`,
    /** The bullet points. The first keeps the site's only check-frequency wording (tests/cadence-copy.test.ts). */
    method: (o: { name: string; label: string }) => [
      `Every Apple Store ${o.label} is checked on Apple's own pickup page: every store every 15 seconds, and stores with an alert every 5 seconds.`,
      `A restock is ${an(o.name)} ${o.name} version going from unavailable to available at one store, confirmed by two checks that agree.`,
      `The first time a store is seen with it is not counted: nothing changed then.`,
      `A version that sells out and is back within two minutes is the same restock, not a new one.`,
      `Hours and dates are each store's own local time; a listing time runs from the check that first saw it to the first that no longer did.`,
    ],
    buyingH2: (name: string) => `What should I do the moment a store lists the ${name}?`,
    buyingLead: (name: string) => `Reserve it on apple.com straight away: the ${name} is held for you only once the order goes through, and until then the next buyer can take it.`,
    /** The numbered steps. `many`: the product has more than one version. */
    buying: (o: { name: string; many: boolean }) => [
      `Open the store's link in the alert, or the ${o.name} on apple.com${o.many ? ", and choose the version that store lists" : ""}.`,
      `Choose in-store pickup at that store and the earliest time slot.`,
      `Pay right away: being signed in to your Apple Account with a payment method saved beforehand takes the steps that cost a listing out of the way.`,
      `Collect it in your slot with the order confirmation and an ID.`,
    ],
  },
};
