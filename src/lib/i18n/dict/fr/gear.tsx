/**
 * Chaînes françaises : gear — la page nationale de stock des nouveaux produits (Apple HomeView, Apple TV 4K, Mac Studio)
 * et les sections ajoutées à leurs pages d’heures de retour en stock. `name` arrive tel que la page l’affiche, déjà en
 * français ; son article vient de util (le / du / de : « l’Apple TV 4K », « le Mac Studio »), jamais d’un l’ ou d’un d’
 * écrit en dur, et rien d’autre ne s’accorde avec le produit (pas de pronom genré, pas d’inversion en « -il »).
 * `label` est une expression de lieu avec sa préposition (« à Paris », « dans le Rhône »), `c` le pays. `note` est la
 * mention de taxe déjà en français (views.taxNote). La typographie (espaces insécables) est appliquée par index.ts.
 */
import type { Dict } from "../en";
import { list, num, plural } from "@/lib/i18n/format";
import { IN, L, cap, de, du, duBefore, le, noun } from "./util";

const n = (v: number) => num("fr", v);
const jours = (v: number) => plural("fr", v, { one: "# jour", other: "# jours" });

export const gear: Dict["gear"] = {
  country: {
    nearH2: (name, c) => `Quels Apple Store ${IN[c.cc]} proposent ${le(name)} en retrait en ce moment ?`,
    nearLead: (o) => {
      const lg = L(o.c.cc);
      const where = IN[o.c.cc];
      const items = o.have.slice(0, 5).map((h) => (o.versions > 1
        ? `${h.store} à ${h.city} (${plural(lg, h.configs, { one: "# version", other: "# versions" })} sur ${num(lg, o.versions)})`
        : `${h.store} à ${h.city}`));
      const shown = list(lg, o.k > 5 ? [...items, `${num(lg, o.k - 5)} autres`] : items, 6);
      if (o.k === 0) {
        return `${o.n === 1 ? `L’Apple Store ${where} ne propose pas` : `Aucun des ${num(lg, o.n)} Apple Store ${where} ne propose`} ${le(o.name)} en retrait en ce moment : « près de chez moi » revient donc à savoir quel magasin sera réapprovisionné le premier. Une alerte sur les magasins où vous pouvez vous rendre part quelques secondes après que l’un d’eux l’affiche.`;
      }
      if (o.n === 1) return `L’Apple Store ${where} propose ${le(o.name)} en retrait en ce moment : ${shown}.`;
      return `${o.k === 1 ? "Un seul" : num(lg, o.k)} des ${num(lg, o.n)} Apple Store ${where} ${o.k === 1 ? "propose" : "proposent"} ${le(o.name)} en retrait en ce moment : ${shown}.`;
    },
    nearHead: (c) => [cap(noun(c).one), "Magasins qui l’ont"],
    nearCaption: (name, c) => `Stock en retrait ${du(name)} par ${noun(c).one} ${IN[c.cc]}, à la dernière vérification`,
    nearMe: (name, c, alert) => `Pour classer tous les magasins depuis votre position, ouvrez la création d’alerte sur cette page et touchez Près de moi : les distances sont estimées par la route, en ${c.unit === "mi" ? "miles" : "kilomètres"}, et chaque magasin mène à un itinéraire. [Créer une alerte ${name}](${alert}).`,
    priceH2: (name, c) => `Combien coûte ${le(name)} ${IN[c.cc]} ?`,
    priceLead: (o) => (o.tiers.length > 1
      ? `Prix d’Apple ${IN[o.c.cc]}, ${o.note} : ${list(L(o.c.cc), o.tiers.map((t) => `${t.price} pour la version ${t.label}`), 6)}. Chaque Apple Store applique le prix d’apple.com.`
      : `Le prix d’Apple pour ${le(o.name)} ${IN[o.c.cc]} est de ${o.tiers[0]?.price ?? ""}, ${o.note}, le même dans tous les Apple Store et sur apple.com.`),
    priceHead: ["Version", "Prix d’Apple"],
    priceCaption: (name, c) => `${name} : prix d’Apple ${IN[c.cc]}`,
    pickup: (name) => `Le retrait ne coûte rien de plus : vous payez sur apple.com en commandant ${le(name)} avec le retrait en magasin sélectionné, et le magasin garde votre commande pour le créneau choisi. Munissez-vous de la confirmation de commande et d’une pièce d’identité.`,
    faq: {
      priceQ: (name, c) => `Combien coûte ${le(name)} ${IN[c.cc]} ?`,
      taxQ: (name, c) => `Les taxes sont-elles comprises dans le prix ${du(name)} ${IN[c.cc]} ?`,
      taxA: (o) => (o.included
        ? `Oui : le prix d’Apple ${IN[o.c.cc]}, ${o.price} pour ${le(o.name)}, s’entend taxes comprises (${o.note}) ; c’est ce que vous payez pour un retrait.`
        : `Non : le prix d’Apple ${IN[o.c.cc]}, ${o.price} pour ${le(o.name)}, s’entend ${o.note} ; les taxes s’ajoutent au moment du paiement.`),
      reserveQ: (name, c) => `Peut-on réserver ${le(name)} en retrait ${IN[c.cc]} ?`,
      reserveA: (o) => `Oui, dès qu’un magasin l’affiche : vous achetez ${le(o.name)} sur apple.com en choisissant le retrait en magasin, et le magasin garde votre commande pour votre créneau.${o.k === 0 ? " Aucun magasin ne l’affiche en ce moment : une alerte est le moyen d’être le premier." : ""}`,
    },
  },

  times: {
    nav: { weekdays: "Par jour de la semaine", unavailable: "« Indisponible »", method: "Méthode de comptage", buying: "Quand un magasin l’affiche" },
    weekdaysH2: (name, label) => `Quel jour de la semaine compte le plus de retours en stock ${du(name)} ${label} ?`,
    weekdaysLead: (o) => <>C’est le <b className="text-ink">{o.day}</b>{` que PickupChecker a compté le plus de retours en stock ${duBefore(o.name)}`}{o.name} {o.label} : {n(o.k)} sur {n(o.n)}, en {jours(o.span)} de suivi.</>,
    weekdayHead: "Jour de la semaine",
    weekdaysNote: "Selon le jour local de chaque magasin. Un jour qui a compté plus de retours en stock jusqu’ici est une tendance, pas une promesse.",
    unavailableH2: (name) => `Pourquoi apple.com indique-t-il que ${le(name)} est indisponible dans tous les magasins ?`,
    unavailableLead: (name) => `Parce qu’Apple n’affiche le retrait que lorsqu’un magasin a du stock ${de(name)} mis de côté pour la vente, et la plupart du temps, aucun magasin près de chez vous n’en a.`,
    unavailableBody: (o) => [
      "« Actuellement indisponible » sur la page de retrait d’Apple signifie que ce magasin n’a rien à vous remettre pour le créneau choisi. La réponse est donnée magasin par magasin : une livraison n’apparaît que dans le magasin qui l’a reçue.",
      o.median
        ? `Un retour en stock attend rarement la prochaine vérification à la main : l’affichage médian ${du(o.name)} ${o.label} a duré environ ${o.median}, puis Apple est repassé à « indisponible ».`
        : "Un retour en stock peut disparaître avant la prochaine vérification à la main : un affichage dure tant que personne n’achète les unités, et les affichages mesurés sur cette page montrent combien de temps cela a duré.",
      o.days
        ? `« Indisponible » ne dit rien de demain : ${o.days} jours de suivi ${o.label} ont connu au moins un retour en stock ${de(o.name)}.`
        : "« Indisponible » ne dit rien de demain : cela décrit seulement le magasin au moment où vous avez demandé.",
    ],
    methodH2: (name) => `Comment PickupChecker compte-t-il un retour en stock ${de(name)} ?`,
    method: (o) => [
      `Chaque Apple Store ${o.label} est vérifié sur la page de retrait d’Apple elle-même : chaque magasin toutes les 15 secondes, et les magasins visés par une alerte toutes les 5 secondes.`,
      `Un retour en stock est compté quand une version ${du(o.name)} passe d’indisponible à disponible dans un magasin, et que deux vérifications concordantes le confirment.`,
      "La première fois qu’un magasin est vu avec du stock, rien n’est compté : rien n’a changé à ce moment-là.",
      "Une version qui s’épuise et revient en moins de deux minutes reste le même retour en stock, pas un nouveau.",
      "Heures et dates sont à l’heure locale de chaque magasin ; la durée d’un affichage va de la vérification qui l’a vu en premier à la première qui ne le voyait plus.",
    ],
    buyingH2: (name) => `Que faire dès qu’un magasin affiche ${le(name)} ?`,
    buyingLead: (name) => `Commandez ${le(name)} tout de suite sur apple.com : rien n’est mis de côté pour vous tant que la commande n’est pas validée, et d’ici là, l’acheteur suivant peut l’emporter.`,
    buying: (o) => [
      `Ouvrez le lien du magasin dans l’alerte, ou ${le(o.name)} sur apple.com${o.many ? ", et choisissez la version que ce magasin affiche" : ""}.`,
      "Choisissez le retrait dans ce magasin et le premier créneau.",
      "Payez sans attendre : en étant connecté à votre Compte Apple avec un moyen de paiement enregistré à l’avance, vous sautez les étapes qui font perdre une offre.",
      "Retirez votre commande pendant votre créneau, avec la confirmation de commande et une pièce d’identité.",
    ],
  },
};
