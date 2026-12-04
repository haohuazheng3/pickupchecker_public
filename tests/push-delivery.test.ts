import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { companionSeen, receivedAt, RECEIPT_LATE_MS } from "../src/lib/push/receipt";
import { pushTopic } from "../src/lib/push/policy";
import { AUTO_PUSH_MODE, COMPANION_TTL_SEC, DECLARATIVE_MAGIC, DEFAULT_PUSH_MODE, TIDY_WORKER, declarativeBody, declarativeCapable, nextPushMode, pushMessagesFor, pushModeFor, safariMajor, testPayload, workerAtLeast } from "../src/lib/push/payload";

/**
 * 2026-12-03. A paying member got no banner for a restock we had pushed within a second, and asked for a refund.
 * Two things came out of it:
 *  - receipts under-reported: of 15 alerts whose banner a member tapped within seconds, 7 had no timely receipt. The
 *    post was sent once, with no time limit, while the route could hold the phone for 12 s and WebKit stops a push
 *    handler at about 10. Receipts are now kept on the phone until the server has them;
 *  - a classic push needs iOS to start the Home Screen app in the background; a declarative one is shown by iOS itself.
 */
const SW = readFileSync("public/sw.js", "utf8");
const IPHONE_26 = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.2 Mobile/15E148 Safari/604.1";
const IPHONE_18 = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1";
const ORIGIN = "https://pickupchecker.com";

type Posted = { r?: string; at?: number; late?: boolean; sv?: string; seen?: Record<string, number | null> };
/** One entry of the phone's notification list, as registration.getNotifications() returns it. */
type Note = { tag?: string; data: unknown; close: () => void };
type FetchFake = (url: string, init?: { body?: string; signal?: AbortSignal }) => Promise<Response>;

function worker(fetchFake: FetchFake, screen?: Note[], opts: { merge?: boolean; hang?: boolean } = {}) {
  const listeners = new Map<string, (e: unknown) => void>();
  const kept = new Map<string, string>();
  const shown: { title: string; options: Record<string, unknown> }[] = [];
  const keyOf = (k: unknown) => (typeof k === "string" ? k : (k as { url: string }).url);
  const cache = {
    put: async (key: unknown, res: Response) => { kept.set(keyOf(key), await res.text()); },
    delete: async (key: unknown) => kept.delete(keyOf(key)),
    keys: async () => [...kept.keys()].map((url) => ({ url })),
    match: async (key: unknown) => { const v = kept.get(keyOf(key)); return v === undefined ? undefined : new Response(v); },
  };
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => listeners.set(type, fn),
    skipWaiting: () => undefined,
    clients: { claim: async () => undefined, matchAll: async () => [], openWindow: async () => null },
    location: { origin: ORIGIN },
    caches: { open: async () => cache, has: async () => false },
    registration: {
      showNotification: async (title: string, options: Record<string, unknown>) => {
        shown.push({ title, options });
        if (!screen) return;
        // A browser that merges by tag puts the new entry in the old one's place.
        if (opts.merge) for (const old of screen.filter((n) => n.tag === options.tag)) screen.splice(screen.indexOf(old), 1);
        const note: Note = { tag: options.tag as string, data: options.data, close: () => { const i = screen.indexOf(note); if (i >= 0) screen.splice(i, 1); } };
        screen.push(note);
      },
    } as Record<string, unknown>,
  };
  let looks = 0;
  if (screen) self.registration.getNotifications = ({ tag }: { tag?: string }) => { looks++; return opts.hang ? new Promise(() => undefined) : Promise.resolve(screen.filter((n) => !tag || n.tag === tag)); };
  new Function("self", "fetch", SW)(self, fetchFake);
  const fire = (type: string, event: Record<string, unknown>) => {
    let done: Promise<unknown> = Promise.resolve();
    listeners.get(type)!({ ...event, waitUntil: (p: Promise<unknown>) => { done = p; } });
    return done;
  };
  const push = (json: unknown) => fire("push", { data: { json: () => json, text: () => JSON.stringify(json) } });
  return { push, fire, kept, shown, looks: () => looks };
}

const alertJson = (r: string, extra: Record<string, unknown> = {}) => ({
  v: 1, kind: "restock", title: "iPhone Duo 512GB Star White", body: "Apple Pentagon City · Arlington, VA", url: "/stores/virginia/arlington/pentagoncity?from=push",
  tag: "restock-w1-R129-MK1G4LL-A-mx4tr4co", at: "2026-12-01T15:01:05.000Z", r, ...extra,
});

afterEach(() => { vi.useRealTimers(); });

describe("sw.js: delivery receipts", () => {
  it("posts the receipt with the arrival time and the worker's version, and forgets it once the server has it", async () => {
    const posted: Posted[] = [];
    const w = worker(async (_u, init) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); });
    const before = Date.now();
    await w.push(alertJson("tok-1"));
    expect(w.shown).toHaveLength(1);
    expect(posted).toHaveLength(1);
    expect(posted[0].r).toBe("tok-1");
    expect(posted[0].at).toBeGreaterThanOrEqual(before);
    expect(posted[0].late).toBeUndefined();
    expect(posted[0].sv).toMatch(/^\d{4}-\d{2}-\d{2}\.\d+$/);
    expect(w.kept.size).toBe(0);
  });

  it("keeps a receipt the server never got, and the next push sends it again with the time the first push arrived", async () => {
    const posted: Posted[] = [];
    let online = false;
    const w = worker(async (_u, init) => {
      if (!online) throw new TypeError("Load failed");
      posted.push(JSON.parse(init?.body ?? "{}"));
      return new Response(null, { status: 204 });
    });
    await w.push(alertJson("tok-1"));
    expect(w.shown).toHaveLength(1); // the banner never waits for the receipt
    expect(w.kept.size).toBe(1);
    const arrived = (JSON.parse([...w.kept.values()][0]) as Posted).at;
    online = true;
    await w.push(alertJson("tok-2", { tag: "restock-w1-R129-MK1G4LL-A-next" }));
    expect(posted.map((p) => [p.r, p.late ?? false]).sort()).toEqual([["tok-1", true], ["tok-2", false]]);
    expect(posted.find((p) => p.r === "tok-1")!.at).toBe(arrived);
    expect(w.kept.size).toBe(0);
  });

  it("a server error keeps it too; a refusal (the token is not ours) does not", async () => {
    let status = 503;
    const w = worker(async () => new Response(null, { status }));
    await w.push(alertJson("tok-1"));
    expect(w.kept.size).toBe(1);
    status = 204;
    await w.fire("message", { data: { type: "flush-receipts" } });
    expect(w.kept.size).toBe(0);
  });

  it("gives up after 5 s, well inside the 10 s WebKit gives a push handler, and aborts the request", async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    const w = worker((_u, init) => { signal = init?.signal; return new Promise<Response>(() => undefined); });
    let ended = false;
    const done = w.push(alertJson("tok-1")).then(() => { ended = true; });
    await vi.advanceTimersByTimeAsync(4900);
    expect(ended).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    await done;
    expect(ended).toBe(true);
    expect(signal?.aborted).toBe(true);
    expect(w.kept.size).toBe(1); // still owed to the server
  });

  it("the app opening, or a tap on a banner, sends what is owed", async () => {
    const posted: Posted[] = [];
    let online = false;
    const w = worker(async (_u, init) => { if (!online) throw new TypeError("Load failed"); posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); });
    await w.push(alertJson("tok-1"));
    await w.push(alertJson("tok-2", { tag: "t2" }));
    expect(w.kept.size).toBe(2);
    online = true;
    await w.fire("message", { data: { type: "flush-receipts" } });
    expect(posted.map((p) => p.r).sort()).toEqual(["tok-1", "tok-2"]);
    expect(posted.every((p) => p.late === true)).toBe(true);
    expect(w.kept.size).toBe(0);
    online = false;
    await w.push(alertJson("tok-3", { tag: "t3" }));
    online = true;
    await w.fire("notificationclick", { notification: { close: () => undefined, data: { url: "/account" } } });
    expect(posted.map((p) => p.r)).toContain("tok-3");
  });

  it("a receipt older than a day is dropped, not sent", async () => {
    const posted: Posted[] = [];
    const w = worker(async (_u, init) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); });
    w.kept.set("/__receipt/old", JSON.stringify({ r: "old", at: Date.now() - 25 * 3600 * 1000 }));
    await w.fire("message", { data: { type: "flush-receipts" } });
    expect(posted).toEqual([]);
    expect(w.kept.size).toBe(0);
  });
});

describe("the receipt route's clock", () => {
  const SENT = 1_796_137_266_000, NOW = SENT + 22 * 60_000;
  it("a receipt posted at once is timed by our clock, whatever the phone's says", () => {
    expect(receivedAt(SENT + 1200, SENT, SENT + 1500)).toEqual({ at: SENT + 1500, late: false });
    expect(receivedAt(undefined, SENT, SENT + 1500)).toEqual({ at: SENT + 1500, late: false });
    expect(receivedAt(SENT + 1500 - RECEIPT_LATE_MS + 1, SENT, SENT + 1500)).toEqual({ at: SENT + 1500, late: false });
  });
  it("one that waited on the phone is recorded at the moment the push arrived", () => {
    expect(receivedAt(SENT + 1200, SENT, NOW)).toEqual({ at: SENT + 1200, late: true });
  });
  it("a time before the send or in the future is not believed", () => {
    expect(receivedAt(SENT - 5 * 60_000, SENT, NOW)).toEqual({ at: NOW, late: false });
    expect(receivedAt(NOW + 5 * 60_000, SENT, NOW)).toEqual({ at: NOW, late: false });
    expect(receivedAt("soon", SENT, NOW)).toEqual({ at: NOW, late: false });
    expect(receivedAt(Number.NaN, SENT, NOW)).toEqual({ at: NOW, late: false });
  });
  it("answers the phone before it waits for the notification row", () => {
    const route = readFileSync("src/app/api/push/receipt/route.ts", "utf8");
    expect(route).toMatch(/later\(async \(\) => \{[\s\S]*setTimeout/);
    expect(route.match(/setTimeout/g)).toHaveLength(1); // the only wait is the deferred one
  });
});

describe("declarative pushes", () => {
  const app = { platform: "ios", standalone: true, userAgent: IPHONE_26 };
  const payload = testPayload({ device: "iPhone (Home Screen app)", now: new Date("2026-12-03T05:00:00Z") });

  it("every device stays on classic pushes until its row, or the site default, says otherwise", () => {
    expect(DEFAULT_PUSH_MODE).toBe(0);
    expect(pushModeFor({ ...app, pushMode: 0 })).toBe(0);
    expect(pushModeFor({ ...app })).toBe(0);
    expect(pushModeFor({ ...app, pushMode: 9 })).toBe(0);
    expect(pushModeFor({ ...app, pushMode: 1 })).toBe(1);
    expect(pushModeFor({ ...app, pushMode: 2 })).toBe(2);
  });
  it("only a Home Screen app on Safari 26 or later is sent them", () => {
    expect(safariMajor(IPHONE_26)).toBe(26);
    expect(safariMajor(IPHONE_18)).toBe(18);
    expect(safariMajor(null)).toBe(0);
    expect(pushModeFor({ ...app, userAgent: IPHONE_18, pushMode: 2 })).toBe(0);
    expect(pushModeFor({ ...app, standalone: false, pushMode: 2 })).toBe(0);
    expect(pushModeFor({ platform: "android", standalone: true, userAgent: IPHONE_26, pushMode: 2 })).toBe(0);
    expect(pushModeFor({ platform: "unknown", standalone: true, userAgent: null, pushMode: 2 })).toBe(0);
  });
  it("the declarative message is what WebKit's parser accepts: the magic number, a title, an absolute navigate URL", () => {
    const m = JSON.parse(declarativeBody({ ...payload, url: "/stores/virginia/arlington/pentagoncity?from=push" }, ORIGIN));
    expect(m.web_push).toBe(DECLARATIVE_MAGIC);
    expect(m.mutable).toBeUndefined(); // not mutable: iOS shows it without starting the app
    expect(m.notification.mutable).toBeUndefined();
    expect(m.notification.title).toBe(payload.title);
    expect(m.notification.body).toBe(payload.body);
    expect(m.notification.navigate).toBe("https://pickupchecker.com/stores/virginia/arlington/pentagoncity?from=push");
    expect(m.notification.tag).toBe(payload.tag);
    expect(m.notification.silent).toBe(false);
    expect(typeof m.notification.data.url).toBe("string");
    expect(JSON.stringify(m)).not.toContain('"r":');
  });
  it("classic: one message with the receipt token, exactly as before", () => {
    const [only, ...rest] = pushMessagesFor({ ...app, pushMode: 0 }, payload, "tok", ORIGIN);
    expect(rest).toEqual([]);
    expect(JSON.parse(only.body)).toEqual({ ...payload, r: "tok" });
    expect(only.ttlSec).toBeUndefined();
  });
  it("mode 2: the banner iOS shows by itself first, then the quiet companion with the receipt, under a Topic of its own", () => {
    // An alert to a phone that has not confirmed yet: a test never brings the companion (tests/push-once.test.ts).
    const alert = { ...payload, kind: "restock" as const };
    const [banner, companion, ...rest] = pushMessagesFor({ ...app, pushMode: 2 }, alert, "tok", ORIGIN);
    expect(rest).toEqual([]);
    expect(JSON.parse(banner.body).web_push).toBe(DECLARATIVE_MAGIC);
    expect(banner.ttlSec).toBeUndefined(); // kept as long as the alert: it is what an offline phone gets
    expect(banner.topicTag).toBeUndefined(); // the banner's Topic is the alert's
    expect(companion).toMatchObject({ companion: true, ttlSec: COMPANION_TTL_SEC });
    expect(JSON.parse(companion.body)).toEqual({ ...alert, silent: true, r: "tok" });
    expect(JSON.parse(banner.body).notification.tag).toBe(JSON.parse(companion.body).tag); // the same alert on the screen
    // Never one Topic for both: the push service keeps a single message per Topic for a phone that is offline.
    expect(pushTopic(companion.topicTag!)).not.toBe(pushTopic(alert.tag));
    const long = { ...alert, tag: "restock-5e1a6b0c-7d2f-4c3a-9b8e-1f2a3b4c5d6e-R032-MJQ34LL-A-mx4tr4co" };
    const [, c2] = pushMessagesFor({ ...app, pushMode: 2 }, long, "tok", ORIGIN);
    expect(pushTopic(c2.topicTag!)).not.toBe(pushTopic(long.tag));
    // The sender: the banner goes out first and is the one retried; the companion follows only a banner that got through.
    const server = readFileSync("src/lib/push/server.ts", "utf8");
    expect(server).toMatch(/const banner = messages\[0\];/);
    const bannerAt = server.indexOf("sendWithRetry(() => webpush.sendNotification(to, banner.body");
    const companionAt = server.indexOf("for (const m of messages.slice(1))");
    expect(bannerAt).toBeGreaterThan(0);
    expect(companionAt).toBeGreaterThan(bannerAt);
    expect(server.slice(bannerAt, companionAt)).toMatch(/if \(r\.ok\) \{/);
    expect(server).toMatch(/topic: pushTopic\(m\.topicTag \?\? `\$\{payload\.tag\}-c`\)/);
  });
  it("a Topic is never 4n + 1 characters long: Apple answers 400 BadWebPushTopic to those", () => {
    for (let len = 1; len <= 40; len++) {
      const t = pushTopic("a".repeat(len));
      expect(t.length % 4).not.toBe(1);
      expect(t.length).toBeLessThanOrEqual(32);
      expect(t).toMatch(/^[A-Za-z0-9_-]+$/);
    }
    expect(pushTopic("test")).toBe("test"); // the account page's test keeps its Topic
    expect(pushTopic("dtest-abcdefg")).toBe("dtest-abcdefg-"); // 13 characters: the one Apple refused
  });
  it("mode 1: the banner alone", () => {
    const list = pushMessagesFor({ ...app, pushMode: 1 }, payload, "tok", ORIGIN);
    expect(list).toHaveLength(1);
    expect(JSON.parse(list[0].body).web_push).toBe(DECLARATIVE_MAGIC);
  });

  it("sw.js shows the companion without sound, under the same tag, and still posts its receipt", async () => {
    const posted: Posted[] = [];
    const w = worker(async (_u, init) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); });
    await w.push(alertJson("tok-1", { silent: true }));
    expect(w.shown).toHaveLength(1);
    const o = w.shown[0].options;
    expect(o.silent).toBe(true);
    expect(o.renotify).toBe(false);
    expect("vibrate" in o).toBe(false); // `silent` with `vibrate` is a TypeError
    expect(o.tag).toBe("restock-w1-R129-MK1G4LL-A-mx4tr4co");
    expect(o.navigate).toBe("https://pickupchecker.com/stores/virginia/arlington/pentagoncity?from=push");
    expect(posted.map((p) => p.r)).toEqual(["tok-1"]);
  });
  const TAG = "restock-w1-R129-MK1G4LL-A-mx4tr4co";
  /** The banner iOS showed by itself: no `data` of ours. */
  const bannerOn = (screen: Note[]) => { const n: Note = { tag: TAG, data: null, close: () => { screen.splice(screen.indexOf(n), 1); } }; screen.push(n); };
  const collect = (posted: Posted[]): FetchFake => async (_u, init) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); };

  it("sw.js: the companion finds the banner iOS showed, takes itself off the screen, and says what it saw", async () => {
    const posted: Posted[] = [];
    const screen: Note[] = [];
    bannerOn(screen);
    const w = worker(collect(posted), screen);
    await w.push(alertJson("tok-1", { silent: true }));
    expect(w.shown).toHaveLength(1); // shown, as Safari requires of every push
    expect((w.shown[0].options.data as { companion?: boolean }).companion).toBe(true);
    expect(screen).toHaveLength(1); // one entry for one alert
    expect(screen[0].data).toBeNull(); // and it is the banner that stays
    expect(posted.filter((p) => !p.seen).map((p) => p.r)).toEqual(["tok-1"]); // the receipt, as ever
    expect(posted.find((p) => p.seen)).toMatchObject({ r: "tok-1", seen: { b0: 1, b1: 1, m: 1, x: 1 } });
    expect(posted.find((p) => p.seen)?.sv).toMatch(/^2026-/);
  });
  it("sw.js: no banner on the screen, so the companion stays (it is all the member has) and the server is told", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    const screen: Note[] = [];
    const w = worker(collect(posted), screen);
    const done = w.push(alertJson("tok-1", { silent: true }));
    await vi.advanceTimersByTimeAsync(1600); // one more look after 1.5 s
    await done;
    expect(screen).toHaveLength(1);
    expect((screen[0].data as { companion?: boolean }).companion).toBe(true);
    expect(posted.find((p) => p.seen)?.seen).toEqual({ b0: 0, b1: 0, m: 1, x: 0, s: 0 });
  });
  it("sw.js: a banner that arrives a moment after the companion is found on the second look", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    const screen: Note[] = [];
    const w = worker(collect(posted), screen);
    const done = w.push(alertJson("tok-1", { silent: true }));
    await vi.advanceTimersByTimeAsync(500);
    bannerOn(screen);
    await vi.advanceTimersByTimeAsync(1100);
    await done;
    expect(screen).toHaveLength(1);
    expect(screen[0].data).toBeNull();
    expect(posted.find((p) => p.seen)?.seen).toEqual({ b0: 0, b1: 1, m: 1, x: 1, s: 0 });
  });
  it("sw.js on a browser that merges by tag: the companion took the banner's place, nothing is closed and nothing waits", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    const screen: Note[] = [];
    bannerOn(screen);
    const w = worker(collect(posted), screen, { merge: true });
    const done = w.push(alertJson("tok-1", { silent: true }));
    await vi.advanceTimersByTimeAsync(20); // no 1.5 s wait: the banner was seen before
    await done;
    expect(screen).toHaveLength(1);
    expect(posted.find((p) => p.seen)?.seen).toEqual({ b0: 1, b1: 0, m: 1, x: 0, s: 0 });
  });
  it("sw.js: a list that never answers cannot stop the companion from being shown, nor its receipt", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    const w = worker(collect(posted), [], { hang: true });
    const done = w.push(alertJson("tok-1", { silent: true }));
    expect(w.shown).toHaveLength(0); // it looks first
    await vi.advanceTimersByTimeAsync(850); // the look gives up after 0.8 s
    expect(w.shown).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(850);
    await vi.advanceTimersByTimeAsync(850); // the look for leftovers gives up too
    await done;
    expect(posted.map((p) => p.r)).toEqual(["tok-1"]); // the receipt; nothing was seen, so nothing is reported
    expect(posted[0].seen).toBeUndefined();
  });
  it("the receipt route files a companion's report in ops_log and touches nothing else", () => {
    expect(companionSeen({ b0: 1, b1: 1, m: 1, x: 1 })).toEqual({ b0: 1, b1: 1, m: 1, x: 1, s: 0 }); // a worker from before the sweep
    expect(companionSeen({ b0: 1, b1: 1, m: 1, x: 1, s: 2 })).toEqual({ b0: 1, b1: 1, m: 1, x: 1, s: 2 });
    expect(companionSeen({ b0: 1, b1: 1, m: 1, x: 1, s: "2" })).toEqual({ b0: 1, b1: 1, m: 1, x: 1, s: 0 });
    expect(companionSeen({ b0: 0, b1: null, m: null, x: 0 })).toEqual({ b0: 0, b1: null, m: null, x: 0, s: 0 });
    expect(companionSeen({ b0: null, b1: null, m: 1, x: 0 })).toBeNull(); // the phone could not tell
    expect(companionSeen({ b0: "1", b1: 1e9 })).toBeNull(); // only small whole numbers are believed
    expect(companionSeen(undefined)).toBeNull();
    const route = readFileSync("src/app/api/push/receipt/route.ts", "utf8");
    expect(route.indexOf("companionSeen(body?.seen)")).toBeGreaterThan(0);
    expect(route.indexOf("companionSeen(body?.seen)")).toBeLessThan(route.indexOf("d.update(schema.pushSubscriptions)"));
    expect(route).toMatch(/if \(seen\) \{[\s\S]*?"push companion report"[\s\S]*?return new NextResponse\(null, \{ status: 204 \}\);\n {2}\}/);
  });
  it("sw.js: an ordinary alert is as loud as before, is shown at once, and never reads the list", async () => {
    const screen: Note[] = [];
    const early = worker(async () => new Response(null, { status: 204 }), screen);
    const pending = early.push(alertJson("tok-0"));
    expect(early.shown).toHaveLength(1); // before anything is awaited
    await pending;
    expect(early.looks()).toBe(0);
    const w = worker(async () => new Response(null, { status: 204 }));
    await w.push(alertJson("tok-1"));
    const o = w.shown[0].options;
    expect(o.silent).toBeUndefined();
    expect(o.renotify).toBe(true);
    expect(o.vibrate).toEqual([120, 60, 120]);
    expect(o.navigate).toBeUndefined();
  });
  it("sw.js on a browser that does not know the format reads a declarative message as the same banner", async () => {
    const w = worker(async () => new Response(null, { status: 204 }));
    await w.push(JSON.parse(declarativeBody({ ...payload, kind: "restock", title: "iPhone Duo 512GB Star White", body: "Apple SoHo · New York, NY", url: "/stores/new-york/new-york/soho?from=push", tag: "restock-x" }, ORIGIN)));
    expect(w.shown).toHaveLength(1);
    expect(w.shown[0].title).toBe("iPhone Duo 512GB Star White");
    expect(w.shown[0].options.body).toBe("Apple SoHo · New York, NY");
    expect(w.shown[0].options.tag).toBe("restock-x");
    expect((w.shown[0].options.data as { url: string }).url).toBe("/stores/new-york/new-york/soho?from=push");
  });
});

/**
 * 2026-12-03, evening. The owner saw the new way work on their own iPhone and asked for every member to get it.
 * Two things stood in the way of switching everyone at once: a phone runs the service worker it loaded when its app
 * was last opened, and one from before 12-03 shows the companion as a second banner with sound; and 654 of 1,226
 * capable iPhones had confirmed nothing for a week (the longer since the app was opened, the fewer confirm), which
 * is what a classic push that needs the app started in the background looks like. So each phone moves by itself.
 */
describe("devices move to declarative pushes by themselves", () => {
  const app = { platform: "ios", standalone: true, userAgent: IPHONE_26 };
  const now = new Date("2026-12-03T21:30:00Z");
  const days = (n: number) => new Date(now.getTime() - n * 24 * 3600 * 1000);
  const payload = testPayload({ device: "iPhone (Home Screen app)", now });

  it("is switched on, and the worker that tidies up is the one sw.js is at, or older", () => {
    expect(AUTO_PUSH_MODE).toBe(true);
    const sv = /var SW_VERSION = "([^"]+)";/.exec(SW)?.[1];
    expect(workerAtLeast(sv, TIDY_WORKER)).toBe(true);
  });
  it("reads worker versions as a day and a number, not as text", () => {
    expect(workerAtLeast("2026-12-03.2")).toBe(true);
    expect(workerAtLeast("2026-12-03.10")).toBe(true); // ".10" sorts before ".2" as text
    expect(workerAtLeast("2026-12-04.1")).toBe(true);
    expect(workerAtLeast("2026-12-03.1")).toBe(false);
    expect(workerAtLeast("2026-11-30.9")).toBe(false);
    for (const bad of [undefined, null, "", "latest", "2026-12-03", 20261203, "2026-12-03.2; drop", {}]) expect(workerAtLeast(bad)).toBe(false);
  });
  it("only a Home Screen app on Safari 26 or later can be sent them", () => {
    expect(declarativeCapable(app)).toBe(true);
    expect(declarativeCapable({ ...app, userAgent: IPHONE_18 })).toBe(false);
    expect(declarativeCapable({ ...app, standalone: false })).toBe(false);
    expect(declarativeCapable({ platform: "android", standalone: true, userAgent: IPHONE_26 })).toBe(false);
  });
  it("a phone that confirmed nothing for a week, while pushes kept going out, gets the banner iOS shows by itself", () => {
    const quiet = { ...app, pushMode: 0, createdAt: days(30), lastSentAt: days(0.01), lastDeliveredAt: days(9) };
    expect(pushModeFor(quiet, now)).toBe(1);
    expect(pushModeFor({ ...quiet, lastDeliveredAt: null }, now)).toBe(1); // never confirmed anything
    const list = pushMessagesFor(quiet, payload, "tok", ORIGIN, now);
    expect(list).toHaveLength(1); // the banner alone: its worker is most likely an old one
    expect(JSON.parse(list[0].body).web_push).toBe(DECLARATIVE_MAGIC);
    expect(list[0].body).not.toContain("tok");
  });
  it("a phone that confirms stays classic, and so does one too new to tell or never sent anything", () => {
    expect(pushModeFor({ ...app, pushMode: 0, createdAt: days(30), lastSentAt: days(0.01), lastDeliveredAt: days(2) }, now)).toBe(0);
    expect(pushModeFor({ ...app, pushMode: 0, createdAt: days(30), lastSentAt: days(20), lastDeliveredAt: days(20) }, now)).toBe(0); // confirmed the last one we sent
    expect(pushModeFor({ ...app, pushMode: 0, createdAt: days(3), lastSentAt: days(0.01), lastDeliveredAt: null }, now)).toBe(0);
    expect(pushModeFor({ ...app, pushMode: 0, createdAt: days(30), lastSentAt: null, lastDeliveredAt: null }, now)).toBe(0);
    const [only] = pushMessagesFor({ ...app, pushMode: 0, createdAt: days(30), lastSentAt: days(0.01), lastDeliveredAt: days(2) }, payload, "tok", ORIGIN, now);
    expect(JSON.parse(only.body)).toEqual({ ...payload, r: "tok" });
  });
  it("the quiet rule never touches a row set on purpose, nor a device that cannot show them", () => {
    const quiet = { createdAt: days(30), lastSentAt: days(0.01), lastDeliveredAt: days(9) };
    expect(pushModeFor({ ...app, ...quiet, pushMode: 9 }, now)).toBe(0);
    expect(pushModeFor({ ...app, ...quiet, pushMode: 2 }, now)).toBe(2);
    expect(pushModeFor({ ...app, ...quiet, pushMode: 1 }, now)).toBe(1);
    expect(pushModeFor({ ...app, ...quiet, userAgent: IPHONE_18, pushMode: 0 }, now)).toBe(0);
    expect(pushModeFor({ platform: "android", standalone: true, userAgent: IPHONE_26, ...quiet, pushMode: 0 }, now)).toBe(0);
  });
  it("a receipt from a worker that tidies up moves a classic phone to the banner with its companion", () => {
    expect(nextPushMode({ ...app, pushMode: 0 }, { kind: "receipt", sv: "2026-12-03.2" })).toBe(2);
    expect(nextPushMode({ ...app, pushMode: 0 }, { kind: "receipt", sv: "2026-12-03.1" })).toBeNull(); // would leave two banners
    expect(nextPushMode({ ...app, pushMode: 0 }, { kind: "receipt", sv: undefined })).toBeNull(); // a worker from before versions
    expect(nextPushMode({ ...app, pushMode: 2 }, { kind: "receipt", sv: "2026-12-03.2" })).toBeNull();
    expect(nextPushMode({ ...app, pushMode: 1 }, { kind: "receipt", sv: "2026-12-03.2" })).toBeNull();
  });
  it("a receipt from an older worker on a phone that has the companion puts it back on classic", () => {
    expect(nextPushMode({ ...app, pushMode: 2 }, { kind: "receipt", sv: "2026-12-03.1" })).toBe(0);
    expect(nextPushMode({ ...app, pushMode: 2 }, { kind: "receipt", sv: undefined })).toBe(0);
  });
  it("opening the app, or subscribing for the first time, moves a phone to it: the page has just loaded the current worker", () => {
    expect(nextPushMode({ ...app, pushMode: 0 }, { kind: "sync" })).toBe(2);
    expect(nextPushMode({ ...app, pushMode: 1 }, { kind: "sync" })).toBe(2); // the only way back to receipts for a banner-only phone
    expect(nextPushMode({ ...app, pushMode: 0 }, { kind: "new" })).toBe(2);
    expect(nextPushMode({ ...app, pushMode: 2 }, { kind: "sync" })).toBeNull();
  });
  it("nothing moves a device that cannot show them, or one set to classic on purpose", () => {
    for (const on of [{ kind: "receipt", sv: "2026-12-03.2" }, { kind: "sync" }, { kind: "new" }] as const) {
      expect(nextPushMode({ ...app, pushMode: 9 }, on)).toBeNull();
      expect(nextPushMode({ ...app, userAgent: IPHONE_18, pushMode: 0 }, on)).toBeNull();
      expect(nextPushMode({ ...app, standalone: false, pushMode: 0 }, on)).toBeNull();
      expect(nextPushMode({ platform: "desktop", standalone: false, userAgent: "Mozilla/5.0 Chrome/140", pushMode: 0 }, on)).toBeNull();
    }
  });
  it("the routes and the sender use these rules", () => {
    const receipt = readFileSync("src/app/api/push/receipt/route.ts", "utf8");
    expect(receipt).toMatch(/nextPushMode\(dev, \{ kind: "receipt", sv: body\?\.sv \}\)/);
    // The move is written only from the mode the row was read in, and a companion's report never reaches it.
    expect(receipt).toMatch(/eq\(schema\.pushSubscriptions\.pushMode, dev\.pushMode\)/);
    expect(receipt.indexOf('"push companion report"')).toBeLessThan(receipt.indexOf("nextPushMode(dev"));
    const subscribe = readFileSync("src/app/api/push/subscribe/route.ts", "utf8");
    // Only a post with a session counts as "the app is open": the worker's own post of a rotated endpoint has none.
    expect(subscribe).toMatch(/\(u \? nextPushMode\(\{ \.\.\.device, pushMode: row \? row\.pushMode : 0 \}, \{ kind: row \? "sync" : "new" \}\) : null\)/);
    const server = readFileSync("src/lib/push/server.ts", "utf8");
    expect(server).toMatch(/pushMessagesFor\(row, payload, receiptToken\([^;]+, origin, new Date\(sentAt\)\)/);
  });
});

/**
 * 2026-12-03, the owner's iPhone: "收到两条测试5新方式". iOS had stopped the worker between showing the companion and
 * taking it off again (its token was in the cache; the receipt came 194 s later with the next push, and no report).
 * Worker 2026-12-03.3 tidies up the next time it runs.
 */
describe("sw.js: companions an earlier push left behind", () => {
  const TAG = "restock-w1-R129-MK1G4LL-A-mx4tr4co";
  const OLD = "restock-w1-R055-MK1G4LL-A-mx4older";
  const on = (screen: Note[], tag: string, data: unknown) => { const n: Note = { tag, data, close: () => { const i = screen.indexOf(n); if (i >= 0) screen.splice(i, 1); } }; screen.push(n); return n; };
  const banner = (screen: Note[], tag: string) => on(screen, tag, null); // shown by iOS itself: no `data` of ours
  const leftover = (screen: Note[], tag: string) => on(screen, tag, { url: "/account", kind: "restock", v: 1, companion: true });
  const collect = (posted: Posted[]): FetchFake => async (_u, init) => { posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); };

  it("the next companion takes them off, and says how many there were", async () => {
    const posted: Posted[] = [];
    const screen: Note[] = [];
    banner(screen, OLD);
    leftover(screen, OLD); // the earlier alert, twice in the list
    banner(screen, TAG);
    const w = worker(collect(posted), screen);
    await w.push(alertJson("tok-2", { silent: true }));
    expect(screen.map((n) => [n.tag, n.data])).toEqual([[OLD, null], [TAG, null]]); // one entry per alert, and they are the banners
    expect(posted.find((p) => p.seen)?.seen).toEqual({ b0: 1, b1: 1, m: 1, x: 1, s: 1 });
  });
  it("a companion with no banner beside it is all the member has of that alert: a later push leaves it", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    const screen: Note[] = [];
    const lone = leftover(screen, OLD);
    banner(screen, TAG);
    const w = worker(collect(posted), screen);
    const done = w.push(alertJson("tok-2", { silent: true }));
    await vi.advanceTimersByTimeAsync(20);
    await done;
    expect(screen).toContain(lone);
    expect(posted.find((p) => p.seen)?.seen).toEqual({ b0: 1, b1: 1, m: 1, x: 1, s: 0 });
  });
  it("opening the app takes every companion off and leaves the banners", async () => {
    const screen: Note[] = [];
    banner(screen, OLD);
    leftover(screen, OLD);
    leftover(screen, "restock-w1-R041-MK1H4LL-A-mx4lone1"); // no banner beside it
    banner(screen, TAG);
    const w = worker(async () => new Response(null, { status: 204 }), screen);
    await w.fire("message", { data: { type: "flush-receipts" } });
    expect(screen.map((n) => [n.tag, n.data])).toEqual([[OLD, null], [TAG, null]]);
  });
  it("a list that never answers holds up neither the receipts owed nor the app", async () => {
    vi.useFakeTimers();
    const posted: Posted[] = [];
    let online = false;
    const w = worker(async (_u, init) => { if (!online) throw new TypeError("Load failed"); posted.push(JSON.parse(init?.body ?? "{}")); return new Response(null, { status: 204 }); }, [], { hang: true });
    const first = w.push(alertJson("tok-1")); // an ordinary alert whose receipt could not be posted
    await vi.advanceTimersByTimeAsync(20);
    await first;
    online = true;
    const opened = w.fire("message", { data: { type: "flush-receipts" } });
    await vi.advanceTimersByTimeAsync(20);
    expect(posted.map((p) => p.r)).toEqual(["tok-1"]); // sent at once, while the look is still waiting
    await vi.advanceTimersByTimeAsync(850);
    await opened;
  });
  it("an ordinary alert still never reads the list, and the worker says it is a new version", async () => {
    const screen: Note[] = [];
    leftover(screen, OLD);
    const w = worker(async () => new Response(null, { status: 204 }), screen);
    await w.push(alertJson("tok-1"));
    expect(w.looks()).toBe(0);
    expect(screen).toHaveLength(2); // the leftover and the alert just shown: nothing was closed
    expect(/var SW_VERSION = "([^"]+)";/.exec(SW)?.[1]).toBe("2026-12-03.3");
  });
});
