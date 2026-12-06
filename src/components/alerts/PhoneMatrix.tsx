"use client";
/**
 * Phones: a tab per model and, under it, every exact configuration as a grid — storage down the side,
 * colour across the top. Ticking a cell adds that phone (to every chosen store), unticking removes it.
 */
import { useState } from "react";
import { ALL_MODELS, COLOR_META, STORAGE_ORDER, type GearKey, type ModelKey, type ProductKey } from "@/lib/apple/catalog-us";
import { COUNTRIES, formatPrice, type CountryCode } from "@/lib/apple/countries";
import type { GeoStore } from "@/lib/geo";
import { phoneKey, type Phone } from "@/lib/alertSet";
import { useLang, useT } from "@/components/i18n/LangProvider";
import { fill, price, bidi } from "@/lib/i18n/format";
import { colorLabel } from "@/lib/i18n/places";
import type { Lang } from "@/lib/i18n/locales";

/**
 * A store as the picker of another country's page receives it (no hours or addresses: they stay on the server).
 * In another language: Apple's names there for the store, its city and its region (catalog.pickerStore).
 */
export type PickerStore = GeoStore & Required<Pick<GeoStore, "slug" | "country" | "region">> & { label?: string; cityLabel?: string; regionLabel?: string };

/**
 * What the alert setup offers: every configuration per model with its price, and — on another country's
 * pages — that country (prices in its currency) and its stores for the store list. Absent = the US.
 * In another language a configuration also carries its colour's name and price as written there.
 * The US catalogue also lists the other tracked products (Apple HomeView by style × finish, Apple TV 4K): each is
 * one more tab, and an alert on one is a rule like any phone's.
 */
export interface PhoneConfig { storage: string; color: string; price: number; partNumber: string; colorLabel?: string; priceLabel?: string }
export interface PhoneCatalog {
  configs: Record<ModelKey, PhoneConfig[]> & Partial<Record<GearKey, PhoneConfig[]>>;
  country?: CountryCode;
  stores?: PickerStore[];
}

export function PhoneMatrix({ catalog, selected, onToggle, initialModel, disabled = false }: {
  catalog: PhoneCatalog; selected: Phone[]; onToggle: (p: Phone) => void; initialModel?: ProductKey; disabled?: boolean;
}) {
  const d = useT().alerts.matrix;
  const lang = useLang();
  // What this country's catalogue offers: the phones, and in the US the other tracked products.
  const tabs = ALL_MODELS.filter((m) => (catalog.configs[m.key]?.length ?? 0) > 0);
  const offered = (k: string | undefined): k is ProductKey => Boolean(k && tabs.some((m) => m.key === k));
  const firstPicked = selected[0]?.model;
  const [model, setModel] = useState<ProductKey>(offered(initialModel) ? initialModel : offered(firstPicked) ? firstPicked : (tabs[0]?.key ?? ALL_MODELS[0].key));
  const configs = catalog.configs[model] ?? [];
  const storages = STORAGE_ORDER.filter((s) => configs.some((c) => c.storage === s));
  const colors = [...new Set(configs.map((c) => c.color))];
  const picked = new Set(selected.map(phoneKey));
  const countFor = (m: ProductKey) => selected.filter((p) => p.model === m).length;
  const colorName = (c: string) => configs.find((x) => x.color === c)?.colorLabel ?? colorLabel(c, lang);
  const priceOf = (cfg: (typeof configs)[number]) => (lang !== "en" ? cfg.priceLabel ?? price(lang, COUNTRIES[catalog.country ?? "us"], cfg.price)
    : catalog.country && catalog.country !== "us" ? formatPrice(COUNTRIES[catalog.country], cfg.price) : `$${cfg.price.toLocaleString("en-US")}`);
  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label={d.model}>
        {tabs.map((m) => {
          const n = countFor(m.key);
          return (
            // Colour inline: the global `button { color: inherit }` outranks a text-* utility.
            <button key={m.key} type="button" role="tab" aria-selected={model === m.key} onClick={() => setModel(m.key)} style={{ color: model === m.key ? "var(--on-ink)" : "var(--ink-2)" }}
              className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition ${model === m.key ? "border-ink bg-ink" : "border-line-2 hover:border-ink/30"}`}>
              {m.name}{n > 0 && <span className={`rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${model === m.key ? "bg-on-ink/20" : "bg-accent/15 text-accent"}`}>{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-4 max-w-2xl overflow-x-auto">
        <table className="w-full min-w-[18rem] border-separate border-spacing-1.5 text-sm" aria-label={fill(d.configs, { model: `${ALL_MODELS.find((m) => m.key === model)?.name}` })}>
          <thead>
            <tr>
              <th className="w-16" />
              {colors.map((c) => (
                <th key={c} scope="col" className="pb-1 text-center align-bottom text-xs font-medium text-ink-2">
                  <span className="mx-auto mb-1 block h-4 w-4 rounded-full border border-ink/15" style={{ background: COLOR_META[c]?.hex ?? "#888" }} aria-hidden />
                  {colorName(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {storages.map((s) => (
              <tr key={s}>
                <th scope="row" className="pe-1 text-start text-xs font-semibold text-ink-2">{s}</th>
                {colors.map((c) => {
                  const cfg = configs.find((x) => x.storage === s && x.color === c);
                  if (!cfg) return <td key={c} />;
                  const p = { model, storage: s, color: c };
                  const on = picked.has(phoneKey(p));
                  return (
                    <td key={c} className="p-0">
                      <button type="button" role="checkbox" aria-checked={on} aria-label={`${s} ${colorName(c)}`} disabled={disabled} onClick={() => onToggle(p)} style={{ color: on ? "var(--ink)" : "var(--ink-3)" }}
                        className={`flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl border text-xs transition disabled:opacity-50 ${on ? "border-accent bg-accent/10" : "border-line-2 hover:border-ink/30"}`}>
                        <span className={`flex h-4 w-4 items-center justify-center rounded-[5px] border text-[10px] font-bold ${on ? "border-accent bg-accent" : "border-ink/25"}`} style={on ? { color: "var(--accent-ink)" } : undefined} aria-hidden>{on ? "✓" : ""}</span>
                        <span className="tabular-nums">{priceOf(cfg)}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** "iPhone Duo 256GB Night Sky", or "Duo 256GB Night Sky" short; the colour in Apple's name for it in `lang`. */
export function phoneName(p: Phone, short = false, lang: Lang = "en"): string {
  const m = ALL_MODELS.find((x) => x.key === p.model);
  return `${short ? bidi(m?.short ?? p.model, lang) : m?.name ?? p.model} ${p.storage} ${colorLabel(p.color, lang)}`;
}
