/**
 * The route files of the restock-times pages of Apple HomeView and Apple TV 4K (GearTimesPage.tsx) each name their
 * slug and call these two: one place decides which URL has a page (lib/content/gearTimesPlaces.ts; the proxy has
 * already answered the real 404s and 308s through lib/seo/routes.ts — this is the backstop).
 *
 * `ccSegment`: undefined for the US (no prefix), else the /[cc] segment — "ca" (the English tree) or "fr-ca" (a native
 * version). `segments`: the place, [] for the country, [region] or [region, city].
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COUNTRIES, type Country } from "@/lib/apple/countries";
import { gearTimesSold, gearTimesSubject, gearTimesTarget, type GearTimesSubject } from "@/lib/content/gearTimesPlaces";
import { EN_US, type Locale } from "@/lib/i18n/locales";
import { GearTimesPage, gearTimesMetadata } from "./GearTimesPage";
import { routeCountry, routeCountryForPage } from "./locale";

function resolve(slug: string, ccSegment: string | undefined, segments: string[], forPage: boolean): { c: Country; loc: Locale; subject: GearTimesSubject } | null {
  const subject = gearTimesSubject(slug);
  if (!subject) return null;
  const r = ccSegment === undefined ? { c: COUNTRIES.us, loc: EN_US } : forPage ? routeCountryForPage(ccSegment) : routeCountry(ccSegment);
  if (!r || !gearTimesSold(subject, r.c.cc)) return null;
  if (segments.length > 0) {
    const t = gearTimesTarget(subject, r.c.cc, segments[0], segments[1]);
    if (!t || !("page" in t)) return null;
  }
  return { ...r, subject };
}

export async function gearTimesRouteMetadata(slug: string, ccSegment?: string, segments: string[] = []): Promise<Metadata> {
  const r = resolve(slug, ccSegment, segments, false);
  return r ? gearTimesMetadata(r.c, r.subject, segments, r.loc) : {};
}

export function gearTimesRoute(slug: string, ccSegment?: string, segments: string[] = []) {
  const r = resolve(slug, ccSegment, segments, true);
  if (!r) notFound();
  return <GearTimesPage country={r.c} subject={r.subject} segments={segments} />;
}
