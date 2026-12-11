import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { routeCountry, routeCountryForPage } from "@/components/pages/locale";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";
import { catalogFor } from "@/lib/apple/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[cc]/which-apple-homeview-restocks-most">): Promise<Metadata> {
  const r = routeCountry((await params).cc);
  return r && !r.loc.native ? gearQuestionMetadata("homeview", "restocks-most", r.c) : {};
}

/**
 * /{cc}/which-apple-homeview-restocks-most: the six versions side by side at another country's Apple Stores. English tree
 * only, and only where Apple sells the Apple HomeView (lib/seo/routes.ts answers the real 404 before anything streams).
 */
export default async function Page({ params }: PageProps<"/[cc]/which-apple-homeview-restocks-most">) {
  const r = routeCountryForPage((await params).cc);
  if (!r || r.loc.native || catalogFor("homeview", r.c.cc).length === 0) notFound();
  return <GearQuestionPage product="homeview" kind="restocks-most" country={r.c} />;
}
