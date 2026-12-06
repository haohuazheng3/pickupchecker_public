import { MODELS, PART_INDEX, catalogFor, isGearKey, productModelByKey, modelKeyFor, type ProductKey } from "@/lib/apple/catalog";
import { modelStock } from "@/lib/stock/queries";
import { alertHref } from "@/lib/seo/enrich";
import type { Product } from "@/lib/seo/products";
import { QuickCheck, type QuickCheckData } from "./QuickCheck";

async function stockFor(model: ProductKey, parts?: Set<string>): Promise<Record<string, number>> {
  const rows = await modelStock(model);
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (r.status !== "available") continue;
    if (parts && !parts.has(r.partNumber)) continue;
    const item = PART_INDEX.get(r.partNumber);
    if (!item || modelKeyFor(item.model) !== model) continue;
    out[r.storeNumber] = (out[r.storeNumber] ?? 0) + 1;
  }
  return out;
}

/**
 * Server half of the first-screen checker. With a model: all three phones, switchable. With a product
 * (a color or storage page, or any page of another tracked product): that product only, counting just its
 * configurations.
 */
export async function QuickCheckServer({ model, product }: { model: ProductKey; product?: Product }) {
  if (product && (product.kind !== "model" || isGearKey(product.model))) {
    const key = product.model;
    const m = productModelByKey(key)!;
    const data: QuickCheckData = {
      stock: { [key]: await stockFor(key, new Set(product.parts)) } as Record<ProductKey, Record<string, number>>,
      configs: { [key]: product.parts.length } as Record<ProductKey, number>,
      models: [{ key, name: m.name, short: m.short }],
      alerts: { [key]: alertHref({ model: key, storage: product.storage, color: product.color }) } as Record<ProductKey, string>,
      slugs: { [key]: product.slug } as Record<ProductKey, string>,
      label: product.name,
    };
    return <QuickCheck data={data} initialModel={key} />;
  }
  const counts = await Promise.all(MODELS.map((m) => stockFor(m.key)));
  const data: QuickCheckData = {
    stock: Object.fromEntries(MODELS.map((m, i) => [m.key, counts[i]])) as Record<ProductKey, Record<string, number>>,
    configs: Object.fromEntries(MODELS.map((m) => [m.key, catalogFor(m.key).length])) as Record<ProductKey, number>,
    models: MODELS.map((m) => ({ key: m.key, name: m.name, short: m.short })),
    alerts: Object.fromEntries(MODELS.map((m) => [m.key, alertHref({ model: m.key })])) as Record<ProductKey, string>,
    slugs: Object.fromEntries(MODELS.map((m) => [m.key, m.slug])) as Record<ProductKey, string>,
  };
  return <QuickCheck data={data} initialModel={model} />;
}
