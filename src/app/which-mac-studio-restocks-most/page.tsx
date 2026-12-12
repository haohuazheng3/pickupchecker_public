import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("mac-studio", "restocks-most");
}

/** /which-mac-studio-restocks-most: the two Mac Studio configurations side by side (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="mac-studio" kind="restocks-most" />;
}
