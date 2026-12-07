/**
 * Scripts that poll our pages for stock instead of using the public API (/api/v1, docs at /iphone-duo-stock-api).
 * Seen in the CDN logs on 2026-12-07: each re-reads a handful of store pages every ~15 s from Fastly, Cloudflare
 * Workers or cloud hosts, mostly without compression (270–560 KB a page) — the largest share of the site's Vercel
 * data transfer. The proxy answers them with a short 403 that points at the API; the API itself is untouched.
 * Pure: tested in tests/page-pollers.test.ts.
 *
 * Never list a search engine, an AI assistant or an AI crawler here: AI visibility comes first (owner, 2026-12-06).
 */
const NAMED = /MuseStockWatch|Muse restock watch|^Muse-hook\/|\bDuoWatch\/|DubaiPickupAvailability/i;
/** Crawlers and assistants identify themselves; none of them is ever treated as a poller by the generic rules. */
const DECLARED_BOT = /bot\b|bot\/|crawl|spider|slurp|GPT|ChatGPT|OAI-|Claude|Anthropic|Perplexity|Google|Bing|Applebot|DuckDuck|Yandex|Baidu|Exa(User|Search)|facebook|meta-|Bytespider|Amazonbot|cohere|Diffbot|YouBot|Keenable|Timpi|Kagi|Mistral|Qwant|Ahrefs|Semrush|Majestic|preview/i;

export function isPagePoller(ua: string | null | undefined): boolean {
  const u = (ua ?? "").trim();
  if (NAMED.test(u)) return true;
  if (DECLARED_BOT.test(u)) return false;
  // A bare token: no browser sends only this.
  if (u === "Mozilla/5.0") return true;
  // A real Chrome always reports four version parts (Chrome/120.0.0.0); two parts is a script's hand-written UA.
  if (/\bChrome\/\d+\.\d+ Safari\//.test(u)) return true;
  return false;
}

export const POLLER_MESSAGE =
  "Automated polling of PickupChecker pages is blocked. Please use the free public API instead (JSON, cached for 30 seconds): https://pickupchecker.com/iphone-duo-stock-api\n";
