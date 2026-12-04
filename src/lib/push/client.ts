"use client";
/**
 * Browser side of Web Push. Everything that touches navigator/window lives here so the UI
 * components stay small and the pure helpers (platform.ts, payload.ts, policy.ts) stay testable.
 *
 * Lifecycle the helpers cover:
 *  - subscribePush: reuses a healthy subscription, replaces one made with a rotated VAPID key or
 *    about to expire (unsubscribe → subscribe), so a dead subscription never lingers.
 *  - repairSubscription: permission is granted but the browser lost the subscription (storage
 *    cleared, app re-added): subscribe again without a gesture.
 *  - reconcileSubscription: tells the server about this endpoint when it is unknown, disabled
 *    (410 earlier) or last reported more than a day ago.
 *  - turnOffPush / finishTurnOff: "Turn off" is remembered on the device, and none of the repairs
 *    above runs again until "Turn on" is tapped.
 */
import { urlBase64ToBytes } from "./payload";
import { platformFromUA, isInAppBrowser, type Platform } from "./platform";
import { bytesToUrlBase64, RESYNC_AFTER_MS, resyncDecision, subscriptionNeedsRenewal, type ServerDevice } from "./policy";

export const SW_URL = "/sw.js";
const SYNC_KEY = "pc:push:sync"; // JSON { endpoint, at }
const OFF_KEY = "pc:push:off"; // JSON { at, pending }: "Turn off" was tapped on this device
/** The service worker cannot read localStorage: this cache existing is the same mark for sw.js (keep the name in step). */
export const OFF_CACHE = "pc-push-off";
/** Fired on window when this device's notifications were changed outside the card (the device list's "Remove"): usePush re-reads its state. */
export const PUSH_CHANGED = "pc:push:changed";

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: fullscreen)").matches || nav.standalone === true;
}

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "unknown";
  return platformFromUA(navigator.userAgent, { maxTouchPoints: navigator.maxTouchPoints });
}

export function inAppBrowser(): boolean {
  return typeof navigator !== "undefined" && isInAppBrowser(navigator.userAgent);
}

/** The APIs exist (Safari exposes them only inside an installed Home Screen app). */
export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

export function permissionState(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

/**
 * Asks for permission. Call it synchronously inside the tap handler: iOS only shows the prompt
 * from a user gesture, and an `await` before the call ends the gesture. Old Safari builds take a
 * callback instead of returning a promise; both shapes resolve here.
 */
export function requestPermission(): Promise<NotificationPermission> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("Notification" in window)) return resolve("denied");
    try {
      const r = Notification.requestPermission((p) => resolve(p));
      if (r && typeof (r as Promise<NotificationPermission>).then === "function") (r as Promise<NotificationPermission>).then(resolve, () => resolve(Notification.permission));
    } catch {
      resolve(Notification.permission);
    }
  });
}

export async function registerSw(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;
  try {
    // A registration with a running worker is used as it is. register() is a job in the scope's queue, and PwaBoot
    // puts an update() in that queue on every open, which downloads sw.js: on a slow connection whatever awaited
    // register() waited for that download, and the card sat on "Checking…" until the app was opened again
    // (the owner, 2026-12-04). getRegistration() is a lookup, not a job.
    const sw = navigator.serviceWorker;
    const existing = typeof sw.getRegistration === "function" ? await sw.getRegistration("/").catch(() => undefined) : undefined;
    if (existing?.active) return existing;
    await sw.register(SW_URL, { scope: "/", updateViaCache: "none" });
    return await sw.ready;
  } catch {
    return null;
  }
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await registerSw();
  if (!reg) return null;
  try {
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

let vapidKeyCache: string | null = null;

/** The server's VAPID public key, for pages that were not handed it as a prop (cached per page load, 1 h on the wire). */
export async function fetchVapidKey(): Promise<string | null> {
  if (vapidKeyCache) return vapidKeyCache;
  try {
    const res = await fetch("/api/push/vapid");
    if (!res.ok) return null;
    const j = (await res.json()) as { publicKey?: string };
    vapidKeyCache = j.publicKey ?? null;
    return vapidKeyCache;
  } catch {
    return null;
  }
}

function needsRenewal(sub: PushSubscription, vapidPublicKey: string): boolean {
  const opts = sub.options as PushSubscriptionOptions | undefined;
  return subscriptionNeedsRenewal({ expirationTime: sub.expirationTime, applicationServerKey: opts?.applicationServerKey ?? null }, vapidPublicKey) !== null;
}

/**
 * Returns a subscription made with the current VAPID key that is not about to expire. Prompts for
 * permission only when it is still "default" (must then run inside a user gesture).
 */
/** Endpoint of the subscription subscribePush just replaced; consumed by the next syncSubscription. */
let replacedEndpoint: string | null = null;

/** The message subscribePush throws without a service worker (usePush shows it in the reader's language). */
export const SW_UNAVAILABLE = "Service worker unavailable";
/** What subscribePush throws on a device that was turned off: only turnOn (which clears the record first) may subscribe it. */
export const TURNED_OFF = "Notifications are turned off on this device";

export async function subscribePush(vapidPublicKey: string, opts: { fresh?: boolean } = {}): Promise<PushSubscription> {
  if (turnedOffHere()) throw new Error(TURNED_OFF);
  const reg = await registerSw();
  if (!reg) throw new Error(SW_UNAVAILABLE);
  const existing = await reg.pushManager.getSubscription();
  if (existing) {
    if (!opts.fresh && !needsRenewal(existing, vapidPublicKey)) return existing;
    replacedEndpoint = existing.endpoint; // syncSubscription hands it to the server so the row is rewritten, not duplicated
    try {
      await existing.unsubscribe();
    } catch {
      /* the push service may already have dropped it */
    }
  }
  // Uint8Array is a BufferSource; the copy keeps TypeScript's ArrayBufferLike variance happy.
  const key = urlBase64ToBytes(vapidPublicKey);
  const applicationServerKey = new Uint8Array(key).buffer as ArrayBuffer;
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
}

/**
 * Permission is granted but there may be no subscription (the browser cleared it, the app was
 * re-added to the Home Screen): subscribe silently, no gesture required. Null when nothing to do.
 */
export async function repairSubscription(vapidPublicKey?: string | null): Promise<PushSubscription | null> {
  // Turned off here: the missing subscription is the user's choice, not something to repair.
  if (!pushSupported() || permissionState() !== "granted" || turnedOffHere()) return null;
  const key = vapidPublicKey || (await fetchVapidKey());
  if (!key) return null;
  try {
    return await subscribePush(key);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ "Turn off" is remembered */

/**
 * "Turn off" on this device (2026-11-25). An unsubscribe leaves the notification permission granted and no script can
 * take it back, so a device the user turned off looks exactly like one that lost its subscription: the repairs above
 * subscribed it again on the next page load or return to the app, the server stored the new endpoint, and the card
 * read "On" again. This record tells the two apart. Only a tap on "Turn on" clears it.
 * `pending`: endpoints the server has not confirmed removing yet (offline at the tap); later page loads retry them.
 */
interface OffRecord { at: number; pending: string[] }
/** Set only when localStorage refused the write: the choice then holds at least for this page's lifetime. */
let offMemory: OffRecord | null = null;

function readOff(): OffRecord | null {
  try {
    const raw = localStorage.getItem(OFF_KEY);
    if (raw == null) return offMemory;
    try {
      const j = JSON.parse(raw) as { at?: unknown; pending?: unknown };
      return { at: typeof j.at === "number" ? j.at : 0, pending: Array.isArray(j.pending) ? j.pending.filter((x): x is string => typeof x === "string") : [] };
    } catch {
      return { at: 0, pending: [] }; // unreadable, but it is there: off
    }
  } catch {
    return offMemory;
  }
}
function writeOff(rec: OffRecord) {
  try { localStorage.setItem(OFF_KEY, JSON.stringify(rec)); offMemory = null; } catch { offMemory = rec; }
}
function mirrorOff(off: boolean) {
  try {
    if (typeof caches === "undefined") return;
    void (off ? caches.open(OFF_CACHE) : caches.delete(OFF_CACHE)).catch(() => undefined);
  } catch { /* not a secure context */ }
}

/** "Turn off" was tapped on this device and "Turn on" has not been tapped since. */
export function turnedOffHere(): boolean {
  return typeof window !== "undefined" && readOff() !== null;
}

/** "Turn on" was tapped: the one thing that lets this device subscribe again. */
export function clearTurnedOff() {
  offMemory = null;
  try { localStorage.removeItem(OFF_KEY); } catch { /* ignore */ }
  mirrorOff(false);
}

/** Every "Turn off" still talking to the server or the push service (turnOn waits for it before it subscribes). */
let turningOff: Promise<void> = Promise.resolve();

/**
 * Carries "Turn off" through, and finishes one that a closed app or a dropped connection cut short. The server row
 * goes first: from that request on no alert is sent to this device, whatever the push service does next. Then the
 * browser's own subscription, including one a repair made while the tap was in flight. An endpoint the server did not
 * confirm stays in the record for the next page load. Stops as soon as "Turn on" is tapped. Safe to run twice at once:
 * removing a row and unsubscribing are both idempotent.
 */
export function finishTurnOff(): Promise<void> {
  const run = (async () => {
    const sub = await currentSubscription();
    const rec = readOff();
    if (!rec) return;
    const pending = new Set(rec.pending);
    if (sub) pending.add(sub.endpoint);
    // Before the request: an app closed right after the tap still knows what to remove next time.
    if (pending.size !== rec.pending.length) writeOff({ at: rec.at, pending: [...pending] });
    for (const endpoint of [...pending]) {
      if (!turnedOffHere()) return;
      if (await forgetSubscription(endpoint)) pending.delete(endpoint);
    }
    if (!turnedOffHere()) return;
    writeOff({ at: rec.at, pending: [...pending] });
    if (sub) {
      try {
        await sub.unsubscribe();
      } catch {
        /* the server row is removed anyway */
      }
    }
  })().catch(() => undefined);
  turningOff = Promise.all([turningOff, run]).then(() => undefined);
  return run;
}

export function turnOffSettled(): Promise<void> {
  return turningOff;
}

/** "Turn off": remembered first, so nothing subscribes this device again behind the user's back, then carried out. */
export function turnOffPush(): Promise<void> {
  // The endpoint last stored on the server is removed there even if the service worker cannot be reached right now.
  const known = syncRecord()?.endpoint;
  const pending = new Set(readOff()?.pending ?? []);
  if (known) pending.add(known);
  writeOff({ at: Date.now(), pending: [...pending] });
  clearSyncRecord();
  mirrorOff(true);
  return finishTurnOff();
}

export interface DeviceInfo {
  platform: Platform;
  standalone: boolean;
  userAgent: string;
}

export function deviceInfo(): DeviceInfo {
  return { platform: detectPlatform(), standalone: isStandalone(), userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent.slice(0, 300) };
}

function syncRecord(): { endpoint: string; at: number } | null {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw) as { endpoint?: string; at?: number };
    return j.endpoint && typeof j.at === "number" ? { endpoint: j.endpoint, at: j.at } : null;
  } catch {
    return null;
  }
}
function writeSyncRecord(endpoint: string) {
  try { localStorage.setItem(SYNC_KEY, JSON.stringify({ endpoint, at: Date.now() })); localStorage.removeItem("pc:push:blocked"); } catch { /* private mode */ }
}
export function clearSyncRecord() {
  try { localStorage.removeItem(SYNC_KEY); } catch { /* ignore */ }
}

/**
 * What this device knew when it was last checked, read without waiting for anything: notifications are allowed, they
 * were not turned off here, and the server stored this device's subscription (the sync record). The card shows "On"
 * from it at once and lets the full check correct it, instead of "Checking…" for as long as the session, the
 * service worker and two requests take (usePush evaluate).
 */
export function knownOn(): boolean {
  if (typeof window === "undefined" || !pushSupported()) return false;
  const standalone = isStandalone();
  if ((inAppBrowser() || detectPlatform() === "ios") && !standalone) return false;
  return permissionState() === "granted" && !turnedOffHere() && syncRecord() !== null;
}

/** No request of the card's check may hang: a phone just back from sleep can leave one unanswered for a minute. */
export const NET_LIMIT_MS = 10_000;
function limited(ms: number = NET_LIMIT_MS): { signal: AbortSignal | undefined; done(): void } {
  if (typeof AbortController !== "function") return { signal: undefined, done: () => undefined };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return { signal: ctrl.signal, done: () => clearTimeout(timer) };
}

export interface SyncResult {
  ok: boolean;
  status: number;
  id?: string;
  /** "owned": the endpoint belongs to another account (409). "off": turned off on this device, nothing was sent. */
  code?: string;
}

/** Stores the subscription for the signed-in user. 401 = sign in first, 409 = another account's device. */
export async function syncSubscription(sub: PushSubscription, extra: { oldEndpoint?: string } = {}): Promise<SyncResult> {
  // A check that was already running when "Turn off" was tapped must not hand the endpoint back to the server.
  if (turnedOffHere()) return { ok: false, status: 0, code: "off" };
  const json = sub.toJSON();
  const opts = sub.options as PushSubscriptionOptions | undefined;
  const body = {
    endpoint: json.endpoint, keys: json.keys, ...deviceInfo(),
    expirationTime: typeof sub.expirationTime === "number" ? Math.round(sub.expirationTime) : null,
    appServerKey: bytesToUrlBase64(opts?.applicationServerKey ?? null) ?? undefined,
    oldEndpoint: extra.oldEndpoint ?? (replacedEndpoint && replacedEndpoint !== sub.endpoint ? replacedEndpoint : undefined),
  };
  replacedEndpoint = null; // consumed: a later sync must not rewrite an unrelated row
  let res: Response;
  const limit = limited();
  try {
    res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: limit.signal });
  } catch {
    return { ok: false, status: 0 };
  } finally {
    limit.done();
  }
  const j = (await res.json().catch(() => ({}))) as { id?: string; code?: string };
  if (res.ok && json.endpoint) writeSyncRecord(json.endpoint);
  return { ok: res.ok, status: res.status, id: j.id, code: j.code };
}

/** The signed-in user's devices as the server knows them (401 → devices null). */
export async function fetchDevices(): Promise<{ status: number; devices: ServerDevice[] | null }> {
  const limit = limited();
  try {
    const res = await fetch("/api/push/subscribe", { cache: "no-store", signal: limit.signal });
    if (!res.ok) return { status: res.status, devices: null };
    const j = (await res.json()) as { devices?: ServerDevice[] };
    return { status: res.status, devices: j.devices ?? [] };
  } catch {
    return { status: 0, devices: null };
  } finally {
    limit.done();
  }
}

export type ReconcileOutcome = "fresh" | "synced" | "needs-signin" | "conflict" | "error";

/**
 * Makes sure the server has this device. With `probe`, asks the server first and re-POSTs when the
 * endpoint is unknown or disabled (a 410 earlier, "Remove" on another device); without it, only the
 * 24 h gate decides, which is enough for a background touch on every page load.
 */
export async function reconcileSubscription(sub: PushSubscription, opts: { probe?: boolean; force?: boolean } = {}): Promise<ReconcileOutcome> {
  const rec = syncRecord();
  const lastAt = rec && rec.endpoint === sub.endpoint ? rec.at : null;
  let due: boolean = Boolean(opts.force) || lastAt == null || Date.now() - lastAt > RESYNC_AFTER_MS;
  /** The server answered that it has no row for this endpoint, or disabled it. */
  let gone = false;
  if (opts.probe) {
    const { status, devices } = await fetchDevices();
    if (status === 401) return "needs-signin";
    if (devices) {
      const state = resyncDecision(sub.endpoint, devices, lastAt);
      gone = state === "missing" || state === "disabled";
      due = due || state !== "fresh";
    }
  }
  if (!due) return "fresh";
  const r = await syncSubscription(sub);
  if (r.status === 401) return "needs-signin";
  if (r.status === 409) return "conflict";
  if (r.ok) return "synced";
  // Only the daily touch did not get through (no connection, the server is down): the server stored this endpoint
  // before and has not said otherwise, so the device is still on. Until 2026-12-04 this was "error", and a phone
  // opened on a bad connection showed "Off" with "couldn't be saved" over notifications that worked.
  return lastAt != null && !gone && (r.status === 0 || r.status >= 500) ? "fresh" : "error";
}

/**
 * The endpoint is linked to another account (shared phone): drop it, mint a fresh one and store
 * that for the current user. Needs granted permission, no gesture.
 */
export async function resolveConflict(vapidPublicKey?: string | null): Promise<{ sub: PushSubscription; result: SyncResult } | null> {
  const key = vapidPublicKey || (await fetchVapidKey());
  if (!key) return null;
  const sub = await subscribePush(key, { fresh: true });
  const result = await syncSubscription(sub);
  return { sub, result };
}

/**
 * Removes this device's row on the server. True when the server gave a final answer (removed, or a 4xx that a retry
 * would not change: with the session gone the push service's 410 disables the row on the next send); false when the
 * request never arrived or the server was down, so the caller tries again later. `keepalive`: it outlives the page.
 */
export async function forgetSubscription(endpoint: string): Promise<boolean> {
  try {
    const res = await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint }), keepalive: true });
    return res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
  } catch {
    return false;
  }
}

const FORGOT_KEY = "pc:push:blocked"; // the endpoint whose server row was removed because notifications are blocked here

/**
 * Notifications are blocked for this site (the browser's site settings, or the system's settings for the Home Screen
 * app). The push service goes on accepting pushes for the old subscription and shows nothing, so the server row would
 * keep the member's email paused while nothing reaches them: remove the row, and alerts go by email as they do for
 * anyone without a device (2026-11-25). Once per endpoint. When notifications are allowed again, the next visit
 * registers the device by itself (repairSubscription), unless "Turn off" was tapped.
 */
export async function forgetBlockedDevice(): Promise<void> {
  if (permissionState() !== "denied") return;
  const known = syncRecord()?.endpoint ?? null;
  const sub = await currentSubscription();
  let done: string | null = null;
  try { done = localStorage.getItem(FORGOT_KEY); } catch { /* private mode */ }
  for (const endpoint of new Set([known, sub?.endpoint ?? null])) {
    if (!endpoint || endpoint === done) continue;
    if (!(await forgetSubscription(endpoint))) continue; // offline or the server is down: the next visit tries again
    try { localStorage.setItem(FORGOT_KEY, endpoint); } catch { /* private mode: asked again next time, which is harmless */ }
    if (endpoint === known) clearSyncRecord();
  }
}

/** Android/desktop Chrome hands us the install prompt; PwaBoot parks it here. */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    __pcInstallPrompt?: InstallPromptEvent | null;
  }
}
export function installPrompt(): InstallPromptEvent | null {
  return typeof window === "undefined" ? null : (window.__pcInstallPrompt ?? null);
}
