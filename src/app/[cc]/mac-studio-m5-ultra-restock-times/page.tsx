import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "mac-studio-m5-ultra-restock-times";

export async function generateMetadata({ params }: PageProps<"/[cc]/mac-studio-m5-ultra-restock-times">): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG, (await params).cc);
}

/** /{cc}/mac-studio-m5-ultra-restock-times: the same version in another country, in English and in the country's own language. */
export default async function Page({ params }: PageProps<"/[cc]/mac-studio-m5-ultra-restock-times">) {
  return gearTimesRoute(SLUG, (await params).cc);
}
