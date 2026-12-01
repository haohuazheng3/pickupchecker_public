/**
 * Three things FlowGlance showed on 2026-11-27 (owner: "去 FlowGlance 去看有什么用户体验 bug 去修复"):
 *
 *  1. Clerk's UI bundle was loaded on every page although the sign-in is our own. For a visitor whose browser did
 *     not get that one script (an app back from the background with no network yet, a blocker) Clerk never started
 *     on that page: 9 people and 50 failed loads in two days, and three more scripts on every page view for nothing.
 *     ClerkProvider now says prefetchUI={false}.
 *  2. A member whose mail takes a minute to arrive asked for a new code again and again, each time typing the code the
 *     new request had just voided: 28 minutes to sign up on 11-13, no sign-in at all on 11-27 (they wrote in to have
 *     the plan cancelled instead). The form now says, from the second code on, that only the newest works, and what
 *     Clerk answered is tracked (signin_error), so a sign-in that never completes is no longer a guess.
 *  3. A member in Toronto pressed "Near me" eight times on the US store list, which could only ever answer with
 *     Buffalo. The picker now offers the stores of the country the visitor is in.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CDICTS } from "@/lib/i18n/cdict/all";
import { ALL_CODES, COUNTRIES } from "@/lib/apple/countries";
import { alertHref } from "@/lib/seo/enrich";

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
});

describe("Clerk without its UI bundle", () => {
  it("the provider does not load it", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    expect(layout).toContain("prefetchUI={false}");
    expect(layout).not.toContain("appearance="); // styling for components that are never mounted
  });

  it("and nothing in the site needs it: no Clerk component, no Clerk modal", () => {
    // With prefetchUI={false} these would have nothing to draw with. Whoever adds one takes the flag out first.
    const needsUi = /<(SignIn|SignUp|UserButton|UserProfile|SignInButton|SignUpButton|OrganizationSwitcher|OrganizationProfile|CreateOrganization|PricingTable|Waitlist|GoogleOneTap|UserAvatar)\b|\b(openSignIn|openSignUp|openUserProfile|mountSignIn|mountSignUp|mountUserButton|redirectToSignIn)\b/;
    const hits = files("src").filter((p) => needsUi.test(readFileSync(p, "utf8")));
    expect(hits).toEqual([]);
    // The one name that looks like Clerk's is our own button around clerk.signOut().
    expect(readFileSync("src/app/account/page.tsx", "utf8")).toMatch(/import \{ SignOutButton \} from "@\/components\/account\/SignOutButton"/);
  });

  it("the code field keeps the element Clerk draws its bot check in", () => {
    expect(readFileSync("src/components/alerts/EmailSignIn.tsx", "utf8")).toContain('<div id="clerk-captcha"');
  });
});

describe("a second code voids the first", () => {
  const src = readFileSync("src/components/alerts/EmailSignIn.tsx", "utf8");

  it("the form counts the codes asked for by address, across its own remounts", () => {
    expect(src).toContain("const SENT = new Map<string, number>();"); // module scope: Back and Next mount the form again
    expect(src).toContain("const n = (SENT.get(addr) ?? 0) + 1;");
    expect(src).toContain('track("code_sent", { n });');
    // A sign-in picked up after a reload has had at least one code.
    expect(src).toContain("setSent(Math.max(1, SENT.get(p.email) ?? 0));");
    expect(src).toContain("SENT.delete(email.trim().toLowerCase());");
  });

  it("and says which code works from the second one on, not before", () => {
    expect(src).toContain("{mode && sent > 1 && <p className=\"mt-1 text-xs font-medium text-warn\">{d.newestCode}</p>}");
  });

  it("what Clerk answered is tracked for both steps", () => {
    expect(src).toContain('track("signin_error", { stage: "send", code: clerkCode(e) ?? "other" });');
    expect(src).toContain('track("signin_error", { stage: "verify", code: clerkCode(e) ?? "other", mode, sent });');
  });

  it("every language has the line", () => {
    for (const [lang, d] of Object.entries(CDICTS)) {
      expect(d.alerts.signIn.newestCode.length, lang).toBeGreaterThan(10);
      if (lang !== "en") expect(d.alerts.signIn.newestCode, lang).not.toBe(CDICTS.en.alerts.signIn.newestCode);
    }
  });
});

describe("the visitor is in another country this site covers", () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

  it("the country header's code becomes ours, or nothing", async () => {
    const { countryOfIso } = await import("@/components/alerts/StorePicker");
    expect(countryOfIso("CA")).toBe("ca");
    expect(countryOfIso("ca")).toBe("ca");
    expect(countryOfIso("GB")).toBe("uk");
    expect(countryOfIso("US")).toBe("us");
    expect(countryOfIso("BR")).toBeNull(); // no stores tracked there
    expect(countryOfIso("")).toBeNull();
    expect(countryOfIso(null)).toBeNull();
    for (const cc of ALL_CODES) expect(countryOfIso(COUNTRIES[cc].iso), cc).toBe(cc);
  });

  it("its alert setup is the link every page already writes", async () => {
    const { elsewhereHref } = await import("@/components/alerts/StorePicker");
    for (const cc of ALL_CODES) expect(elsewhereHref(cc), cc).toBe(alertHref({ country: cc }));
    expect(elsewhereHref("ca")).toBe("/ca?model=duo#notify");
    expect(elsewhereHref("us")).toBe("/?model=duo#notify");
  });

  it("asked once per page, and a lookup that fails offers nothing", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ consentRequired: false, country: "CA" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const a = await import("@/components/alerts/StorePicker");
    expect(await a.visitorCountry()).toBe("ca");
    expect(await a.visitorCountry()).toBe("ca");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/geo");

    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Load failed"); }));
    const b = await import("@/components/alerts/StorePicker");
    expect(await b.visitorCountry()).toBeNull();

    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ consentRequired: true, country: null }), { status: 200 })));
    const c = await import("@/components/alerts/StorePicker");
    expect(await c.visitorCountry()).toBeNull();
  });

  it("the picker offers it: a switch on the dashboard, a link elsewhere, never while a place is being typed", () => {
    const src = readFileSync("src/components/alerts/StorePicker.tsx", "utf8");
    expect(src).toContain("const elsewhere = home && home !== active ? home : null;");
    expect(src).toContain("{elsewhere && !q.trim() && (");
    expect(src).toContain('onClick={() => { setPicked(elsewhere); setQ(""); setState(""); }}');
    expect(src).toContain("href={elsewhereHref(elsewhere)}");
  });

  it("every language has the line, with the country in it", () => {
    for (const [lang, d] of Object.entries(CDICTS)) {
      expect(d.alerts.picker.elsewhere, lang).toMatch(lang === "en" ? /\{inCountry\}/ : /\{country\}/);
    }
    // English uses the form that carries the article: "in the UK", "in the Netherlands".
    expect(COUNTRIES.uk.inName).toBe("in the UK");
  });
});
