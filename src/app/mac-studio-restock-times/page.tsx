import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("mac-studio", "restock-times");
}

/** /mac-studio-restock-times: when Apple restocks the Mac Studio, by hour, day, store and version (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="mac-studio" kind="restock-times" />;
}
