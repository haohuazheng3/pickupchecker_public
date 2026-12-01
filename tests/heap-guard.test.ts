/**
 * The poller watches its own heap (2026-11-27): linode-2's process died of "JavaScript heap out of memory" every
 * day or two, and a crash takes the alerts being sent with it. Near the limit it now stops the way an update stops
 * it, alerts first (lib/stock/heapGuard.ts, wired in poller/main.ts), and the ops review reads the heap from the
 * heartbeat.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { HEAP_RESTART_CHECKS, HEAP_RESTART_SHARE, HeapGuard, readHeap } from "@/lib/stock/heapGuard";

describe("the poller's heap guard", () => {
  it("asks for a restart only after the heap stayed near its limit: three readings in a row past 85 %", () => {
    expect(HEAP_RESTART_SHARE).toBe(0.85);
    expect(HEAP_RESTART_CHECKS).toBe(3);
    const g = new HeapGuard();
    expect(g.check({ usedMb: 90, limitMb: 420 })).toBe(false);
    expect(g.check({ usedMb: 360, limitMb: 420 })).toBe(false); // 85.7 %: the first
    expect(g.check({ usedMb: 372, limitMb: 420 })).toBe(false); // the second
    expect(g.check({ usedMb: 380, limitMb: 420 })).toBe(true); // the third: restart
  });

  it("a collection that brought it back down starts the count over", () => {
    const g = new HeapGuard();
    expect(g.check({ usedMb: 230, limitMb: 259 })).toBe(false);
    expect(g.check({ usedMb: 235, limitMb: 259 })).toBe(false);
    expect(g.check({ usedMb: 120, limitMb: 259 })).toBe(false); // garbage, now collected
    expect(g.check({ usedMb: 230, limitMb: 259 })).toBe(false);
    expect(g.check({ usedMb: 231, limitMb: 259 })).toBe(false);
    expect(g.check({ usedMb: 232, limitMb: 259 })).toBe(true);
    // Just under the share never counts, however long it lasts.
    const h = new HeapGuard();
    for (let i = 0; i < 20; i++) expect(h.check({ usedMb: 219, limitMb: 259 })).toBe(false); // 84.6 %
  });

  it("a reading that makes no sense never restarts anything", () => {
    const g = new HeapGuard();
    for (let i = 0; i < 5; i++) {
      expect(g.check({ usedMb: 300, limitMb: 0 })).toBe(false);
      expect(g.check({ usedMb: 300, limitMb: Number.NaN })).toBe(false);
    }
  });

  it("reads this process's own heap", () => {
    const r = readHeap();
    expect(r.usedMb).toBeGreaterThan(0);
    expect(r.limitMb).toBeGreaterThan(r.usedMb);
  });

  it("is wired into the poller: the heartbeat carries the heap, and the guard stops it the way an update does", () => {
    const main = readFileSync("poller/main.ts", "utf8");
    expect(main).toContain("heapMb: heap.usedMb, heapLimitMb: heap.limitMb");
    const guard = main.slice(main.indexOf("const heapGuard = new HeapGuard();"), main.indexOf("// The other countries' loop is watched too"));
    expect(guard).toContain("if (!stopping && heapGuard.check(heap)) {");
    expect(guard).toContain('process.kill(process.pid, "SIGTERM");'); // the SIGTERM handler drains the alerts in flight
    expect(guard).not.toContain("process.exit"); // never a hard exit from here
    expect(guard).toContain('"heap nearly full — restarting the process"'); // ops_log, error level: the review flags it
    // The review reads it and says so early.
    expect(readFileSync("scripts/ops/flags.sql", "utf8")).toContain("'heap_limit_mb', (value->'sys'->>'heapLimitMb')::int");
    expect(readFileSync("scripts/ops/summarize.py", "utf8")).toContain('x["heap_mb"] >= 0.7 * x["heap_limit_mb"]');
  });
});
