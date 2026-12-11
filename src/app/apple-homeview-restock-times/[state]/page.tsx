import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-restock-times";

export async function generateMetadata({ params }: PageProps<"/apple-homeview-restock-times/[state]">): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG, undefined, [(await params).state]);
}

/** /apple-homeview-restock-times/{state}: when the Apple Stores of one US state restock it, by hour, day, store and city (components/pages/GearTimesPage.tsx). */
export default async function Page({ params }: PageProps<"/apple-homeview-restock-times/[state]">) {
  return gearTimesRoute(SLUG, undefined, [(await params).state]);
}
