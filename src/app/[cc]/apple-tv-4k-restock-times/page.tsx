import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { routeCountry, routeCountryForPage } from "@/components/pages/locale";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";
import { catalogFor } from "@/lib/apple/catalog";

export const dynamic = "force-dynamic";
const SLUG = "apple-tv-4k-restock-times";

export async function generateMetadata({ params }: PageProps<"/[cc]/apple-tv-4k-restock-times">): Promise<Metadata> {
  const { cc } = await params;
  const r = routeCountry(cc);
  if (!r) return {};
  return r.loc.native ? gearTimesRouteMetadata(SLUG, cc) : gearQuestionMetadata("apple-tv-4k", "restock-times", r.c);
}

/**
 * /{cc}/apple-tv-4k-restock-times: the same page for another country's Apple Stores, only where Apple sells the
 * Apple TV 4K (lib/seo/routes.ts answers the real 404 before anything streams). The English tree keeps the
 * question template it was published with; a country's own-language version (/{lang}-{cc}/…) is drawn by GearTimesPage.
 */
export default async function Page({ params }: PageProps<"/[cc]/apple-tv-4k-restock-times">) {
  const { cc } = await params;
  const r = routeCountry(cc);
  if (!r || catalogFor("apple-tv-4k", r.c.cc).length === 0) notFound();
  if (r.loc.native) return gearTimesRoute(SLUG, cc);
  routeCountryForPage(cc);
  return <GearQuestionPage product="apple-tv-4k" kind="restock-times" country={r.c} />;
}
