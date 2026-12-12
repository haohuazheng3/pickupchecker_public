"use client";
/**
 * The header's section links. English pages (the US and every English country tree) keep the links they always had
 * (/stock/iphone-duo…: pages with search and AI traffic keep their internal links as they were); a native version
 * links into its own tree (/ja-jp/stock/iphone-duo), and app pages into the person's language version.
 */
import { usePathname } from "next/navigation";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { useAppLocale, useT } from "@/components/i18n/LangProvider";
import { isAppPath, localeFromSegment } from "@/lib/i18n/locales";
import { GEAR, gearSoldIn } from "@/lib/apple/catalog-core";

/** The prefix of the country tree a path belongs to ("" for the US). */
export function treePrefix(pathname: string, app: string | null): string {
  const seg = pathname.split("/")[1];
  if (localeFromSegment(seg)?.native) return `/${seg}`;
  return isAppPath(pathname) && app ? `/${app}` : "";
}

/**
 * The live stock pages of the other tracked products, after the Duo's (owner 2026-12-12: the header should not lead
 * to the Duo alone). Added links only: the existing ones keep their order and targets. A native tree lists the
 * products its country sells (the Apple HomeView only in Canada's French version); English pages link to the US
 * pages, as the Duo link does. Product names are the same in every language.
 */
export function productLinks(p: string): { href: string; label: string }[] {
  const cc = p ? localeFromSegment(p.slice(1))?.cc ?? "us" : "us";
  return [...GEAR].reverse().filter((g) => gearSoldIn(g.key, cc)).map((g) => ({ href: `${p}/stock/${g.slug}`, label: g.short }));
}

export function HeaderNav({ variant }: { variant: "main" | "sections" }) {
  const pathname = usePathname() ?? "/";
  const app = useAppLocale();
  const d = useT().chrome.nav;
  const p = treePrefix(pathname, app?.id ?? null);
  const duo: [string, string] = [`${p}/stock/iphone-duo`, d.duoStock];
  const rest: [string, string][] = [[`${p}/restocks`, d.restocks], [`${p}/map`, d.map], [`${p}/stores`, d.stores], ["/pricing", d.pricing]];
  const products = productLinks(p);
  if (variant === "main") {
    const a = "whitespace-nowrap rounded-full px-3 py-2 hover:bg-ink/5 hover:text-ink";
    return (
      <nav className="hidden min-w-0 items-center gap-1 text-sm text-ink-2 md:flex" aria-label={d.main}>
        <Link className={a} href={duo[0]}>{duo[1]}</Link>
        {/* Room for them from 1280 px; below that they sit in the scrolling row under the header. */}
        {products.map((x) => <Link key={x.href} className={`${a} hidden xl:inline-flex`} href={x.href}>{x.label}</Link>)}
        {rest.map(([href, label]) => <Link key={href} className={a} href={href}>{label}</Link>)}
      </nav>
    );
  }
  const a = "shrink-0 rounded-full px-3 py-1.5 hover:bg-ink/5 hover:text-ink";
  return (
    <nav className="-mx-1 mt-2 flex gap-1 overflow-x-auto pb-0.5 text-sm text-ink-2 xl:hidden [scrollbar-width:none]" aria-label={d.sections}>
      {/* From md to xl the main row has every section but the products, so this row carries the products alone. */}
      <Link className={`${a} md:hidden`} href={duo[0]}>{duo[1]}</Link>
      {products.map((x) => <Link key={x.href} className={a} href={x.href}>{x.label}</Link>)}
      {rest.map(([href, label]) => <Link key={href} className={`${a} md:hidden`} href={href}>{label}</Link>)}
      <Link className={`not-in-app ${a} md:hidden`} href="/install">{d.getApp}</Link>
    </nav>
  );
}
