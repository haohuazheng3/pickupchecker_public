import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "mac-studio-restock-times";

export async function generateMetadata({ params }: PageProps<"/mac-studio-restock-times/[state]/[city]">): Promise<Metadata> {
  const { state, city } = await params;
  return gearTimesRouteMetadata(SLUG, undefined, [state, city]);
}

/** /mac-studio-restock-times/{state}/{city}: the same for one city with two or more Apple Stores (a one-store city is its store's page). */
export default async function Page({ params }: PageProps<"/mac-studio-restock-times/[state]/[city]">) {
  const { state, city } = await params;
  return gearTimesRoute(SLUG, undefined, [state, city]);
}
