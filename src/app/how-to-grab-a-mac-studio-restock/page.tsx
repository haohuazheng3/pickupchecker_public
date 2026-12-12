import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("mac-studio", "how-to-grab");
}

/** /how-to-grab-a-mac-studio-restock: how long a Mac Studio restock lasts and what to do before and during one (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="mac-studio" kind="how-to-grab" />;
}
