/**
 * "Turn off" stays off (2026-11-25). The owner tapped "Turn off", the card said so, and at the next visit the phone
 * was on again: an unsubscribe leaves the notification permission granted, so the self-repair (PwaBoot on every page,
 * usePush on the account page) read "granted, no subscription" as a lost subscription and subscribed again; the server
 * stored the new endpoint. These tests run the real client module against a fake browser: a tap, then a new visit.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { urlBase64ToBytes } from "@/lib/push/payload";

// "BA" + 63 zero bytes → a 65-byte uncompressed P-256 point in base64url.
const KEY = "BA" + "A".repeat(85);
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148";

interface FakeSub { endpoint: string; expirationTime: null; options: { applicationServerKey: ArrayBuffer }; toJSON(): unknown; unsubscribe(): Promise<boolean> }
interface Call { method: string; url: string; body: { endpoint?: string; oldEndpoint?: string } | null }

/** One phone: its storage, its push subscription and the server it talks to. Survives "closing the app" (a module reset). */
function phone() {
  const store = new Map<string, string>();
  const cacheNames = new Set<string>();
  const log: string[] = []; // what happened, in order
  const calls: Call[] = [];
  const state = {
    sub: null as FakeSub | null, made: 0, permission: "granted" as NotificationPermission,
    /** How the server answers DELETE: a status, or "offline" (the request never arrives). */
    del: 200 as number | "offline",
    storageBroken: false,
    /** Endpoints the server has a row for. */
    server: new Set<string>(),
  };
  const makeSub = (): FakeSub => {
    const endpoint = `https://web.push.apple.com/Q${++state.made}-${"x".repeat(12)}`;
    const sub: FakeSub = {
      endpoint, expirationTime: null, options: { applicationServerKey: new Uint8Array(urlBase64ToBytes(KEY)).buffer as ArrayBuffer },
      toJSON: () => ({ endpoint, keys: { p256dh: "p".repeat(87), auth: "a".repeat(22) } }),
      unsubscribe: async () => { log.push(`unsubscribe ${endpoint}`); if (state.sub === sub) state.sub = null; return true; },
    };
    return sub;
  };
  const reg = {
    update: async () => undefined,
    pushManager: {
      getSubscription: async () => state.sub,
      subscribe: async () => { state.sub = makeSub(); log.push(`subscribe ${state.sub.endpoint}`); return state.sub; },
    },
  };
  const install = () => {
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => (state.storageBroken ? (() => { throw new Error("denied"); })() : store.get(k) ?? null),
      setItem: (k: string, v: string) => { if (state.storageBroken) throw new Error("denied"); store.set(k, v); },
      removeItem: (k: string) => { if (state.storageBroken) throw new Error("denied"); store.delete(k); },
    });
    vi.stubGlobal("caches", {
      open: async (n: string) => { cacheNames.add(n); return {}; },
      delete: async (n: string) => cacheNames.delete(n),
      has: async (n: string) => cacheNames.has(n),
    });
    vi.stubGlobal("Notification", { get permission() { return state.permission; } });
    vi.stubGlobal("window", { matchMedia: () => ({ matches: true }), PushManager: class {}, Notification: {}, setTimeout, clearTimeout });
    vi.stubGlobal("navigator", { userAgent: IPHONE, maxTouchPoints: 5, serviceWorker: { register: async () => reg, ready: Promise.resolve(reg) } });
    vi.stubGlobal("fetch", async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? "GET";
      const body = init?.body ? (JSON.parse(init.body) as Call["body"]) : null;
      calls.push({ method, url, body });
      log.push(`${method} ${url}${body?.endpoint ? ` ${body.endpoint}` : ""}`);
      if (method === "DELETE") {
        if (state.del === "offline") throw new TypeError("Load failed");
        if (state.del === 200 && body?.endpoint) state.server.delete(body.endpoint);
        return new Response(JSON.stringify({ ok: state.del === 200 }), { status: state.del });
      }
      if (method === "POST" && body?.endpoint) { state.server.add(body.endpoint); return new Response(JSON.stringify({ id: "row" }), { status: 200 }); }
      if (url === "/api/push/vapid") return new Response(JSON.stringify({ publicKey: KEY }), { status: 200 });
      return new Response(JSON.stringify({ devices: [...state.server].map((e) => ({ endpointHash: e.slice(-12), disabledAt: null })) }), { status: 200 });
    });
  };
  /** A new visit: the page's module state is gone, the phone's storage and subscription are not. */
  const open = async () => { vi.resetModules(); install(); return import("@/lib/push/client"); };
  /** What PwaBoot does on every page and every return to the app (src/components/pwa/PwaBoot.tsx maintain()). */
  const visit = async (c: Awaited<ReturnType<typeof open>>) => {
    if (c.turnedOffHere()) { await c.finishTurnOff(); return; }
    if (c.permissionState() === "denied") { await c.forgetBlockedDevice(); return; }
    if (c.permissionState() !== "granted") return;
    const sub = await c.repairSubscription(KEY);
    if (sub) await c.reconcileSubscription(sub);
  };
  /** Notifications on, as after a tap on "Turn on": subscribed and stored on the server. */
  const turnOn = async (c: Awaited<ReturnType<typeof open>>) => {
    c.clearTurnedOff();
    const sub = await c.subscribePush(KEY);
    const r = await c.syncSubscription(sub);
    expect(r.ok).toBe(true);
    return sub.endpoint;
  };
  const posts = () => calls.filter((x) => x.method === "POST");
  const deletes = () => calls.filter((x) => x.method === "DELETE");
  return { state, store, cacheNames, log, calls, open, visit, turnOn, posts, deletes };
}

beforeEach(() => { vi.unstubAllGlobals(); });

describe("\"Turn off\" on a device", () => {
  it("is not undone by the next visit: nothing subscribes the phone again", async () => {
    const ph = phone();
    let c = await ph.open();
    const endpoint = await ph.turnOn(c);
    expect(ph.state.server.has(endpoint)).toBe(true);

    await c.turnOffPush();
    expect(ph.state.sub).toBeNull();
    expect(ph.state.server.size).toBe(0);
    expect(c.turnedOffHere()).toBe(true);

    // The app is closed and opened again, three times: every page runs the background upkeep.
    const before = { made: ph.state.made, posts: ph.posts().length };
    for (let i = 0; i < 3; i++) {
      c = await ph.open();
      await ph.visit(c);
      expect(c.turnedOffHere()).toBe(true);
      expect(await c.repairSubscription(KEY)).toBeNull();
    }
    expect(ph.state.made).toBe(before.made); // no new subscription
    expect(ph.posts().length).toBe(before.posts); // nothing stored on the server
    expect(ph.state.sub).toBeNull();
    expect(ph.state.server.size).toBe(0);
  });

  it("removes the server row before the browser's subscription, so no alert is sent from the tap on", async () => {
    const ph = phone();
    const c = await ph.open();
    const endpoint = await ph.turnOn(c);
    ph.log.length = 0;
    await c.turnOffPush();
    expect(ph.log).toEqual([`DELETE /api/push/subscribe ${endpoint}`, `unsubscribe ${endpoint}`]);
  });

  it("is what the old code got wrong: without the record, the same visit subscribes again", async () => {
    // The phone as the old "Turn off" left it: unsubscribed, row removed, permission still granted, nothing remembered.
    const ph = phone();
    const c = await ph.open();
    await ph.visit(c);
    expect(ph.state.made).toBe(1);
    expect(ph.state.server.size).toBe(1); // back on, behind the user's back
    // The repair itself is still wanted: this is a phone that lost its subscription and never tapped "Turn off".
  });

  it("refuses every way of subscribing or storing until \"Turn on\" is tapped", async () => {
    const ph = phone();
    const c = await ph.open();
    await ph.turnOn(c);
    const live = ph.state.sub!;
    await c.turnOffPush();
    await expect(c.subscribePush(KEY)).rejects.toThrow(c.TURNED_OFF);
    await expect(c.resolveConflict(KEY)).rejects.toThrow(c.TURNED_OFF);
    const posts = ph.posts().length;
    // A check that was already running when the tap came still holds the old subscription object.
    expect(await c.syncSubscription(live as unknown as PushSubscription)).toMatchObject({ ok: false, code: "off" });
    expect(await c.reconcileSubscription(live as unknown as PushSubscription, { force: true })).toBe("error");
    expect(ph.posts().length).toBe(posts);

    // "Turn on": the one thing that takes it back.
    const again = await ph.turnOn(c);
    expect(c.turnedOffHere()).toBe(false);
    expect(ph.state.server.has(again)).toBe(true);
    expect(ph.cacheNames.has(c.OFF_CACHE)).toBe(false);
  });

  it("offline at the tap: off on the phone at once, and the server row is removed on the next visit", async () => {
    const ph = phone();
    let c = await ph.open();
    const endpoint = await ph.turnOn(c);
    ph.state.del = "offline";
    await c.turnOffPush();
    expect(ph.state.sub).toBeNull(); // the phone itself no longer takes pushes
    expect(ph.state.server.has(endpoint)).toBe(true); // the server could not be told
    expect(c.turnedOffHere()).toBe(true);

    ph.state.del = 200;
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.size).toBe(0);
    expect(ph.state.made).toBe(1);

    const n = ph.deletes().length;
    c = await ph.open();
    await ph.visit(c);
    expect(ph.deletes().length).toBe(n); // nothing left to retry
  });

  it("a server error is retried, a signed-out answer is final", async () => {
    const ph = phone();
    const c = await ph.open();
    ph.state.del = 503;
    expect(await c.forgetSubscription("https://push.example/a")).toBe(false);
    ph.state.del = 429;
    expect(await c.forgetSubscription("https://push.example/a")).toBe(false);
    ph.state.del = 401;
    expect(await c.forgetSubscription("https://push.example/a")).toBe(true);
    ph.state.del = "offline";
    expect(await c.forgetSubscription("https://push.example/a")).toBe(false);
    ph.state.del = 200;
    expect(await c.forgetSubscription("https://push.example/a")).toBe(true);
  });

  it("drops a subscription that slipped in while the tap was in flight", async () => {
    const ph = phone();
    let c = await ph.open();
    await ph.turnOn(c);
    await c.turnOffPush();
    // A repair that had already passed its checks subscribes a moment after the tap.
    const stray = (await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true })).endpoint;
    ph.state.server.add(stray);
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.sub).toBeNull();
    expect(ph.state.server.size).toBe(0);
  });

  it("\"Turn on\" tapped while a \"Turn off\" is still under way: the turn-off stops, the new subscription survives", async () => {
    const ph = phone();
    const c = await ph.open();
    const first = await ph.turnOn(c);
    const off = c.turnOffPush(); // not awaited: still talking to the server
    c.clearTurnedOff();
    await c.turnOffSettled();
    await off;
    const sub = await c.subscribePush(KEY);
    expect((await c.syncSubscription(sub)).ok).toBe(true);
    expect(ph.state.sub?.endpoint).toBe(sub.endpoint);
    expect(ph.state.server.has(sub.endpoint)).toBe(true);
    expect(ph.log.filter((l) => l.startsWith("unsubscribe")).length).toBeLessThanOrEqual(1);
    expect(first).toBeTruthy();
  });

  it("holds for the page's lifetime even where the browser refuses to store anything", async () => {
    const ph = phone();
    const c = await ph.open();
    await ph.turnOn(c);
    ph.state.storageBroken = true;
    await c.turnOffPush();
    expect(c.turnedOffHere()).toBe(true);
    expect(await c.repairSubscription(KEY)).toBeNull();
    expect(ph.state.sub).toBeNull();
    expect(ph.state.server.size).toBe(0);
  });

  it("tells the service worker through a cache, which it can read", async () => {
    const ph = phone();
    const c = await ph.open();
    await ph.turnOn(c);
    await c.turnOffPush();
    expect(ph.cacheNames.has(c.OFF_CACHE)).toBe(true);
    expect(readFileSync("public/sw.js", "utf8")).toContain(`var OFF_CACHE = "${c.OFF_CACHE}";`);
  });
});

/* ------------------------------------------------------------------ the service worker's rotation handler */

function worker(off: boolean) {
  const listeners = new Map<string, (e: unknown) => void>();
  const made: string[] = [];
  const posted: { endpoint?: string; oldEndpoint?: string }[] = [];
  const sub = (endpoint: string) => ({
    endpoint, expirationTime: null, options: { applicationServerKey: new Uint8Array(urlBase64ToBytes(KEY)).buffer },
    toJSON: () => ({ endpoint, keys: { p256dh: "p", auth: "a" } }),
    unsubscribe: vi.fn(async () => true),
  });
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => listeners.set(type, fn),
    skipWaiting: () => undefined,
    clients: { claim: async () => undefined },
    location: { origin: "https://pickupchecker.com" },
    caches: { has: async (name: string) => off && name === "pc-push-off" },
    registration: { pushManager: { subscribe: async () => { const s = sub(`https://web.push.apple.com/new-${made.length + 1}`); made.push(s.endpoint); return s; } } },
  };
  const fetchFake = async (_url: string, init?: { body?: string }) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response("{}", { status: 200 }); };
  new Function("self", "fetch", readFileSync("public/sw.js", "utf8"))(self, fetchFake);
  const fire = async (event: { oldSubscription?: unknown; newSubscription?: unknown }) => {
    let done: Promise<unknown> = Promise.resolve();
    listeners.get("pushsubscriptionchange")!({ ...event, waitUntil: (p: Promise<unknown>) => { done = p; } });
    await done;
  };
  return { fire, made, posted, sub };
}

describe("sw.js: the push service rotates the subscription", () => {
  it("subscribes again and reports it, as before, on a device that is on", async () => {
    const w = worker(false);
    await w.fire({ oldSubscription: w.sub("https://web.push.apple.com/old") });
    expect(w.made).toHaveLength(1);
    expect(w.posted).toEqual([expect.objectContaining({ endpoint: w.made[0], oldEndpoint: "https://web.push.apple.com/old" })]);
  });

  it("does neither on a device that was turned off, and drops a replacement the browser hands over", async () => {
    const w = worker(true);
    await w.fire({ oldSubscription: w.sub("https://web.push.apple.com/old") });
    expect(w.made).toHaveLength(0);
    expect(w.posted).toHaveLength(0);
    const replacement = w.sub("https://web.push.apple.com/replacement");
    await w.fire({ oldSubscription: w.sub("https://web.push.apple.com/old"), newSubscription: replacement });
    expect(replacement.unsubscribe).toHaveBeenCalledTimes(1);
    expect(w.posted).toHaveLength(0);
  });
});

/* ------------------------------------------------------------------ the page: where the rule is applied */

describe("the pages that keep notifications alive", () => {
  const boot = readFileSync("src/components/pwa/PwaBoot.tsx", "utf8");
  const hook = readFileSync("src/components/push/usePush.ts", "utf8");
  const card = readFileSync("src/components/push/PushSetup.tsx", "utf8");

  it("PwaBoot and usePush ask \"turned off here?\" before any repair", () => {
    expect(boot.indexOf("turnedOffHere()")).toBeGreaterThan(-1);
    expect(boot.indexOf("turnedOffHere()")).toBeLessThan(boot.indexOf("repairSubscription(key)"));
    const evaluate = hook.slice(hook.indexOf("const evaluate = useCallback"), hook.indexOf("const turnOn = useCallback"));
    expect(evaluate.indexOf("turnedOffHere()")).toBeGreaterThan(-1);
    expect(evaluate.indexOf("if (off) {")).toBeLessThan(evaluate.indexOf("repairSubscription("));
    expect(evaluate.indexOf("if (off) {")).toBeLessThan(evaluate.indexOf("if (!isLoaded) return;")); // Off shows without waiting for the session
  });

  it("the card shows Off at the tap: before the network, and without \"On\" borrowed from another device", () => {
    const turnOff = hook.slice(hook.indexOf("const turnOff = useCallback"), hook.indexOf("const sendTest = useCallback"));
    expect(turnOff.indexOf('setStatus("ready")')).toBeGreaterThan(-1);
    expect(turnOff.indexOf('setStatus("ready")')).toBeLessThan(turnOff.indexOf("await turnOffPush()"));
    expect(turnOff).toContain("run.current++"); // a check in flight cannot write "On" back
    expect(card).toContain('const pill = onElsewhere && !p.offHere ? "on" : p.status;');
    expect(card).not.toContain('status={onElsewhere ? "on" : p.status}');
    // "Turn on" is the only place that clears the record.
    const turnOn = hook.slice(hook.indexOf("const turnOn = useCallback"), hook.indexOf("const turnOff = useCallback"));
    expect(turnOn).toContain("clearTurnedOff()");
    expect(hook.split("clearTurnedOff()").length - 1).toBe(1);
    expect(boot).not.toContain("clearTurnedOff");
  });
});

/* ------------------------------------------------------------------ the device list's "Remove" */

describe("\"Remove\" in the device list", () => {
  const list = readFileSync("src/components/account/DeviceList.tsx", "utf8");
  const hook = readFileSync("src/components/push/usePush.ts", "utf8");
  const card = readFileSync("src/components/push/PushSetup.tsx", "utf8");
  const page = readFileSync("src/app/account/page.tsx", "utf8");

  // The owner removed every row, this phone's included: the card went on saying "On" with only "Send a test" and
  // "Turn off", so there was nothing to turn notifications on with, and the next visit registered the phone anew.
  it("on this device's own row is \"Turn off\" here, and the card and the page are told", () => {
    const remove = list.slice(list.indexOf("const remove = async"), list.indexOf("if (items.length === 0)"));
    expect(remove).toContain("if (here && x.hash === here) await turnOffPush();");
    expect(remove.indexOf("turnOffPush()")).toBeLessThan(remove.indexOf("window.dispatchEvent(new Event(PUSH_CHANGED))"));
    expect(remove).toContain("router.refresh()");
    expect(hook).toContain("window.addEventListener(PUSH_CHANGED, changed)");
    expect(hook).toContain("window.removeEventListener(PUSH_CHANGED, changed)");
    expect(page).toContain("hash: endpointHash(x.endpoint)");
  });

  it("the row of the device in use is marked, in every language", () => {
    expect(list).toContain("{d.thisDevice}");
    for (const lang of readdirSync("src/lib/i18n/cdict")) {
      if (lang.endsWith(".ts")) continue;
      expect(readFileSync(`src/lib/i18n/cdict/${lang}/account.ts`, "utf8"), lang).toMatch(/thisDevice: "[^"]+",/);
    }
  });

  it("\"Turn on\" on the dashboard brings the device back into the list at once", () => {
    const turnOn = card.slice(card.indexOf("turnOn: async () => {"), card.indexOf("turnOff: async () => {"));
    expect(turnOn).toContain("await push.turnOn();");
    expect(turnOn).toContain("router.refresh()");
  });
});

/* ------------------------------------------------------------------ notifications blocked in the settings */

// The push service goes on accepting pushes for a device whose notifications were switched off in the browser's or
// the system's settings, and shows nothing. Its server row kept the member's email paused (2026-11-25).
describe("notifications blocked in the settings", () => {
  it("the server stops counting the device, once; allowed again, it registers by itself", async () => {
    const ph = phone();
    let c = await ph.open();
    const endpoint = await ph.turnOn(c);
    ph.state.permission = "denied";
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.has(endpoint)).toBe(false); // alerts now go by email, as for anyone without a device
    expect(c.turnedOffHere()).toBe(false); // not the member's own "Turn off"

    const n = ph.deletes().length;
    for (let i = 0; i < 3; i++) { c = await ph.open(); await ph.visit(c); }
    expect(ph.deletes().length).toBe(n); // asked once, not on every page

    ph.state.permission = "granted";
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.size).toBe(1); // back without a tap
    // …and blocked a second time, it is removed a second time.
    ph.state.permission = "denied";
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.size).toBe(0);
  });

  it("offline at that moment: asked again on the next visit", async () => {
    const ph = phone();
    let c = await ph.open();
    const endpoint = await ph.turnOn(c);
    ph.state.permission = "denied";
    ph.state.del = "offline";
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.has(endpoint)).toBe(true);
    ph.state.del = 200;
    c = await ph.open();
    await ph.visit(c);
    expect(ph.state.server.size).toBe(0);
  });

  it("nothing is removed while notifications are allowed, or were never asked for", async () => {
    const ph = phone();
    const c = await ph.open();
    await ph.turnOn(c);
    await c.forgetBlockedDevice();
    ph.state.permission = "default";
    await c.forgetBlockedDevice();
    expect(ph.deletes()).toHaveLength(0);
    expect(ph.state.server.size).toBe(1);
  });

  it("both places that keep notifications alive do it", () => {
    const boot = readFileSync("src/components/pwa/PwaBoot.tsx", "utf8");
    const hook = readFileSync("src/components/push/usePush.ts", "utf8");
    expect(boot).toContain('if (permissionState() === "denied") { await forgetBlockedDevice(); return; }');
    expect(hook).toContain('if (permissionState() === "denied") { void forgetBlockedDevice(); return setStatus("denied"); }');
  });
});
