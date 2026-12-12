import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "how-to-grab");
}

/** /how-to-grab-an-apple-homeview-restock: how long an Apple HomeView restock lasts and what to do before and during one (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="how-to-grab" />;
}
