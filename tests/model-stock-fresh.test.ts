import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODEL_STOCK_STALE_MS, staleStockEntry } from "@/lib/stock/queries";

/**
 * A product page nobody had opened for a while showed its first visitor (or a crawler) the cached stock of the
 * last visit, "Checked 36m ago", while every store had been checked seconds before (2026-12-07). An entry that
 * old is read again; a fresh one is served from the cache as before.
 */
describe("a stale cached product stock entry is not shown", () => {
  const now = Date.UTC(2026, 11, 7, 0, 40, 0);
  const secAgo = (s: number) => Math.round((now - s * 1000) / 1000);

  it("serves the cache while its newest check is within the limit", () => {
    expect(staleStockEntry(secAgo(5), now)).toBe(false);
    expect(staleStockEntry(secAgo(30), now)).toBe(false);
    expect(MODEL_STOCK_STALE_MS).toBeGreaterThanOrEqual(30_000); // two rounds of the poller, at least
  });

  it("reads again when the newest check in the entry is older", () => {
    expect(staleStockEntry(secAgo(60), now)).toBe(true);
    expect(staleStockEntry(secAgo(36 * 60), now)).toBe(true);
  });

  it("leaves an entry without any check alone (a product no store has been asked about yet)", () => {
    expect(staleStockEntry(0, now)).toBe(false);
  });

  it("modelStock reads the database again for a stale entry and keeps the entry if that read fails", () => {
    const src = readFileSync("src/lib/stock/queries.ts", "utf8");
    expect(src).toContain("staleStockEntry(newest, Date.now()) ? await readModelStock(model, country).catch(() => cached) : cached");
  });
});
