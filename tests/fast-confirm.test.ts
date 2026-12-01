/**
 * The fast lane's instant confirm starts at the sighting, not when the round ends (2026-11-22: Apple Somerset's
 * second batch was confirmed 4.6 s after the first sighting, because the round had 267 other stores to finish;
 * median 2.7 s over three days against the sweep's 1.2 s).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  asked: [] as { store: string; at: number }[],
  alerted: [] as { store: string; at: number }[],
  logged: [] as { anchor: string }[],
  errors: [] as string[],
  seen: new Map<string, number>(),
  latency: new Map<string, number>(),
  inStock: new Set<string>(),
  active: 0,
  peak: 0,
}));

vi.mock("@/lib/apple/client", () => ({
  batchParts: (parts: string[]) => [parts],
  fetchPickupAtStore: async (parts: string[], store: string) => {
    h.asked.push({ store, at: Date.now() });
    h.active++;
    h.peak = Math.max(h.peak, h.active);
    await new Promise((r) => setTimeout(r, h.latency.get(store) ?? 100));
    h.active--;
    const available = h.inStock.has(store);
    return { ok: true, httpStatus: 200, bytes: 1, stores: [{ storeNumber: store, parts: parts.map((partNumber) => ({ partNumber, available, quote: null })) }] };
  },
}));
// The real rule in miniature: the first "available" is held, the second commits.
vi.mock("@/lib/stock/ingest", () => ({
  ingestStores: async (stores: { storeNumber: string; parts: { partNumber: string; available: boolean }[] }[]) => {
    const { storeNumber, parts: [{ partNumber, available }] } = stores[0];
    const out = { updated: 1, held: 0, pending: [] as unknown[], refuted: [], transitions: [] as unknown[], eventIds: [] as number[] };
    if (!available) return out;
    const n = (h.seen.get(storeNumber) ?? 0) + 1;
    h.seen.set(storeNumber, n);
    if (n === 1) { out.held = 1; out.pending.push({ storeNumber, partNumber, status: "available", since: new Date(), seen: 1 }); }
    if (n === 2) { out.transitions.push({ storeNumber, partNumber, kind: "restock", firstSeen: false, at: new Date() }); out.eventIds.push(1); }
    return out;
  },
}));
vi.mock("@/lib/stock/notify", () => ({
  notifyRestocks: async (transitions: { storeNumber: string }[]) => {
    for (const t of transitions) h.alerted.push({ store: t.storeNumber, at: Date.now() });
    return { matched: 1, sent: 1, failed: 0, skipped: 0 };
  },
}));
vi.mock("@/lib/db", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  db: () => ({ insert: () => ({ values: async (rows: { anchor: string }[]) => { h.logged.push(...rows); } }) }),
}));
vi.mock("@/lib/ops", () => ({ logOps: async () => undefined }));
vi.mock("@/lib/errors", () => ({ errorMessage: (e: unknown) => String(e), recordError: async (_s: string, m: string) => { h.errors.push(m); } }));

import { runFastRound } from "@/lib/stock/fastlane";

const egress = { acquire: async () => ({ fetch, label: "test", release: () => undefined }) } as never;
const round = (stores: string[], concurrency: number) => runFastRound({ egress, targets: new Map(stores.map((s) => [s, ["MK1L4LL/A"]])), concurrency });

beforeEach(() => {
  vi.useFakeTimers();
  for (const list of [h.asked, h.alerted, h.logged, h.errors]) list.length = 0;
  for (const c of [h.seen, h.latency, h.inStock]) c.clear();
  h.active = h.peak = 0;
});
afterEach(() => { vi.useRealTimers(); });

describe("runFastRound — instant confirm", () => {
  it("asks again about a second after the sighting while slower stores are still being asked", async () => {
    h.inStock.add("R055");
    h.latency.set("R083", 4000);
    const t0 = Date.now();
    const done = round(["R055", "R083"], 2);
    await vi.advanceTimersByTimeAsync(1100);
    expect(h.alerted).toHaveLength(1);
    expect(h.alerted[0].at - t0).toBeLessThanOrEqual(1100);
    await vi.runAllTimersAsync();
    await done;
  });

  it("the round still waits for a confirm started by its last store, and logs and counts it", async () => {
    h.inStock.add("R083");
    const done = round(["R055", "R083"], 1);
    await vi.runAllTimersAsync();
    const r = await done;
    expect(r).toMatchObject({ requests: 3, confirmed: 1, transitions: 1, held: 1 });
    expect(h.logged.map((x) => x.anchor)).toEqual(["store:R055", "store:R083", "confirm:R083"]);
  });

  it("a mass restock keeps confirms within the lane's concurrency", async () => {
    const stores = Array.from({ length: 24 }, (_, i) => `R${100 + i}`);
    for (const s of stores) h.inStock.add(s);
    const done = round(stores, 3);
    await vi.runAllTimersAsync();
    expect((await done).confirmed).toBe(24);
    // 3 round requests + at most 3 confirms at any moment.
    expect(h.peak).toBeLessThanOrEqual(6);
  });

  it("no sighting, no extra request", async () => {
    const done = round(["R055", "R083"], 2);
    await vi.runAllTimersAsync();
    expect((await done).requests).toBe(2);
  });
});
