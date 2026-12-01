/**
 * A sign-in that was waiting for its emailed code when the page went away.
 *
 * Why (2026-11-25, FlowGlance): the code step lived only in the page's memory. On a phone, going to the mail app for
 * the code lets the browser drop the page, above all an app's built-in browser; back on the site the page loads anew,
 * the lightbox is closed, the ticks are gone, and asking again sends a second code that voids the first. Of 28
 * visitors who asked for a code in two days, 9 never signed in, and 8 of those 9 came from ChatGPT on a phone.
 *
 * So what was on screen is kept on the device for as long as the code is good: the address, whether it is a sign-in
 * or a sign-up, the link the lightbox was opened with and what was ticked in it. The next page load opens the
 * lightbox again on the code field (AlertLightbox, AlertEditor, EmailSignIn). Clerk keeps the attempt itself on its
 * side, tied to the browser, so the code already in the inbox still works. Closing the lightbox, signing in or
 * choosing another address forgets it.
 */
import type { AlertSet } from "./alertSet";

const KEY = "pc:signin:pending";
/** Clerk's emailed code is good for 10 minutes; after that there is nothing to pick up. */
export const SIGNIN_RESUME_MS = 10 * 60 * 1000;

export interface PendingSignIn {
  at: number;
  email: string;
  mode: "signin" | "signup";
  /** The link the lightbox was opened with: its country, language and pre-fill. */
  href?: string;
  /** What was ticked in the alert setup. */
  set?: AlertSet;
}

function parse(raw: string | null, now: number): PendingSignIn | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<PendingSignIn> | null;
    if (!j || typeof j.at !== "number" || typeof j.email !== "string" || !j.email.includes("@")) return null;
    if (j.mode !== "signin" && j.mode !== "signup") return null;
    if (now - j.at >= SIGNIN_RESUME_MS || j.at > now + 60_000) return null;
    const set = j.set && Array.isArray(j.set.phones) && Array.isArray(j.set.stores)
      ? {
          phones: j.set.phones.filter((p) => p && typeof p.model === "string" && typeof p.storage === "string" && typeof p.color === "string").map((p) => ({ model: p.model, storage: p.storage, color: p.color })),
          stores: j.set.stores.filter((s): s is string => typeof s === "string"),
        }
      : undefined;
    // Only a link of this site: the value comes from storage, and it is handed to the lightbox as an address.
    const href = typeof j.href === "string" && j.href.startsWith("/") && !j.href.startsWith("//") ? j.href : undefined;
    return { at: j.at, email: j.email, mode: j.mode, href, set };
  } catch {
    return null;
  }
}

/** The sign-in still waiting for its code, or null (none, too old, unreadable). */
export function readPendingSignIn(now = Date.now()): PendingSignIn | null {
  if (typeof window === "undefined") return null;
  try {
    const p = parse(localStorage.getItem(KEY), now);
    if (!p) localStorage.removeItem(KEY);
    return p;
  } catch {
    return null; // storage blocked: nothing is kept, the sign-in works as it always did
  }
}

export function savePendingSignIn(p: Omit<PendingSignIn, "at">, now = Date.now()): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...p, at: now })); } catch { /* storage blocked */ }
}

export function clearPendingSignIn(): void {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

export const parsePendingSignIn = parse;
