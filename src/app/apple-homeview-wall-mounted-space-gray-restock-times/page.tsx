import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "apple-homeview-wall-mounted-space-gray-restock-times";

export function generateMetadata(): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG);
}

/** /apple-homeview-wall-mounted-space-gray-restock-times: when US Apple Stores restock this one version of the Apple HomeView (components/pages/GearTimesPage.tsx). */
export default function Page() {
  return gearTimesRoute(SLUG);
}
