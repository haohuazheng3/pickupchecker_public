import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => undefined }) }));
vi.mock("@/components/ui/PendingLink", () => ({ PendingLink: (p: { href: string; className?: string; children?: unknown }) => createElement("a", { href: p.href, className: p.className }, p.children as never) }));
vi.mock("@/lib/track", () => ({ track: () => undefined }));

import { ReferralChip, type ReferralView } from "@/components/referral/ReferralChip";
import type { Lang } from "@/lib/i18n/locales";
import { PAYOUT_METHODS, REFERRAL, cleanHandle, cleanRefCode, mailbox, newRefCode, rewardAfterRefund, rewardFor, rewardOfCharge, rewardState, sameMailbox, totalsOf, usd, type RewardRow } from "@/lib/referral";
import { REFERRAL_COOKIE, referralLink } from "@/lib/referralLink";
import { PLANS } from "@/lib/plans";
import { DICTS } from "@/lib/i18n/dict/all";

/**
 * Referral rewards (owner, 2026-11-21): half of what a referred account pays in its first 30 days, paid by hand.
 * The money rules are pure functions; these tests pin them, and pin the places the feature hangs on (the webhook,
 * the account's creation, the dashboard label, every language's words).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const DAY = 86_400_000;
const t0 = new Date("2026-11-21T12:00:00Z");
const at = (days: number) => new Date(t0.getTime() + days * DAY);
const inv = (o: Partial<Parameters<typeof rewardFor>[0]> = {}) => rewardFor({ amountPaidCents: 2000, currency: "usd", reason: "subscription_create", paidAt: t0, firstPaidAt: t0, ...o });

describe("what a payment earns", () => {
  it("is half of the first month, for each plan", () => {
    for (const k of ["plus", "pro", "max"] as const) {
      const cents = PLANS[k].priceUsd * 100;
      expect(inv({ amountPaidCents: cents })).toEqual({ cents: cents / 2 });
    }
    // The owner's example: a $20 first month pays $10, a $5 one $2.50.
    expect(inv({ amountPaidCents: 2000 })).toEqual({ cents: 1000 });
    expect(inv({ amountPaidCents: 500 })).toEqual({ cents: 250 });
  });

  it("adds half of an upgrade's charge in the first 30 days: $5 then $15 more is $2.50 + $7.50", () => {
    const first = inv({ amountPaidCents: 500 });
    const upgrade = inv({ amountPaidCents: 1500, reason: "subscription_update", paidAt: at(0.01) });
    expect(first).toEqual({ cents: 250 });
    expect(upgrade).toEqual({ cents: 750 });
    // Later in the month Stripe charges the days left: the reward is half of that, never more than was paid.
    expect(inv({ amountPaidCents: 310, reason: "subscription_update", paidAt: at(24) })).toEqual({ cents: 155 });
    expect(inv({ amountPaidCents: 1500, reason: "subscription_update", paidAt: at(30) })).toEqual({ cents: 750 });
  });

  it("never pays for a renewal or a later month", () => {
    expect(inv({ reason: "subscription_cycle", paidAt: at(30) })).toEqual({ skip: "renewal" });
    expect(inv({ reason: "subscription_cycle" })).toEqual({ skip: "renewal" });
    expect(inv({ reason: "subscription_update", paidAt: at(30.01) })).toEqual({ skip: "after the first 30 days" });
    expect(inv({ reason: "subscription_create", paidAt: at(45) })).toEqual({ skip: "after the first 30 days" });
  });

  it("pays nothing for a free invoice, an odd invoice or another currency", () => {
    expect(inv({ amountPaidCents: 0 })).toEqual({ skip: "nothing paid" });
    expect(inv({ amountPaidCents: 1 })).toEqual({ skip: "nothing paid" });
    expect(inv({ reason: "manual" })).toEqual({ skip: "billing reason manual" });
    expect(inv({ reason: null })).toEqual({ skip: "billing reason unknown" });
    expect(inv({ currency: "cad" })).toEqual({ skip: "currency cad" });
    expect(inv({ currency: "USD" })).toEqual({ cents: 1000 });
  });

  it("rounds down to the cent", () => {
    expect(inv({ amountPaidCents: 333 })).toEqual({ cents: 166 });
  });

  it("is void after a full refund and halved by what was kept after a part refund", () => {
    expect(rewardAfterRefund(2000, 2000)).toBe(0);
    expect(rewardAfterRefund(2000, 1000)).toBe(500);
    expect(rewardAfterRefund(2000, 0)).toBe(1000);
    expect(rewardAfterRefund(2000, 9999)).toBe(0);
  });
});

/**
 * 2026-11-24: the refund used to be matched to a reward by its amount alone. The second month costs what the first
 * did, so refunding a renewal (which earns nothing) voided the first month's reward. Found before any reward existed.
 */
describe("which reward a refund takes back", () => {
  const sec = (d: Date) => Math.floor(d.getTime() / 1000);
  const reward = (id: number, paidAt: Date, amountPaidCents = 500, currency = "usd") => ({ id, amountPaidCents, currency, paidAt });
  const firstMonth = reward(1, t0);

  it("is the one earned on that payment: the charge and the invoice's paid time are seconds apart", () => {
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(t0) - 4 })).toBe(firstMonth);
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "USD", created: sec(t0) + 90 })).toBe(firstMonth);
  });

  it("is none for a renewal's refund, though the renewal cost what the first month did", () => {
    for (const days of [28, 30, 31, 61]) expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(at(days)) })).toBeNull();
    // Nor for a payment a day apart, or one of another amount or currency made at the same moment.
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(at(1)) })).toBeNull();
    expect(rewardOfCharge([firstMonth], { amount: 1000, currency: "usd", created: sec(t0) })).toBeNull();
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "eur", created: sec(t0) })).toBeNull();
    expect(rewardOfCharge([], { amount: 500, currency: "usd", created: sec(t0) })).toBeNull();
  });

  it("tells two payments of the same amount apart by when they were made", () => {
    const second = reward(2, at(10));
    const upgrade = reward(3, new Date(t0.getTime() + 20 * 60_000));
    expect(rewardOfCharge([firstMonth, second], { amount: 500, currency: "usd", created: sec(t0) })).toBe(firstMonth);
    expect(rewardOfCharge([firstMonth, second], { amount: 500, currency: "usd", created: sec(at(10)) + 3 })).toBe(second);
    // Twenty minutes apart, both inside the hour: the nearer one, in either order.
    expect(rewardOfCharge([firstMonth, upgrade], { amount: 500, currency: "usd", created: sec(upgrade.paidAt) - 2 })).toBe(upgrade);
    expect(rewardOfCharge([upgrade, firstMonth], { amount: 500, currency: "usd", created: sec(t0) + 2 })).toBe(firstMonth);
  });

  it("allows an hour between the charge and the payment, and no more", () => {
    expect(REFERRAL.refundMatchMinutes).toBe(60);
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(t0) - 3600 })).toBe(firstMonth);
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(t0) - 3601 })).toBeNull();
    expect(rewardOfCharge([firstMonth], { amount: 500, currency: "usd", created: sec(t0) + 3601 })).toBeNull();
  });
});

describe("who can be referred", () => {
  it("treats the same mailbox as the same person", () => {
    expect(mailbox("J.Doe+promo@Gmail.com")).toBe("jdoe@gmail.com");
    expect(mailbox("jdoe@googlemail.com")).toBe("jdoe@gmail.com");
    expect(mailbox("j.doe+x@outlook.com")).toBe("j.doe@outlook.com");
    expect(sameMailbox("j.doe@gmail.com", "JDoe+2@gmail.com")).toBe(true);
    expect(sameMailbox("j.doe@outlook.com", "jdoe@outlook.com")).toBe(false);
    expect(sameMailbox("a@example.com", "b@example.com")).toBe(false);
  });

  it("makes codes that survive a URL and a cookie, and refuses anything else", () => {
    for (let i = 0; i < 50; i++) {
      const c = newRefCode();
      expect(c).toMatch(/^[a-hjkmnp-z2-9]{8}$/);
      expect(cleanRefCode(c)).toBe(c);
    }
    expect(cleanRefCode(" ABCdef12 ")).toBe("abcdef12");
    for (const bad of ["", null, undefined, "abc", "a".repeat(17), "abc def1", "abc-def1", "<script>", "abcdef1;x=1"]) expect(cleanRefCode(bad)).toBeNull();
    expect(referralLink("https://www.pickupchecker.com/", "abcdef12")).toBe("https://www.pickupchecker.com/?ref=abcdef12");
    // A member reading the site in their own language shares that language's home page; anything odd falls back to "/".
    expect(referralLink("https://www.pickupchecker.com", "abcdef12", "tr-tr")).toBe("https://www.pickupchecker.com/tr-tr?ref=abcdef12");
    expect(referralLink("https://www.pickupchecker.com", "abcdef12", "es-mx")).toBe("https://www.pickupchecker.com/es-mx?ref=abcdef12");
    expect(referralLink("https://www.pickupchecker.com", "abcdef12", "jp")).toBe("https://www.pickupchecker.com/?ref=abcdef12");
    expect(referralLink("https://www.pickupchecker.com", "abcdef12", "../x")).toBe("https://www.pickupchecker.com/?ref=abcdef12");
  });
});

describe("where the money goes", () => {
  it("accepts a PayPal email, a Venmo name and a Cash App cashtag, and nothing shaped like something else", () => {
    expect(cleanHandle("paypal", " Jane.Doe@Example.com ")).toBe("jane.doe@example.com");
    expect(cleanHandle("paypal", "jane")).toBeNull();
    expect(cleanHandle("paypal", "jane@x")).toBeNull();
    expect(cleanHandle("venmo", "@Jane-Doe_1")).toBe("@Jane-Doe_1");
    expect(cleanHandle("venmo", "Jane-Doe_1")).toBe("@Jane-Doe_1");
    expect(cleanHandle("venmo", "jd")).toBeNull();
    expect(cleanHandle("venmo", "jane doe")).toBeNull();
    expect(cleanHandle("cashapp", "$JaneDoe")).toBe("$JaneDoe");
    expect(cleanHandle("cashapp", "janedoe1")).toBe("$janedoe1");
    expect(cleanHandle("cashapp", "$1jane")).toBeNull();
    expect(cleanHandle("cashapp", "$jane-doe")).toBeNull();
    expect(cleanHandle("cashapp", "x".repeat(21))).toBeNull();
    // Never a bank account: there is no such method.
    expect([...PAYOUT_METHODS]).toEqual(["paypal", "venmo", "cashapp"]);
  });
});

describe("what a member sees", () => {
  const row = (o: Partial<RewardRow>): RewardRow => ({ rewardCents: 500, status: "earned", availableAt: at(14), paidAt: t0, payoutId: null, ...o });

  it("moves a reward from pending to ready after the hold, then requested, then paid", () => {
    expect(rewardState(row({}), at(13.9))).toBe("pending");
    expect(rewardState(row({}), at(14))).toBe("available");
    expect(rewardState(row({ payoutId: 7 }), at(20))).toBe("requested");
    expect(rewardState(row({ status: "paid", payoutId: 7 }), at(20))).toBe("paid");
    expect(rewardState(row({ status: "void", payoutId: 7 }), at(20))).toBe("void");
  });

  it("adds each state up on its own and leaves voided rewards out", () => {
    const rows = [row({ rewardCents: 250 }), row({ rewardCents: 750, availableAt: at(1) }), row({ rewardCents: 1000, availableAt: at(1) }), row({ rewardCents: 500, payoutId: 3, availableAt: at(1) }), row({ rewardCents: 400, status: "paid", payoutId: 2 }), row({ rewardCents: 999, status: "void" })];
    expect(totalsOf(rows, at(2))).toEqual({ pendingCents: 250, availableCents: 1750, requestedCents: 500, paidCents: 400 });
    expect(usd(1750)).toBe("$17.50");
    expect(usd(250)).toBe("$2.50");
  });

  it("keeps the numbers the copy and the terms quote", () => {
    expect(REFERRAL).toMatchObject({ share: 0.5, windowDays: 30, holdDays: 14, minPayoutCents: 1000, cookie: "pc_ref", cookieDays: 30 });
    expect(REFERRAL_COOKIE).toBe("pc_ref");
    const terms = read("src/app/terms/page.tsx");
    expect(terms).toContain('<h2 id="referrals">');
    for (const s of ["50%", "30 days", "14 days", "US$10", "PayPal, Venmo or Cash App"]) expect(terms).toContain(s);
    expect(read("src/app/privacy/page.tsx")).toContain("pc_ref");
  });
});

describe("where the feature hangs", () => {
  it("earns from invoice.paid, voids on charge.refunded, and never lets a fault there stop the plan sync", () => {
    const hook = read("src/app/api/stripe/webhook/route.ts");
    expect(hook).toContain('event.type === "charge.refunded"');
    expect(hook).toContain("applyRefund(");
    expect(hook).toMatch(/try \{ await accrueFromInvoice\(inv, event\.created\); \} catch/);
    expect(hook).toContain("flagPlanEnded(");
    // The refund branch comes before the app tag check: a charge carries no tag.
    expect(hook.indexOf('event.type === "charge.refunded"')).toBeLessThan(hook.indexOf("ignored"));
  });

  it("credits an account when it is created, from the cookie the link left", () => {
    const auth = read("src/lib/auth.ts");
    expect(auth).toContain("attributeNewAccount(u.id, u.email, ref)");
    expect(auth).toContain("jar.delete(REFERRAL.cookie)");
    const lib = read("src/lib/referral.ts");
    // Only a new account that has never had a plan and is nobody's yet; never one's own code or mailbox.
    expect(lib).toContain("referred_by is null and created_at > now() - interval '1 day'");
    expect(lib).toContain("not exists (select 1 from subscriptions s where s.user_id = users.id)");
    expect(lib).toContain("ref.id === userId || sameMailbox(ref.email, email)");
    expect(read("src/app/layout.tsx")).toContain("<RefCapture />");
    const cap = read("src/components/referral/RefCapture.tsx");
    expect(cap).toContain("SameSite=Lax");
    // First link wins.
    expect(cap).toMatch(/startsWith\(`\$\{REFERRAL_COOKIE\}=`\)\)\) return;/);
  });

  it("writes each reward once per invoice and one open request per member", () => {
    const sql = read("drizzle/0021_referrals.sql");
    expect(sql).toContain("invoice_id text NOT NULL UNIQUE");
    expect(sql).toMatch(/UNIQUE INDEX IF NOT EXISTS referral_payouts_one_open_idx ON referral_payouts \(user_id\) WHERE status = 'requested'/);
    const lib = read("src/lib/referral.ts");
    expect(lib).toContain("on conflict (invoice_id) do nothing");
    expect(lib).toContain("having coalesce(sum(reward_cents), 0) >= ${REFERRAL.minPayoutCents}");
  });

  it("moves no money: a request only tells the owner, who pays by hand", () => {
    const route = read("src/app/api/referral/payout/route.ts");
    expect(route).toContain("notifyOwner(");
    for (const f of ["src/lib/referral.ts", "src/app/api/referral/payout/route.ts", "src/app/api/admin/referrals/route.ts"]) {
      expect(read(f)).not.toMatch(/stripe\(\)\.(transfers|payouts|refunds)|paypal\.com\/v|api\.venmo|cash\.app\/v/i);
    }
    // The owner's page is behind the admin gate, like every other.
    const admin = read("src/app/api/admin/referrals/route.ts");
    expect(admin).toContain("hasAdminSession()");
    expect(admin).toContain("isAdminEmail(u.email)");
  });

  it("shows the label at the top of the dashboard, to members who have had a plan", () => {
    const page = read("src/app/account/page.tsx");
    expect(page).toContain("if (!(await canRefer(userId))) return null;");
    expect(page).toMatch(/referralView\(u\.id, .*\)\.catch\(\(\) => null\);/);
    const chip = page.indexOf("<ReferralChip");
    expect(chip).toBeGreaterThan(0);
    expect(chip).toBeLessThan(page.indexOf("d.signedInAs(u.email)"));
    const box = read("src/components/referral/ReferralChip.tsx");
    expect(box).toContain('className="flex justify-center"');
    expect(box).toContain('className="refer-pill"');
    // The logo's two colours, the same in both themes.
    expect(read("src/app/globals.css")).toMatch(/\.refer-pill \{[^}]*background: #35e38c; color: #0d1411;/);
    expect(box).toContain("<dialog");
    expect(box).toContain('href="/terms#referrals"');
  });
});

describe("the words, in every language", () => {
  const en = DICTS.en.account.referral;
  const holes = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
  const flat = (o: unknown, path = ""): [string, string][] =>
    typeof o === "string" ? [[path, o]] : Array.isArray(o) ? o.flatMap((v, i) => flat(v, `${path}[${i}]`)) : Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => flat(v, path ? `${path}.${k}` : k));

  it("has the referral box in every dictionary, with the same fields and placeholders as English", () => {
    const want = flat(en);
    expect(want.length).toBeGreaterThan(35);
    for (const [lang, d] of Object.entries(DICTS)) {
      const got = new Map(flat(d.account.referral));
      expect([...got.keys()].sort(), lang).toEqual(want.map(([k]) => k).sort());
      for (const [k, v] of want) {
        expect(got.get(k)?.trim().length, `${lang} ${k}`).toBeGreaterThan(0);
        expect(holes(got.get(k)!), `${lang} ${k}`).toBe(holes(v));
      }
    }
  });

  it("is translated: no language but English shows the English sentences", () => {
    for (const [lang, d] of Object.entries(DICTS)) {
      if (lang === "en") continue;
      const r = d.account.referral;
      expect(r.title, lang).not.toBe(en.title);
      expect(r.lead, lang).not.toBe(en.lead);
      expect(r.rules.join("|"), lang).not.toBe(en.rules.join("|"));
    }
  });

  it("says 50% cash back on the label and leaves the first 30 days to the box (owner, 2026-11-21)", () => {
    expect(en.chip).toBe("Refer a friend · 50% cash back");
    expect(en.title).toContain("50% cash back");
    expect(en.lead).toContain("first 30 days");
    for (const [lang, d] of Object.entries(DICTS)) {
      const r = d.account.referral;
      expect(r.chip, lang).toContain("50");
      // No month or day count on the label, in any language.
      expect(r.chip, lang).not.toMatch(/30|month|Monat|mois|mese|mes\b|maand|månad|月|달|شهر|\bay\b/i);
      // Short enough for one line of a phone screen in most languages (the pill wraps if it must).
      expect(r.chip.length, `${lang} chip`).toBeLessThanOrEqual(40);
      expect(r.lead.length, `${lang} lead`).toBeLessThanOrEqual(190);
      expect(r.rulesTitle.length, `${lang} rules title`).toBeLessThanOrEqual(16);
    }
  });

  it("promises what the rules do: half, the first 30 days, a $10 minimum, by hand", () => {
    expect(en.chip).toContain("50%");
    const all = flat(en).map(([, v]) => v).join(" ");
    expect(all).toContain("30 days");
    expect(all).toMatch(/PayPal|Venmo|Cash App|\{method\}/);
    expect(all).not.toMatch(/instant|automatic|guarantee/i);
    // Every dictionary folder has an account file (a new language cannot skip the box).
    const langs = readdirSync(join(process.cwd(), "src/lib/i18n/dict")).filter((f) => !f.includes("."));
    for (const l of langs) expect(read(`src/lib/i18n/dict/${l}/account.tsx`).includes("as ReferralStrings"), l).toBe(true);
  });
});

describe("the box as a member sees it", () => {
  const base: ReferralView = {
    link: "https://www.pickupchecker.com/?ref=abcdef12", signups: 3, paying: 2, pendingCents: 250, availableCents: 0, paidCents: 0, request: null, rewards: [],
    examples: { plus: 250, pro: 500, max: 1000 }, minPayoutCents: 1000, holdDays: 14,
  };
  const html = (lang: Lang, view: ReferralView) => renderToStaticMarkup(createElement(ReferralChip, { s: DICTS[lang].account.referral, lang, view }));
  const langs = Object.keys(DICTS) as Lang[];

  it("renders in every language with every placeholder filled: nothing earned yet", () => {
    for (const lang of langs) {
      const h = html(lang, base);
      expect(h, lang).not.toMatch(/\{\w+\}/);
      for (const piece of ["data-referral-chip", "?ref=abcdef12", "$2.50", "$5.00", "$10.00", 'href="/terms#referrals"']) expect(h, `${lang} ${piece}`).toContain(piece);
      // Below the minimum there is no payout form, and nothing says "ready" on the label.
      expect(h, lang).not.toContain("<form");
      expect(h, lang).not.toContain("refer-pill-badge");
      // The label is the logo's green pill; the rules wait behind a fold.
      expect(h, lang).toContain('class="refer-pill"');
      expect(h, lang).toContain("<details");
    }
  });

  it("offers the payout once $10 has cleared, with the three ways to be paid and no bank field", () => {
    const view: ReferralView = { ...base, availableCents: 1750, rewards: [
      { cents: 1000, state: "available", paidAt: "2026-11-01T10:00:00Z", availableAt: "2026-11-15T10:00:00Z" },
      { cents: 750, state: "available", paidAt: "2026-11-02T10:00:00Z", availableAt: "2026-11-16T10:00:00Z" },
      { cents: 250, state: "pending", paidAt: "2026-11-20T10:00:00Z", availableAt: "2026-12-04T10:00:00Z" },
      { cents: 500, state: "void", paidAt: "2026-11-03T10:00:00Z", availableAt: "2026-11-17T10:00:00Z" },
    ] };
    for (const lang of langs) {
      const h = html(lang, view);
      expect(h, lang).not.toMatch(/\{\w+\}/);
      expect(h, lang).toContain("<form");
      for (const piece of ["PayPal", "Venmo", "Cash App", "$17.50", "line-through", "refer-pill-badge"]) expect(h, `${lang} ${piece}`).toContain(piece);
      expect(h, lang).not.toMatch(/routing|IBAN|account number/i);
    }
  });

  it("keeps a dollar amount left to right inside an Arabic sentence, and adds nothing in other languages", () => {
    const view: ReferralView = { ...base, availableCents: 1750 };
    expect(html("ar", view)).toContain("\u2066$17.50\u2069");
    for (const lang of langs) if (lang !== "ar") expect(html(lang, view), lang).not.toMatch(/[\u2066\u2069]/);
  });

  it("shows an open request instead of the form", () => {
    const view: ReferralView = { ...base, availableCents: 0, request: { amountCents: 1750, method: "cashapp", handle: "$janedoe", requestedAt: "2026-11-21T09:00:00Z" } };
    for (const lang of langs) {
      const h = html(lang, view);
      expect(h, lang).not.toMatch(/\{\w+\}/);
      expect(h, lang).not.toContain("<form");
      for (const piece of ["$17.50", "Cash App", "$janedoe"]) expect(h, `${lang} ${piece}`).toContain(piece);
    }
  });
});
