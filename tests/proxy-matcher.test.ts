import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

// Next compiles the proxy's matcher strings at build time; this runs the same compiler on the literal in src/proxy.ts.
const require = createRequire(import.meta.url);
const { getMiddlewareMatchers } = require("next/dist/build/analysis/get-page-static-info") as {
  getMiddlewareMatchers: (m: string[], c: object) => { regexp: string }[];
};
const literal = readFileSync("src/proxy.ts", "utf8").match(/matcher: (\[.*\]),/)?.[1] ?? "[]";
const matchers = getMiddlewareMatchers(new Function(`return ${literal}`)() as string[], {});
const runsProxy = (path: string) => matchers.some((m) => new RegExp(m.regexp).test(path));

describe("proxy matcher", () => {
  it("runs on pages and on every API that reads the session, admin or webhooks", () => {
    for (const p of ["/", "/stores/colorado", "/de/stock/iphone-duo/north-rhine-westphalia", "/ja-jp", "/account", "/admin", "/api/watches", "/api/me", "/api/admin/login", "/api/stripe/webhook", "/api/push/receipt", "/api/billing/cancel", "/api/cron/watchdog", "/api/health"]) {
      expect(runsProxy(p), p).toBe(true);
    }
  });
  it("skips static files and the public CDN-cached APIs", () => {
    for (const p of ["/sw.js", "/_next/static/chunks/a.js", "/icon.svg", "/api/live", "/api/v1/us/stock", "/api/v1/jp/restocks", "/api/version", "/api/geo", "/api/search-index", "/api/alert-catalog/us/en"]) {
      expect(runsProxy(p), p).toBe(false);
    }
  });
});
