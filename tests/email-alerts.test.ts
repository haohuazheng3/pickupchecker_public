/**
 * "Email alerts" on the dashboard (owner, 2026-12-02: 「用户可以手动将这个邮件提醒开启…在 Dashboard 里面设置一个模块」,
 * 「不能让用户觉得是故意不给他开启…像额外功能一样」): which state the row shows, the switch in every language, and the
 * flag it saves. Saving runs against a real Postgres, an in-memory one (PGlite) with every migration applied; PGlite
 * is not a dependency (see tests/reminders-tick.test.ts), without it that part is skipped:
 *   npm install --no-save @electric-sql/pglite && npx vitest run tests/email-alerts.test.ts
 * What is sent once the flag is set is the old rule, tested in tests/notify-email-too.test.ts and
 * tests/quiet-phone-email.test.ts (a member with email_with_push gets the email as well as the push).
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as schema from "@/lib/db/schema";
import { CDICTS } from "@/lib/i18n/cdict/all";

interface Lite { exec(sql: string): Promise<unknown>; query<T>(sql: string): Promise<{ rows: T[] }> }
const PGLITE = "@electric-sql/pglite";
const lite = await import(/* @vite-ignore */ PGLITE).then((m: { PGlite: new () => Lite }) => new m.PGlite(), () => null);
const pg = lite as Lite;
const pdb = lite ? (await import("drizzle-orm/pglite")).drizzle(lite as never, { schema }) : null;

const logOps = vi.fn<(...a: unknown[]) => Promise<void>>(async () => undefined);
vi.mock("@/lib/db", async () => ({ db: () => pdb, hasDatabase: () => false, schema: await import("@/lib/db/schema") }));
vi.mock("@/lib/ops", () => ({ logOps: (...a: unknown[]) => logOps(...a) }));
// The switch is a client component: outside a page it has no router and no language provider.
let lang: keyof typeof CDICTS = "en";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh() {} }) }));
vi.mock("@/components/i18n/LangProvider", () => ({ useT: () => CDICTS[lang], useLang: () => lang, useAppLocale: () => null }));

const { emailAlertState, setEmailAlerts } = await import("@/lib/account/emailAlerts");
const { EmailAlerts } = await import("@/components/account/EmailAlerts");
type State = ReturnType<typeof emailAlertState>;

const read = (p: string) => readFileSync(p, "utf8");
const phone = { platform: "ios" }, tablet = { platform: "android" }, mac = { platform: "desktop" }, odd = { platform: "unknown" };

describe("what the email row says", () => {
  it("is on by the rule while no phone or tablet gets the alerts", () => {
    expect(emailAlertState([], false)).toBe("only");
    expect(emailAlertState([], true)).toBe("only");
    expect(emailAlertState([mac], false)).toBe("computer");
    expect(emailAlertState([mac, odd], true)).toBe("computer");
  });
  it("is the member's own switch once a phone or tablet does", () => {
    expect(emailAlertState([phone], false)).toBe("off");
    expect(emailAlertState([phone], true)).toBe("on");
    expect(emailAlertState([mac, tablet], false)).toBe("off");
    expect(emailAlertState([mac, tablet], true)).toBe("on");
  });
  it("is the same rule the alerts are sent by", () => {
    // notify.ts: emailToo = email_with_push || no phone or tablet; with no device at all email is the fallback.
    expect(read("src/lib/stock/notify.ts")).toContain("const emailToo = g.c.emailWithPush || !hasMobileDevice(devices);");
    expect(read("src/lib/account/emailAlerts.ts")).toContain("if (!hasMobileDevice(active)) return \"computer\";");
  });
});

describe("the switch", () => {
  const html = (state: State, l: keyof typeof CDICTS = "en") => { lang = l; return renderToStaticMarkup(createElement(EmailAlerts, { state, email: "member@example.com" })); };

  it("is off and can be turned on when a phone gets the alerts, with the invitation", () => {
    const out = html("off");
    expect(out).toContain('role="switch"');
    expect(out).toContain('aria-checked="false"');
    expect(out).not.toMatch(/<button[^>]*role="switch"[^>]*disabled/);
    expect(out).toContain("Want them in your inbox as well?");
    expect(out).toContain("member@example.com");
    expect(out).toContain('data-email-alerts="off"');
  });
  it("is on and can be turned off once the member switched it on", () => {
    const out = html("on");
    expect(out).toContain('aria-checked="true"');
    expect(out).not.toMatch(/<button[^>]*role="switch"[^>]*disabled/);
    expect(out).toContain("Every restock alert is also emailed to");
  });
  it("shows on, and is not the member's to turn off, while email is the only way or the computer's backup", () => {
    for (const state of ["only", "computer"] as const) {
      const out = html(state);
      expect(out, state).toContain('aria-checked="true"');
      expect(out, state).toMatch(/<button[^>]*role="switch"[^>]*disabled/);
      expect(out, state).toContain("member@example.com");
    }
    expect(html("only")).toContain("while no device has notifications on");
    expect(html("computer")).toContain("A computer only shows notifications while it&#x27;s awake");
  });
  it("never reads as something held back", () => {
    for (const l of Object.keys(CDICTS)) {
      const d = CDICTS[l as keyof typeof CDICTS].account.channels;
      for (const s of Object.values(d)) expect(s, l).not.toMatch(/\b(paused|won't|don't|not available|never)\b/i);
    }
  });
  it("is written in every language, with the address in each sentence that names it", () => {
    const en = CDICTS.en.account.channels;
    const langs = Object.keys(CDICTS) as (keyof typeof CDICTS)[];
    expect(langs.length).toBeGreaterThanOrEqual(14);
    for (const l of langs) {
      const d = CDICTS[l].account.channels;
      for (const k of ["offer", "on", "only", "computer"] as const) expect(d[k].match(/\{email\}/g)?.length, `${l} ${k}`).toBe(1);
      for (const k of ["title", "device", "email", "failed"] as const) { expect(d[k].length, `${l} ${k}`).toBeGreaterThan(1); expect(d[k], `${l} ${k}`).not.toContain("{"); }
      // English-speaking variants share the English text; every other language has its own.
      if (!String(l).startsWith("en")) for (const k of ["offer", "on", "only", "computer", "failed", "email"] as const) expect(d[k], `${l} ${k}`).not.toBe(en[k]);
      for (const state of ["off", "on", "only", "computer"] as const) {
        const out = html(state, l);
        expect(out, `${l} ${state}`).toContain("member@example.com");
        expect(out, `${l} ${state}`).not.toContain("{email}");
        expect(out, `${l} ${state}`).toContain(`aria-label="${d.email.replace(/&/g, "&amp;")}"`);
      }
    }
    lang = "en";
  });
});

describe("where it lives on the dashboard", () => {
  const card = read("src/components/push/PushSetup.tsx");
  const page = read("src/app/account/page.tsx");

  it("is the second part of the notifications row, under the device part", () => {
    expect(page).toContain("const mailState = emailAlertState(pushing, Boolean(row[0]?.emailWithPush));");
    expect(page).toContain('mailOn={mailState !== "off"} mail={<EmailAlerts state={mailState} email={u.email} />}');
    expect(card).toContain('{mail != null && <div className="mt-5 border-t border-line pt-4">{mail}</div>}');
    // The folded row says both: one pill for the devices, one for email, and the row's title names both.
    expect(card).toContain("title={title ?? (mail == null ? d.title : ch.title)}");
    expect(card).toContain("{mailOn ? d.pill.on : d.pill.ready}");
  });
  it("no longer has the card say that alerts don't go by email", () => {
    expect(card).not.toContain("onEmail");
    for (const l of readdirSync("src/lib/i18n/cdict")) {
      if (l.endsWith(".ts")) continue;
      expect(read(`src/lib/i18n/cdict/${l}/account.ts`), l).not.toMatch(/onEmail(Too)?:/);
    }
  });
});

describe.skipIf(!lite)("saving the choice, against a real database", () => {
  beforeAll(async () => {
    const dir = new URL("../drizzle/", import.meta.url);
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
      for (const stmt of readFileSync(new URL(f, dir), "utf8").split("--> statement-breakpoint")) if (stmt.trim()) await pg.exec(stmt);
    }
  });
  beforeEach(async () => {
    logOps.mockClear();
    await pg.exec("delete from users; insert into users (id, email) values ('m1','m1@example.com'), ('m2','m2@example.com');");
  });
  const flag = async (id: string) => (await pg.query<{ email_with_push: boolean }>(`select email_with_push from users where id = '${id}'`)).rows[0]?.email_with_push;

  it("is off for every account until its member switches it on", async () => {
    expect(await flag("m1")).toBe(false);
    expect(await flag("m2")).toBe(false);
  });
  it("turns on and off for that member only, and leaves a line each time it changes", async () => {
    expect(await setEmailAlerts("m1", true)).toBe(true);
    expect(await flag("m1")).toBe(true);
    expect(await flag("m2")).toBe(false);
    expect(logOps).toHaveBeenCalledTimes(1);
    expect(logOps).toHaveBeenLastCalledWith("web", "info", "email alerts turned on by the member", { userId: "m1" });
    expect(await setEmailAlerts("m1", false)).toBe(true);
    expect(await flag("m1")).toBe(false);
    expect(logOps).toHaveBeenLastCalledWith("web", "info", "email alerts turned off by the member", { userId: "m1" });
    expect(logOps).toHaveBeenCalledTimes(2);
  });
  it("leaves no line when nothing changed, and says so when the account does not exist", async () => {
    expect(await setEmailAlerts("m1", false)).toBe(true);
    expect(logOps).not.toHaveBeenCalled();
    expect(await setEmailAlerts("nobody", true)).toBe(false);
    expect(logOps).not.toHaveBeenCalled();
  });
});
