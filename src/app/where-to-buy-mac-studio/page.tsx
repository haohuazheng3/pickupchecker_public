import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("mac-studio", "where-to-buy");
}

/** /where-to-buy-mac-studio: where the Mac Studio can be bought today, and Apple's price per country (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="mac-studio" kind="where-to-buy" />;
}
