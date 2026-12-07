import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "stock-checker");
}

/** /apple-homeview-stock-checker: the Apple HomeView stock checker: every Apple Store, by state and version (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="stock-checker" />;
}
