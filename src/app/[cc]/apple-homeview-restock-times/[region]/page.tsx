import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-restock-times";

export async function generateMetadata({ params }: PageProps<"/[cc]/apple-homeview-restock-times/[region]">): Promise<Metadata> {
  const { cc, region } = await params;
  return gearTimesRouteMetadata(SLUG, cc, [region]);
}

/** /{cc}/apple-homeview-restock-times/{region}: one region of another country, in English and in the country's own language (/{lang}-{cc}/…). */
export default async function Page({ params }: PageProps<"/[cc]/apple-homeview-restock-times/[region]">) {
  const { cc, region } = await params;
  return gearTimesRoute(SLUG, cc, [region]);
}
