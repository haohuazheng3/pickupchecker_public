import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "back-in-stock");
}

/** /apple-homeview-back-in-stock: is the Apple HomeView back in stock: the stores listing it now and the latest restocks (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="back-in-stock" />;
}
