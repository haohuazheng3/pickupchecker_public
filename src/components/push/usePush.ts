"use client";
/**
 * One state machine for "can this device get notifications, and are they on?", shared by the
 * account card, the checkout page and the install guide.
 *
 * Self-healing on every evaluate (page load, tab becomes visible, app comes to the foreground):
 *  - permission granted but no subscription → subscribe again silently (storage cleared, app re-added)
 *  - subscription made with a rotated VAPID key or about to expire → replaced
 *  - server does not know this endpoint, or disabled it after a 410 → re-POSTed
 *  - last POST more than a day ago → re-POSTed so last_seen_at stays fresh
 * None of it runs on a device where "Turn off" was tapped (client.ts turnedOffHere): until 2026-11-25 the first
 * repair read "permission granted, no subscription" as a lost subscription and turned the phone back on at the next
 * visit. Off stays off until "Turn on" is tapped.
 */
import { useApiError } from "@/components/i18n/useApiError";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  clearTurnedOff, currentSubscription, detectPlatform, fetchVapidKey, finishTurnOff, forgetBlockedDevice, inAppBrowser, installPrompt, isStandalone,
  knownOn, permissionState, pushSupported, reconcileSubscription, repairSubscription, requestPermission, resolveConflict, subscribePush,
  syncSubscription, turnedOffHere, turnOffPush, turnOffSettled, PUSH_CHANGED, SW_UNAVAILABLE,
} from "@/lib/push/client";
import type { Platform } from "@/lib/push/platform";
import { track } from "@/lib/track";
import { useLang, useT } from "@/components/i18n/LangProvider";
import { LANG_TAG, fill, justNow, list, plural } from "@/lib/i18n/format";
import type { Lang } from "@/lib/i18n/locales";

export type PushStatus =
  | "checking"
  | "in-app-browser" // Instagram/Facebook web view: nothing works until opened in the real browser
  | "needs-install" // iPhone/iPad in Safari: must be on the Home Screen first
  | "unsupported" // old browser
  | "needs-signin" // subscribed in the browser but no account to link it to
  | "denied" // permission blocked at the OS/browser level
  | "ready" // one tap away
  | "on"; // subscribed and stored for this account

export interface PushState {
  status: PushStatus;
  platform: Platform;
  standalone: boolean;
  signedIn: boolean | null;
  /** "Turn off" was tapped on this device (and not "Turn on" since): the card's pill then speaks for this device, not for the account. */
  offHere: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  canInstall: boolean;
  turnOn(): Promise<void>;
  turnOff(): Promise<void>;
  sendTest(): Promise<void>;
  install(): Promise<void>;
}

interface TestResponse {
  sent?: number;
  failed?: number;
  disabled?: number;
  sentAt?: string;
  devices?: { device: string; ok: boolean; disabled?: boolean; error?: string | null }[];
  error?: string;
}

type T = ReturnType<typeof useT>["account"]["push"];

/** Seconds the server waits before an iPhone test: enough to swipe home or lock the phone. */
export const IOS_TEST_DELAY_SEC = 5;

function describeTest(j: TestResponse, d: T["test"], lang: Lang): string {
  const ok = (j.devices ?? []).filter((x) => x.ok).map((x) => x.device);
  const bad = (j.devices ?? []).filter((x) => !x.ok);
  // English: the reader's own clock format, as always; another language: its own.
  const when = j.sentAt ? new Date(j.sentAt).toLocaleTimeString(lang === "en" ? [] : LANG_TAG[lang], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : justNow(lang);
  if (!j.sent) {
    if (bad.some((x) => x.disabled)) return d.gone;
    return fill(d.none, { error: bad[0]?.error ? fill(d.noneError, { error: bad[0].error }) : "" });
  }
  const where = ok.length === 1 ? fill(d.one, { device: ok[0] }) : fill(d.many, { n: ok.length, list: lang === "en" ? ok.join(", ") : list(lang, ok, ok.length) });
  const failed = bad.length ? ` ${fill(plural(lang, bad.length, d.failed), { n: bad.length })}` : "";
  return fill(d.sent, { when, where, failed });
}

/** An error to show: ours are already in the reader's language; the push client's own one is translated here. */
function message(e: unknown, d: T): string {
  const m = e instanceof Error ? e.message : String(e);
  return m === SW_UNAVAILABLE ? d.errors.noServiceWorker : m;
}

export function usePush(vapidPublicKey: string): PushState {
  const tErr = useApiError();
  const { isLoaded, isSignedIn } = useAuth();
  const d = useT().account.push;
  const lang = useLang();
  const [status, setStatus] = useState<PushStatus>("checking");
  const [platform, setPlatform] = useState<Platform>("unknown");
  const [standalone, setStandalone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  const [offHere, setOffHere] = useState(false);
  const signedIn = isLoaded ? Boolean(isSignedIn) : null;
  /** Bumped by every evaluate() and every tap: a check that was still waiting on the network when "Turn off" (or "Turn on") was tapped must not write its older answer over the tap. */
  const run = useRef(0);

  const evaluate = useCallback(async () => {
    const mine = ++run.current;
    const stale = () => mine !== run.current;
    // First await up front: every state update below runs in a continuation, never synchronously
    // inside the effect that calls evaluate().
    await Promise.resolve();
    if (stale()) return;
    // What this device knew at its last check, before anything slow is asked: the card opens on "On" and the check
    // below corrects it. It used to say "Checking…" until the session, the service worker and two requests had all
    // answered, and stayed there when one of them hung (the owner, 2026-12-04: "有时打开 web app notification
    // 模块显示 checking，而不是 on，我需要重新打开 web app 才会马上显示 on"). Only over "Checking…": never over
    // an answer an earlier check gave. A signed-out session is known not to be on.
    if (knownOn() && !(isLoaded && !isSignedIn)) setStatus((s) => (s === "checking" ? "on" : s));
    let sub = await currentSubscription();
    if (stale()) return;
    const off = turnedOffHere();
    setOffHere(off);
    const p = detectPlatform();
    const sa = isStandalone();
    setPlatform(p);
    setStandalone(sa);
    setCanInstall(Boolean(installPrompt()));
    if (inAppBrowser() && !sa) return setStatus("in-app-browser");
    if (p === "ios" && !sa) return setStatus("needs-install");
    if (!pushSupported()) return setStatus("unsupported");
    // Blocked in the browser's or the system's settings: nothing can be shown here, so the server must not go on
    // counting this device (it would keep the member's email paused). The card says how to allow them again.
    if (permissionState() === "denied") { void forgetBlockedDevice(); return setStatus("denied"); }
    // Turned off on this device: off, whatever the permission says, and nothing below may subscribe it again.
    // finishTurnOff() retries a server removal that did not get through and drops a subscription that slipped in.
    if (off) { void finishTurnOff(); return setStatus("ready"); }
    if (!isLoaded) return; // wait for Clerk, then re-run
    if (isSignedIn && permissionState() === "granted") {
      // No subscription although permission is granted (storage cleared, app re-added), or one made
      // with an old key / about to expire: repair without asking for a tap.
      const repaired = await repairSubscription(vapidPublicKey);
      if (stale()) return;
      if (repaired) sub = repaired;
    }
    if (!sub) return setStatus("ready");
    if (!isSignedIn) return setStatus("needs-signin");
    let outcome = await reconcileSubscription(sub, { probe: true });
    if (outcome === "conflict") {
      const fixed = await resolveConflict(vapidPublicKey).catch(() => null);
      outcome = fixed?.result.ok ? "synced" : "error";
    }
    if (stale()) return;
    if (outcome === "needs-signin") return setStatus("needs-signin");
    if (outcome === "error") { setError(d.errors.notSaved); return setStatus("ready"); }
    setStatus("on");
  }, [isLoaded, isSignedIn, vapidPublicKey, d]);

  useEffect(() => {
    // Deferred so hydration finishes first; evaluate() only touches state asynchronously anyway.
    const t = window.setTimeout(() => { void evaluate(); }, 0);
    return () => window.clearTimeout(t);
  }, [evaluate]);
  useEffect(() => {
    const onPrompt = () => setCanInstall(true);
    const onInstalled = () => { setCanInstall(false); void evaluate(); };
    window.addEventListener("pc:installprompt", onPrompt);
    window.addEventListener("pc:installed", onInstalled);
    const vis = () => { if (document.visibilityState === "visible") void evaluate(); };
    document.addEventListener("visibilitychange", vis);
    // The device list removed a device (maybe this one): the card says what is true now.
    const changed = () => { void evaluate(); };
    window.addEventListener(PUSH_CHANGED, changed);
    return () => { window.removeEventListener("pc:installprompt", onPrompt); window.removeEventListener("pc:installed", onInstalled); document.removeEventListener("visibilitychange", vis); window.removeEventListener(PUSH_CHANGED, changed); };
  }, [evaluate]);

  const turnOn = useCallback(async () => {
    run.current++;
    clearTurnedOff(); setOffHere(false); // the tap that takes back an earlier "Turn off"
    setBusy(true); setError(null); setNotice(null);
    // The permission prompt must be requested synchronously inside the tap (iOS drops it after the
    // first await), so it goes first; the service worker and the key are awaited afterwards.
    const permission = pushSupported() ? requestPermission() : Promise.resolve<NotificationPermission>("denied");
    try {
      const key = vapidPublicKey || (await fetchVapidKey());
      if (!key) throw new Error(d.errors.notConfigured);
      const perm = await permission;
      if (perm === "denied") { setStatus("denied"); return; }
      if (perm !== "granted") throw new Error(d.errors.allow);
      // A "Turn off" tapped a moment ago may still be removing the old subscription: let it finish (a few seconds
      // at most) so it cannot take away the one made here.
      await Promise.race([turnOffSettled(), new Promise<void>((r) => window.setTimeout(r, 4_000))]);
      let sub = await subscribePush(key);
      let r = await syncSubscription(sub);
      if (r.status === 409) {
        // Linked to another account on this phone: mint a fresh endpoint for this one.
        const fixed = await resolveConflict(key);
        if (fixed) { sub = fixed.sub; r = fixed.result; }
      }
      if (r.status === 401) { setStatus("needs-signin"); return; }
      if (!r.ok) throw new Error(d.errors.notSavedPlain);
      track("push_enabled", { platform: detectPlatform(), standalone: isStandalone() });
      setStatus("on");
      setNotice(d.onNotice);
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === "NotAllowedError" || permissionState() === "denied") setStatus("denied");
      else setError(message(e, d));
    } finally { setBusy(false); }
  }, [vapidPublicKey, d]);

  const turnOff = useCallback(async () => {
    // Off at the tap, not two network round trips later; an evaluate() still in flight cannot put "On" back.
    run.current++;
    setOffHere(true); setStatus("ready"); setError(null); setNotice(null);
    track("push_disabled");
    // Remembered on the device, then the server row (no alert goes to this device from that request on), then the
    // browser's subscription. Whatever does not get through is retried on the next page load (finishTurnOff).
    await turnOffPush();
  }, []);

  const sendTest = useCallback(async () => {
    // iPhone draws no banner while this app is in front: the server waits IOS_TEST_DELAY_SEC so there is time to
    // go to the Home Screen or lock the phone, and the result says where to look if no banner showed.
    const ios = detectPlatform() === "ios";
    const delaySec = ios ? IOS_TEST_DELAY_SEC : 0;
    setBusy(true); setError(null); setNotice(delaySec ? fill(d.test.soon, { s: delaySec }) : null);
    try {
      const res = await fetch("/api/push/test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ delaySec }) });
      const j = (await res.json().catch(() => ({}))) as TestResponse;
      if (!res.ok) throw new Error((j.error ? tErr(j.error) : undefined) ?? d.errors.noTest);
      setNotice(describeTest(j, d.test, lang) + (ios && j.sent ? ` ${d.test.iosHint}` : ""));
      if (!j.sent) void evaluate();
    } catch (e) {
      // A request cut off while the app sat in the background still reached the server, which sent the test.
      if (delaySec && e instanceof TypeError) setNotice(d.test.away);
      else setError(message(e, d));
    }
    finally { setBusy(false); }
  }, [evaluate, d, lang, tErr]);

  const install = useCallback(async () => {
    const p = installPrompt();
    if (!p) return;
    setBusy(true);
    try { await p.prompt(); const c = await p.userChoice; if (c.outcome === "accepted") track("pwa_installed"); window.__pcInstallPrompt = null; setCanInstall(false); }
    catch { /* dismissed */ }
    finally { setBusy(false); }
  }, []);

  return { status, platform, standalone, signedIn, offHere, busy, error, notice, canInstall, turnOn, turnOff, sendTest, install };
}
