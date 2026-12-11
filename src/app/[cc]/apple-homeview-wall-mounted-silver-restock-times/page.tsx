import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-wall-mounted-silver-restock-times";

export async function generateMetadata({ params }: PageProps<"/[cc]/apple-homeview-wall-mounted-silver-restock-times">): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG, (await params).cc);
}

/** /{cc}/apple-homeview-wall-mounted-silver-restock-times: the same version in another country that sells the Apple HomeView, in English and in the country's own language. */
export default async function Page({ params }: PageProps<"/[cc]/apple-homeview-wall-mounted-silver-restock-times">) {
  return gearTimesRoute(SLUG, (await params).cc);
}
