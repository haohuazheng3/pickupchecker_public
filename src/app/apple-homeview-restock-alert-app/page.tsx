import type { Metadata } from "next";
import { GearQuestionPage, gearQuestionMetadata } from "@/components/pages/GearQuestionPage";

export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return gearQuestionMetadata("homeview", "alert-app");
}

/** /apple-homeview-restock-alert-app: whether an app alerts you when the Apple HomeView is back in stock (components/pages/GearQuestionPage.tsx). */
export default function Page() {
  return <GearQuestionPage product="homeview" kind="alert-app" />;
}
