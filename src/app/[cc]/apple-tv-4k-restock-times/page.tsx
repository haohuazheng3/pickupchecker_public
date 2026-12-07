import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { routeCountry, routeCountryForPage } from "@/components/pages/locale";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";
import { catalogFor } from "@/lib/apple/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[cc]/apple-tv-4k-restock-times">): Promise<Metadata> {
  const r = routeCountry((await params).cc);
  return r && !r.loc.native ? gearQuestionMetadata("apple-tv-4k", "restock-times", r.c) : {};
}

/**
 * /{cc}/apple-tv-4k-restock-times: the same page for another country's Apple Stores. English tree only, and only where
 * Apple sells the Apple TV 4K (lib/seo/routes.ts answers the real 404 before anything streams).
 */
export default async function Page({ params }: PageProps<"/[cc]/apple-tv-4k-restock-times">) {
  const r = routeCountryForPage((await params).cc);
  if (!r || r.loc.native || catalogFor("apple-tv-4k", r.c.cc).length === 0) notFound();
  return <GearQuestionPage product="apple-tv-4k" kind="restock-times" country={r.c} />;
}
