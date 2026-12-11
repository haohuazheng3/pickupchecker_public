import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-restock-times";

export async function generateMetadata({ params }: PageProps<"/[cc]/apple-homeview-restock-times/[region]/[city]">): Promise<Metadata> {
  const { cc, region, city } = await params;
  return gearTimesRouteMetadata(SLUG, cc, [region, city]);
}

/** /{cc}/apple-homeview-restock-times/{region}/{city}: one city of another country with two or more Apple Stores. */
export default async function Page({ params }: PageProps<"/[cc]/apple-homeview-restock-times/[region]/[city]">) {
  const { cc, region, city } = await params;
  return gearTimesRoute(SLUG, cc, [region, city]);
}
