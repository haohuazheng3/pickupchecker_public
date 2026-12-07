import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "restocks-most");
}

/** /which-apple-homeview-restocks-most: the six Apple HomeView versions side by side (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="restocks-most" />;
}
