/**
 * sessionUser() right after "Delete account" (src/lib/account/delete.ts): the browser's session token lives up to a
 * minute longer than the Clerk user it names. Found in the local run of 2026-12-01: the dashboard re-rendered once
 * with such a token and currentUser() threw "Not Found" as a server error. It is a signed-out reader.
 */
import { describe, expect, it, vi } from "vitest";

let userId: string | null = "user_1";
let current: () => Promise<unknown> = async () => null;

vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId }), currentUser: () => current() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, delete: () => undefined }), headers: async () => ({ get: () => null }) }));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("redirect"); } }));
vi.mock("@/lib/db", async () => ({ db: () => { throw new Error("no database in this test"); }, schema: await vi.importActual("@/lib/db/schema") }));

const { sessionUser } = await import("@/lib/auth");

describe("sessionUser", () => {
  it("returns the signed-in member with a lower-case email", async () => {
    current = async () => ({ primaryEmailAddress: { emailAddress: "Someone@Example.com" }, publicMetadata: { asked: true } });
    expect(await sessionUser()).toEqual({ id: "user_1", email: "someone@example.com", meta: { asked: true } });
  });

  it("is signed out when Clerk no longer knows the user (the account was just deleted)", async () => {
    current = async () => { throw Object.assign(new Error("Not Found"), { status: 404, clerkError: true }); };
    expect(await sessionUser()).toBeNull();
  });

  it("still fails on any other Clerk error, so an outage is not mistaken for a sign-out", async () => {
    current = async () => { throw Object.assign(new Error("Too Many Requests"), { status: 429 }); };
    await expect(sessionUser()).rejects.toThrow("Too Many Requests");
  });

  it("asks Clerk nothing without a session", async () => {
    userId = null;
    current = async () => { throw new Error("must not be called"); };
    expect(await sessionUser()).toBeNull();
    userId = "user_1";
  });
});
