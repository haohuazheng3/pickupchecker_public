/**
 * Three things FlowGlance showed real visitors running into (2026-11-25, owner: "通过 FlowGlance 的用户操作来去推断用户有什么
 * bug 体验…你都去通过你的推演去修复"):
 *
 *  1. A sign-in waiting for its emailed code did not survive the page going away. On a phone, reading the code in the
 *     mail app lets the browser drop the page (an app's built-in browser above all); back on the site the lightbox was
 *     closed and the ticks gone. 9 of 28 visitors who asked for a code in two days never signed in, 8 of them from
 *     ChatGPT on a phone. Now the code step comes back by itself (lib/signInResume.ts).
 *  2. After a deployment the old build's files are gone: about 500 failed script/stylesheet loads a week, each leaving
 *     a page whose buttons do nothing until it is reloaded. Now a missing build file asks which deployment is live and
 *     reloads into the new one (components/site/VersionWatch.tsx).
 *  3. A device where notifications are blocked in the settings kept its server row, so the member's email stayed
 *     paused while nothing reached them. Now the row is removed (lib/push/client.ts forgetBlockedDevice; the browser
 *     side is exercised in tests/push-turn-off.test.ts).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { parsePendingSignIn, SIGNIN_RESUME_MS } from "@/lib/signInResume";
import { isBuildFile, isChunkLoadError } from "@/components/site/VersionWatch";

const NOW = Date.parse("2026-11-25T22:40:00Z");
const record = (p: Record<string, unknown> = {}) => JSON.stringify({
  at: NOW - 60_000, email: "someone@example.com", mode: "signin", href: "/it/stock/iphone-duo-512gb-star-white/rome?utm_source=chatgpt.com",
  set: { phones: [{ model: "duo", storage: "512GB", color: "Star White" }], stores: ["R597", "R605"] }, ...p,
});

describe("a sign-in waiting for its emailed code", () => {
  it("is picked up for as long as the code is good: ten minutes", () => {
    expect(SIGNIN_RESUME_MS).toBe(10 * 60 * 1000);
    const p = parsePendingSignIn(record(), NOW);
    expect(p).toMatchObject({ email: "someone@example.com", mode: "signin", href: "/it/stock/iphone-duo-512gb-star-white/rome?utm_source=chatgpt.com" });
    expect(p?.set).toEqual({ phones: [{ model: "duo", storage: "512GB", color: "Star White" }], stores: ["R597", "R605"] });
    expect(parsePendingSignIn(record({ at: NOW - SIGNIN_RESUME_MS + 1000 }), NOW)).not.toBeNull();
    expect(parsePendingSignIn(record({ at: NOW - SIGNIN_RESUME_MS }), NOW)).toBeNull();
    expect(parsePendingSignIn(record({ at: NOW + 5 * 60_000 }), NOW)).toBeNull(); // a clock set forward, or a made-up record
  });

  it("nothing unreadable or half there is picked up", () => {
    expect(parsePendingSignIn(null, NOW)).toBeNull();
    expect(parsePendingSignIn("not json", NOW)).toBeNull();
    expect(parsePendingSignIn("null", NOW)).toBeNull();
    expect(parsePendingSignIn(record({ mode: "reset" }), NOW)).toBeNull();
    expect(parsePendingSignIn(record({ email: "nobody" }), NOW)).toBeNull();
    expect(parsePendingSignIn(record({ at: "now" }), NOW)).toBeNull();
    // A sign-up is picked up the same way.
    expect(parsePendingSignIn(record({ mode: "signup" }), NOW)?.mode).toBe("signup");
  });

  it("only ever opens a link of this site, and only keeps ticks that look like ticks", () => {
    for (const href of ["https://elsewhere.example/?signin=1", "//elsewhere.example/x", "javascript:alert(1)", 42]) {
      const p = parsePendingSignIn(record({ href }), NOW);
      expect(p, String(href)).not.toBeNull();
      expect(p?.href, String(href)).toBeUndefined(); // the sign-in is still picked up where it is shown, nothing is opened
    }
    const p = parsePendingSignIn(record({ set: { phones: [{ model: "duo", storage: "512GB", color: "Star White" }, { model: 7 }, null], stores: ["R597", 12, null] } }), NOW);
    expect(p?.set).toEqual({ phones: [{ model: "duo", storage: "512GB", color: "Star White" }], stores: ["R597"] });
    expect(parsePendingSignIn(record({ set: "everything" }), NOW)?.set).toBeUndefined();
  });

  describe("on the device", () => {
    const store = new Map<string, string>();
    beforeEach(() => {
      store.clear();
      vi.useFakeTimers({ now: NOW });
      vi.stubGlobal("window", { location: { href: "https://pickupchecker.com/stock/iphone-duo", origin: "https://pickupchecker.com" } });
      vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    });
    afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

    it("kept when the code is sent, gone after ten minutes, gone when cleared", async () => {
      const m = await import("@/lib/signInResume");
      m.savePendingSignIn({ email: "someone@example.com", mode: "signup", href: "/?store=R041#notify", set: { phones: [], stores: ["R041"] } });
      expect(m.readPendingSignIn()).toMatchObject({ email: "someone@example.com", mode: "signup", href: "/?store=R041#notify" });
      vi.setSystemTime(NOW + 9 * 60_000);
      expect(m.readPendingSignIn()).not.toBeNull();
      vi.setSystemTime(NOW + 10 * 60_000);
      expect(m.readPendingSignIn()).toBeNull();
      expect(store.size).toBe(0); // the stale record is removed, not left lying
      m.savePendingSignIn({ email: "someone@example.com", mode: "signin" });
      m.clearPendingSignIn();
      expect(m.readPendingSignIn()).toBeNull();
    });

    it("storage that refuses: nothing is kept, and nothing breaks", async () => {
      vi.stubGlobal("localStorage", { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); }, removeItem: () => { throw new Error("denied"); } });
      const m = await import("@/lib/signInResume");
      expect(() => m.savePendingSignIn({ email: "someone@example.com", mode: "signin" })).not.toThrow();
      expect(m.readPendingSignIn()).toBeNull();
      expect(() => m.clearPendingSignIn()).not.toThrow();
    });

    it("the lightbox's link is remembered as a path of this site, however it was written", async () => {
      vi.resetModules();
      const lb = await import("@/lib/alertLightbox");
      lb.openAlertLightbox("https://pickupchecker.com/?model=duo&store=R041#notify"); // the home page opening itself passes the whole address
      expect(lb.lastAlertHref()).toBe("/?model=duo&store=R041#notify");
      lb.openAlertLightbox("/ja-jp?signin=1&next=%2Faccount");
      expect(lb.lastAlertHref()).toBe("/ja-jp?signin=1&next=%2Faccount");
      lb.openAlertLightbox("https://elsewhere.example/x");
      expect(lb.lastAlertHref()).toBeNull();
    });
  });

  it("the three places it is wired: the code field, the lightbox, the ticks", () => {
    const signIn = readFileSync("src/components/alerts/EmailSignIn.tsx", "utf8");
    // Kept once the code is out, for a sign-in and for a sign-up; forgotten on signing in and on "change email".
    expect(signIn.split("savePendingSignIn({").length - 1).toBe(2);
    expect(signIn.indexOf("clearPendingSignIn();\n      await onSignedIn();")).toBeGreaterThan(-1);
    expect(signIn).toContain("onClick={() => { clearPendingSignIn(); setMode(null);");
    // The code field comes back only while Clerk still holds that very attempt; otherwise just the address.
    expect(signIn).toContain('signIn.status === "needs_first_factor" && (signIn.identifier ?? "").toLowerCase() === p.email');
    expect(signIn).toContain('signUp.unverifiedFields.includes("email_address")');
    expect(signIn).toContain("if (alive) { setMode(p.mode);");

    const lightbox = readFileSync("src/components/alerts/AlertLightbox.tsx", "utf8");
    expect(lightbox).toContain("if (isSignedIn) { clearPendingSignIn(); return; }");
    expect(lightbox).toContain("if (p?.href && !ref.current?.open) openAlertLightbox(p.href);");
    // Closed by hand: it does not open by itself on the next page.
    const onClose = lightbox.slice(lightbox.indexOf("const onClose = () => {"), lightbox.indexOf("const key = req"));
    expect(onClose).toContain("clearPendingSignIn();");

    const editor = readFileSync("src/components/alerts/AlertEditor.tsx", "utf8");
    expect(editor).toContain("if (!p?.set || !p.href || p.href !== lastAlertHref()) return null;"); // only for the link it was opened with
    expect(editor).toContain("useState<AlertSet>(() => resumed ?? startSet(catalog, start))");
    expect(editor).toContain("useState(() => (resumed ? 2 :");
    expect(editor).toContain("carry={() => ({ set: draft })}");
  });
});

describe("a page left behind by a deployment", () => {
  it("knows the build's own files from everything else", () => {
    expect(isBuildFile("https://pickupchecker.com/_next/static/immutable/chunks/0ew26w71i1p1p.js")).toBe(true);
    expect(isBuildFile("https://pickupchecker.com/_next/static/immutable/chunks/3mu8l_pvzpuyn.css")).toBe(true);
    expect(isBuildFile("https://clerk.pickupchecker.com/npm/@clerk/clerk-js@6/dist/clerk.browser.js")).toBe(false); // the sign-in vendor's script: a reload of ours changes nothing
    expect(isBuildFile("https://pickupchecker.com/icons/icon-192.png")).toBe(false);
    expect(isBuildFile("")).toBe(false);
  });

  it("knows a lazy chunk that did not arrive", () => {
    expect(isChunkLoadError(Object.assign(new Error("Loading chunk 26 failed. (timeout: https://pickupchecker.com/_next/static/chunks/26.js)"), { name: "ChunkLoadError" }))).toBe(true);
    expect(isChunkLoadError(new Error("Loading CSS chunk 311 failed."))).toBe(true);
    expect(isChunkLoadError(new TypeError("Load failed"))).toBe(false); // a request that never completed: offline, not a deployment
    expect(isChunkLoadError(null)).toBe(false);
    expect(isChunkLoadError("Na")).toBe(false);
  });

  it("asks which deployment is live before it reloads, and reloads only as the existing watch does", () => {
    const src = readFileSync("src/components/site/VersionWatch.tsx", "utf8");
    const missing = src.slice(src.indexOf("const missing = () => {"), src.indexOf("const onAssetError"));
    expect(missing).toContain("if (live) { reloadWhenFree(); return; }");
    expect(missing).toContain("void check();");
    expect(missing).not.toContain("location.reload"); // never straight to a reload: a dropped connection is not a new version
    expect(missing).toContain("Date.now() - askedAt < 5_000");
    expect(src).toContain('window.addEventListener("error", onAssetError, true);'); // a failed <script> does not bubble
    expect(src).toContain('window.addEventListener("unhandledrejection", onRejection);');
    expect(src).toContain('window.removeEventListener("error", onAssetError, true);');
    // The one reload per deployment, and never over a dialog or a field being typed in, are the watch's own rules.
    expect(src).toContain("if (sessionStorage.getItem(DONE_KEY) === live) return;");
    expect(src).toContain('document.querySelector("dialog[open]")');
  });
});
