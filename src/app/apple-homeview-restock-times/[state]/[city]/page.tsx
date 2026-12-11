import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-restock-times";

export async function generateMetadata({ params }: PageProps<"/apple-homeview-restock-times/[state]/[city]">): Promise<Metadata> {
  const { state, city } = await params;
  return gearTimesRouteMetadata(SLUG, undefined, [state, city]);
}

/** /apple-homeview-restock-times/{state}/{city}: the same for one city with two or more Apple Stores (a one-store city is its store's page). */
export default async function Page({ params }: PageProps<"/apple-homeview-restock-times/[state]/[city]">) {
  const { state, city } = await params;
  return gearTimesRoute(SLUG, undefined, [state, city]);
}
