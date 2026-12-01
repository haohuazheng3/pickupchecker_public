import { describe, expect, it } from "vitest";
import { BUSY_BACKOFF_MS, isBusyError, poolConfig, waitOutBusy } from "@/lib/db";

describe("database pool config", () => {
  it("talks plain to a database on loopback (the poller)", () => {
    for (const url of ["postgres://u:p@127.0.0.1:5432/db", "postgres://u:p@localhost/db", "postgres://u:p@[::1]:5432/db"]) {
      const c = poolConfig(url, {});
      expect(c.ssl).toBe(false);
      expect(c.max).toBe(8);
      expect(c.statement_timeout).toBe(30_000);
      expect(c.query_timeout).toBeGreaterThan(c.statement_timeout as number);
    }
  });

  it("verifies anything else against the pinned CA, with escaped newlines unfolded", () => {
    const c = poolConfig("postgres://u:p@203.0.113.7:5432/db", { DATABASE_CA: "-----BEGIN CERTIFICATE-----\\nabc\\n-----END CERTIFICATE-----" });
    expect(c.ssl).toEqual({ ca: "-----BEGIN CERTIFICATE-----\nabc\n-----END CERTIFICATE-----", rejectUnauthorized: true });
    expect(c.max).toBe(2);
    expect(c.statement_timeout).toBe(15_000);
    // client-side bound for dead sockets, longer than the server's so a slow but live query still gets its server error
    expect(c.query_timeout).toBe(20_000);
  });

  it("fails closed without a CA: still verified, never plain", () => {
    const c = poolConfig("postgres://u:p@203.0.113.7:5432/db", {});
    expect(c.ssl).toEqual({ ca: undefined, rejectUnauthorized: true });
  });

  it("takes a pool size from the environment", () => {
    expect(poolConfig("postgres://u:p@203.0.113.7/db", { DATABASE_POOL_MAX: "5" }).max).toBe(5);
  });
});

describe("out of connection slots (53300) is waited out", () => {
  const busy = Object.assign(new Error('remaining connection slots are reserved for roles with privileges of the "pg_use_reserved_connections" role'), { code: "53300" });

  it("recognises the refusal, and only it", () => {
    expect(isBusyError(busy)).toBe(true);
    expect(isBusyError(new Error("sorry, too many clients already"))).toBe(true);
    // A role's own CONNECTION LIMIT, also when it reached the pool as "no database answers" (every probe refused).
    expect(isBusyError(new Error('no database answers: primary too many connections for role "pickupchecker"; standby too many connections for role "pickupchecker"'))).toBe(true);
    expect(isBusyError({ code: "23505", message: "duplicate key" })).toBe(false);
  });

  it("waits about 8 s in all: the refusals come in bursts of up to ten seconds (2026-11-27; 3.5 s before)", () => {
    const total = BUSY_BACKOFF_MS.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(7_000);
    expect(total).toBeLessThanOrEqual(9_000); // a page must not hang for long either
    expect(BUSY_BACKOFF_MS[0]).toBeLessThanOrEqual(250); // the first retry stays quick
  });

  it("retries after each backoff step, then succeeds", async () => {
    const waits: number[] = [];
    let n = 0;
    const out = await waitOutBusy(async () => { if (n++ < 2) throw busy; return "rows"; }, [1, 2, 3], async (ms) => { waits.push(ms); });
    expect(out).toBe("rows");
    expect(waits).toEqual([1, 2]);
  });

  it("gives up after the last step, and never retries another error", async () => {
    await expect(waitOutBusy(async () => { throw busy; }, [1, 2], async () => {})).rejects.toBe(busy);
    let n = 0;
    await expect(waitOutBusy(async () => { n++; throw new Error("syntax error"); }, [1, 2], async () => {})).rejects.toThrow("syntax error");
    expect(n).toBe(1);
  });
});
