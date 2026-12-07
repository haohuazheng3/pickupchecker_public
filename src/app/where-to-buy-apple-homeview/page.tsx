import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "where-to-buy");
}

/** /where-to-buy-apple-homeview: where the Apple HomeView can be bought today, and Apple's price per country (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="where-to-buy" />;
}
