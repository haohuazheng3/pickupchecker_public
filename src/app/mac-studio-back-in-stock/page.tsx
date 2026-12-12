import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("mac-studio", "back-in-stock");
}

/** /mac-studio-back-in-stock: is the Mac Studio back in stock: the stores listing it now and the latest restocks (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="mac-studio" kind="back-in-stock" />;
}
