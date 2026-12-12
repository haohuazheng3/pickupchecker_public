/**
 * Server dictionaries: every string a page renders, per language. English is the source and the type; a
 * language that lacks a module falls back to English for it (the typecheck makes a finished language complete).
 */
import type { Lang } from "./locales";
import { en, type Dict } from "./dict/en";
import { DICTS } from "./dict/all";
import { productIt as productItDe } from "./dict/de/views";
import { productIt as productItEsMx } from "./dict/es-mx/views";

export type { Dict };
export function dict(lang: Lang): Dict {
  return DICTS[lang] ?? en;
}

type ProductWords = Dict["views"]["product"];
/**
 * Two languages word a few of a product page's lines by the product's gender, in the ones that say "it": German
 * ("es" of an iPhone or an Apple TV 4K, "er" of a Mac) and Mexican Spanish ("lo" / "la"). Their dictionaries export
 * those lines a second time; every other language has one wording for every product.
 */
const PRODUCT_IT: Partial<Record<Lang, (name: string) => Partial<ProductWords> | null>> = { de: productItDe, "de-CH": productItDe, "es-MX": productItEsMx };

/** A product page's words (views.product) for the product it shows: the dictionary's own, or its lines for that product's gender. */
export function productWords(D: Dict, lang: Lang, name: string): ProductWords {
  const own = PRODUCT_IT[lang]?.(name);
  return own ? { ...D.views.product, ...own } : D.views.product;
}
