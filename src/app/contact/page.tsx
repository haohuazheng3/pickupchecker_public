import type { Metadata } from "next";
import { Page } from "@/components/site/Page";
import { ContactForm } from "@/components/site/ContactForm";
import { ContactPlanNote } from "@/components/site/ContactPlanNote";
export const metadata: Metadata = { title: "Contact", description: "Questions about PickupChecker alerts, billing or a store we got wrong? Write to us; a person answers, usually the same day.", alternates: { canonical: "/contact" } };
export default function Contact() {
  return (
    <Page title="Contact" lead="Bugs, refunds, ideas.">
      {/* A signed-in member sees "Cancel subscription" (or that it is already cancelled) before writing in. */}
      <ContactPlanNote />
      <p>Email <a href="mailto:hello@pickupchecker.com">hello@pickupchecker.com</a> or use the form.</p>
      <ContactForm />
    </Page>
  );
}
