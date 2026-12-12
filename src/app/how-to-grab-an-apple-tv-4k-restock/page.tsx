import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("apple-tv-4k", "how-to-grab");
}

/** /how-to-grab-an-apple-tv-4k-restock: how long an Apple TV 4K restock lasts and what to do before and during one (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="apple-tv-4k" kind="how-to-grab" />;
}
