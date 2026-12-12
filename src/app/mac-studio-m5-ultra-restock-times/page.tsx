import type { Metadata } from "next";
import { gearTimesRoute, gearTimesRouteMetadata } from "@/components/pages/gearTimesRoutes";

export const dynamic = "force-dynamic";
const SLUG = "mac-studio-m5-ultra-restock-times";

export function generateMetadata(): Promise<Metadata> {
  return gearTimesRouteMetadata(SLUG);
}

/** /mac-studio-m5-ultra-restock-times: when US Apple Stores restock this one configuration of the Mac Studio (components/pages/GearTimesPage.tsx). */
export default function Page() {
  return gearTimesRoute(SLUG);
}
