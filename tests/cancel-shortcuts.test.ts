/**
 * The ways out added 2026-11-22 after members kept emailing to cancel: the note under "Turn off" (turning
 * notifications off is not cancelling) and the hint for an account that never paid (wrong address).
 */
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@clerk/nextjs", () => ({ useClerk: () => ({ signOut: async () => undefined }) }));
vi.mock("@/components/ui/PendingLink", () => ({ PendingLink: (p: Record<string, unknown>) => createElement("a", p) }));
vi.mock("@/lib/track", () => ({ track: () => undefined }));

import { TurnOffNote } from "@/components/push/PushSetup";
import { OtherEmailHint } from "@/components/account/OtherEmailHint";
import { LangProvider } from "@/components/i18n/LangProvider";
import { CDICTS } from "@/lib/i18n/cdict/all";
import { nativeLocale } from "@/lib/i18n/locales";

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");

describe("cancel shortcuts", () => {
  it("after Turn off: the plan still renews, and the cancel link", () => {
    const html = renderToStaticMarkup(createElement(TurnOffNote, { renewing: { plan: "Plus", renewsAt: "2026-12-09T13:56:33Z" } }));
    expect(text(html)).toContain("Plus still renews on Dec 9: turning notifications off doesn't cancel it.");
    expect(html).toContain('href="/account/cancel"');
    expect(text(html)).toContain("Cancel subscription");
  });
  it("speaks the member's language (French)", () => {
    const fr = nativeLocale("fr-fr")!;
    const note = createElement(TurnOffNote, { renewing: { plan: "Plus", renewsAt: "2026-12-09T13:56:33Z" } });
    // LangProvider's props require children, so they are built first: an inline `children` fails react/no-children-prop.
    const props = { loc: fr, app: fr, d: CDICTS.fr, children: note };
    const html = renderToStaticMarkup(createElement(LangProvider, props));
    expect(text(html)).toContain("ne résilie pas");
    expect(text(html)).toContain("Résilier l’abonnement");
  });
  it("an account that never paid: which address it is, and a sign-out to switch", () => {
    const html = renderToStaticMarkup(createElement(OtherEmailHint, { email: "new@example.com" }));
    expect(text(html)).toContain("Signed in as new@example.com, which has no plan. Paid with a different email?");
    expect(text(html)).toContain("Sign out");
  });
  it("every language has the three new lines with their placeholders", () => {
    for (const [lang, d] of Object.entries(CDICTS)) {
      const p = d.alerts.plan;
      expect(p.turnOffNote, lang).toMatch(/\{plan\}[\s\S]*\{date\}|\{date\}[\s\S]*\{plan\}/);
      expect(p.contactCancel, lang).toContain("{plan}");
      expect(p.contactCancel, lang).toContain("{date}");
      expect(p.otherEmail, lang).toContain("{email}");
    }
  });
});
