import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("apple-tv-4k", "alert-app");
}

/** /apple-tv-4k-restock-alert-app: whether an app alerts you when the Apple TV 4K is back in stock (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="apple-tv-4k" kind="alert-app" />;
}
