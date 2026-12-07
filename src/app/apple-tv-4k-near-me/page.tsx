import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("apple-tv-4k", "near-me");
}

/** /apple-tv-4k-near-me: the Apple Stores with the Apple TV 4K now, ranked from where the reader is (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="apple-tv-4k" kind="near-me" />;
}
