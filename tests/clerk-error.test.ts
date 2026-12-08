/**
 * The sign-in form read the wrong field of Clerk's error (found in FlowGlance on 2026-12-05, owner: "都修").
 *
 * Clerk's API error carries the cause in errors[0].code; the object's own code is "api_response_error" for every
 * one of them. The form read the object's code first, so each signin_error event said "api_response_error", and
 * the translated sentences (cdict, alerts.signIn.clerk) were never found: a visitor on the French pages got Clerk's
 * English sentence seven times in a row. These tests build the error with Clerk's own class, so a change of its
 * shape in a later version shows up here and not in production.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ClerkAPIResponseError } from "@clerk/shared/error";
import { CDICTS } from "@/lib/i18n/cdict/all";
import { clerkCode, clerkMessage, clerkSentence, isAlreadyVerified, isUnknownAddress } from "@/lib/clerkError";

const apiError = (code: string, message: string, long?: string) =>
  new ClerkAPIResponseError(message, { data: [{ code, message, long_message: long ?? message }], status: 422 });

describe("what Clerk said went wrong", () => {
  it("is the cause's code, not the object's", () => {
    const e = apiError("form_code_incorrect", "Incorrect code", "The code you entered is incorrect.");
    expect((e as { code?: string }).code).toBe("api_response_error"); // the value the form used to log
    expect(clerkCode(e)).toBe("form_code_incorrect");
    expect(clerkSentence(e)).toBe("The code you entered is incorrect.");
  });

  it("falls back to the object's code and message when there is no entry", () => {
    expect(clerkCode({ code: "network_error", message: "offline" })).toBe("network_error");
    expect(clerkCode(new Error("Load failed"))).toBeUndefined();
    expect(clerkSentence(new Error("Load failed"))).toBe("Load failed");
    expect(clerkCode(null)).toBeUndefined();
    expect(clerkSentence(undefined)).toBeUndefined();
  });

  it("every language other than English shows its own sentence for every cause in its table", () => {
    const en = CDICTS.en.alerts.signIn;
    for (const [lang, dict] of Object.entries(CDICTS)) {
      const d = dict.alerts.signIn;
      for (const code of Object.keys(en.clerk)) {
        const shown = clerkMessage(apiError(code, "Clerk's own words"), d.clerk, lang === "en", d.failed);
        if (lang === "en") expect(shown, `${lang} ${code}`).toBe("Clerk's own words");
        else expect(shown, `${lang} ${code}`).toBe(d.clerk[code]);
      }
    }
  });

  it("a cause without a translation shows Clerk's sentence, and nothing at all shows ours", () => {
    const d = CDICTS.fr.alerts.signIn;
    expect(clerkMessage(apiError("something_new", "short", "A long explanation."), d.clerk, false, d.failed)).toBe("A long explanation.");
    expect(clerkMessage({}, d.clerk, false, d.failed)).toBe(d.failed);
    // a key of Object.prototype is not a translation
    expect(clerkMessage(apiError("constructor", "x"), d.clerk, false, d.failed)).toBe("x");
  });

  it("an unknown address is told by the cause, or by the sentence when there is no code", () => {
    expect(isUnknownAddress(apiError("form_identifier_not_found", "Couldn't find your account."))).toBe(true);
    expect(isUnknownAddress(apiError("form_identifier_not_found", "Compte introuvable"))).toBe(true); // not by the wording
    expect(isUnknownAddress({ message: "No account with this identifier" })).toBe(true);
    expect(isUnknownAddress(apiError("form_code_incorrect", "Incorrect code"))).toBe(false);
    expect(isUnknownAddress(null)).toBe(false);
  });
});

describe("the sign-in form", () => {
  const src = readFileSync("src/components/alerts/EmailSignIn.tsx", "utf8");

  it("reads Clerk's errors through the one module", () => {
    expect(src).toContain('from "@/lib/clerkError"');
    expect(src).not.toMatch(/\.error\.code\s*===/); // the object's code says nothing
    expect(src).not.toMatch(/function clerkCode|function clerkMessage/);
    expect(src).toContain("isUnknownAddress(created.error)");
  });

  it("logs the cause with each signin_error", () => {
    expect(src.match(/track\("signin_error", \{ stage: "(send|verify)", code: clerkCode\(e\) \?\? "other"/g)).toHaveLength(2);
  });
});

describe("a code that was already used (FlowGlance 2026-12-08)", () => {
  const src = readFileSync("src/components/alerts/EmailSignIn.tsx", "utf8");
  it("is recognised by its cause", () => {
    expect(isAlreadyVerified({ errors: [{ code: "verification_already_verified" }] })).toBe(true);
    expect(isAlreadyVerified({ errors: [{ code: "form_code_incorrect" }] })).toBe(false);
    expect(isAlreadyVerified(null)).toBe(false);
  });
  it("sends both sign-in and sign-up on to the attempt's status instead of repeating the error", () => {
    expect(src.match(/if \(r\.error && !isAlreadyVerified\(r\.error\)\) throw r\.error;/g)).toHaveLength(2);
  });
  it("logs what Clerk still wants when a verify fails", () => {
    expect(src).toMatch(/missing: mode === "signup" \? signUp\.missingFields/);
  });
});
