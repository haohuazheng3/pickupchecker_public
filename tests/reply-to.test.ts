/**
 * A member who answers one of our emails reaches the support mailbox (owner 2026-12-02: 「主站也加」). Every email to a
 * member goes out from alerts@, an address that receives nothing: until this date a reply to an alert email came back
 * undeliverable (550, checked with a test message). Replies now go to contact@, which Cloudflare Email Routing
 * forwards to the support mailbox, as hello@ (the address the pages give) does.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";

const sent: Record<string, unknown>[] = [];
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: async (m: Record<string, unknown>) => { sent.push(m); return { data: { id: "re_test" }, error: null }; } };
  },
}));
process.env.RESEND_API_KEY = "re_test_key";

const { sendAlertEmail, sendPlainEmail, SUPPORT_REPLY_TO } = await import("@/lib/mail/resend");
const { PART_INDEX, STORE_INDEX } = await import("@/lib/apple/catalog");

describe("replies to our emails", () => {
  beforeEach(() => { sent.length = 0; });

  it("go to contact@", async () => {
    expect(SUPPORT_REPLY_TO).toBe("contact@pickupchecker.com");
    expect((await import("@/lib/mail/cancelled")).SUPPORT_REPLY_TO).toBe(SUPPORT_REPLY_TO);
  });

  it("from an alert email", async () => {
    const lines = [{ item: PART_INDEX.get("MJQ34LL/A")!, store: STORE_INDEX.get("R032")!, quote: "Available Today" }];
    expect(await sendAlertEmail("member@example.com", lines, "w1")).toBe("re_test");
    expect(sent).toHaveLength(1);
    expect(sent[0].replyTo).toBe("contact@pickupchecker.com");
    expect(String(sent[0].from)).toContain("alerts@pickupchecker.com");
    expect(sent[0].to).toBe("member@example.com");
  });

  it("from the other emails a member gets: notifications stopped, turn notifications on, plan ended, account deleted", () => {
    const push = readFileSync("src/lib/push/server.ts", "utf8");
    expect(push).toContain("await sendPlainEmail(email, T.subject, text, SUPPORT_REPLY_TO);");
    expect(push).toContain("await sendPlainEmail(email, subject, text, SUPPORT_REPLY_TO);");
    expect(push).not.toMatch(/sendPlainEmail\(email, [^)]*text\);/);
    expect(readFileSync("src/lib/mail/cancelled.ts", "utf8")).toContain("return sendPlainEmail(email, subject, text, SUPPORT_REPLY_TO);");
    expect(readFileSync("src/lib/mail/deleted.ts", "utf8")).toContain("return sendPlainEmail(email, subject, text, SUPPORT_REPLY_TO);");
  });

  it("but a note to the owner carries the writer's address, or none", async () => {
    await sendPlainEmail("owner@example.com", "s", "t");
    expect("replyTo" in sent[0]).toBe(false);
    await sendPlainEmail("owner@example.com", "s", "t", "writer@example.com");
    expect(sent[1].replyTo).toBe("writer@example.com");
  });
});
