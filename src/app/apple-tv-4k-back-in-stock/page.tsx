import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("apple-tv-4k", "back-in-stock");
}

/** /apple-tv-4k-back-in-stock: is the Apple TV 4K back in stock: the stores listing it now and the latest restocks (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="apple-tv-4k" kind="back-in-stock" />;
}
