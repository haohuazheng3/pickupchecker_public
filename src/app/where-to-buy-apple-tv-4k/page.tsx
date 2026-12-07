import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("apple-tv-4k", "where-to-buy");
}

/** /where-to-buy-apple-tv-4k: where the Apple TV 4K can be bought today, and Apple's price per country (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="apple-tv-4k" kind="where-to-buy" />;
}
