import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-tv-4k-restock-times";

export async function generateMetadata({ params }: PageProps<"/apple-tv-4k-restock-times/[state]">): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG, undefined, [(await params).state]);
}

/** /apple-tv-4k-restock-times/{state}: when the Apple Stores of one US state restock it, by hour, day, store and city (components/pages/GearTimesPage.tsx). */
export default async function Page({ params }: PageProps<"/apple-tv-4k-restock-times/[state]">) {
  return gearTimesRoute(SLUG, undefined, [(await params).state]);
}
