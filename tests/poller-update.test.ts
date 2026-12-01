/**
 * The host's update.sh (infra/linode/cloud-init.yaml): a release that leaves the dependencies alone restarts the
 * poller without npm ci, and an install runs at the lowest CPU weight (2026-11-22: a release halved the US checks
 * for 90 s during an Apple Somerset restock).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const yaml = readFileSync(new URL("../infra/linode/cloud-init.yaml", import.meta.url), "utf8");
const body = yaml.slice(yaml.indexOf("- path: /opt/pickupchecker/update.sh"), yaml.indexOf("- path: /opt/pickupchecker/autoupdate.sh"));
const functions = body.slice(body.indexOf("      background() {"), body.indexOf("      # The label the poller writes")).replace(/^ {6}/gm, "");

let app: string;
beforeEach(() => {
  app = mkdtempSync(path.join(tmpdir(), "poller-update-"));
  mkdirSync(path.join(app, "node_modules"));
});
afterEach(() => rmSync(app, { recursive: true, force: true }));

/** Runs install() with every host command stubbed; returns what it would have run. */
function release(lock: string, failInstall = false): { ok: boolean; calls: string } {
  const log = path.join(app, "calls");
  writeFileSync(log, "");
  const script = `set -euo pipefail
APP='${app}'
${functions.replaceAll("/usr/local/bin/node -v", "echo v24")}
git() { if [ "$1" = rev-parse ]; then echo pkg; echo '${lock}'; fi; }
systemd-run() {
  echo "run $*" >> '${log}'
  case "$*" in *"npm ci"*) rm -f "$APP/node_modules/.poller-deps"; ${failInstall ? "return 1" : "return 0"};; esac
}
systemctl() { echo "systemctl $*" >> '${log}'; }
install HEAD
`;
  let ok = true;
  try { execFileSync("bash", ["-c", script], { stdio: "pipe" }); } catch { ok = false; }
  return { ok, calls: readFileSync(log, "utf8") };
}

describe("update.sh install()", () => {
  it("installs the first time, at the lowest CPU weight, then restarts", () => {
    const r = release("lock-a");
    expect(r.ok).toBe(true);
    expect(r.calls).toMatch(/CPUWeight=1 .*npm ci/);
    expect(r.calls.trim().split("\n").at(-1)).toBe("systemctl restart pickupchecker-poller");
  });
  it("skips npm when the dependencies did not change, and still restarts", () => {
    release("lock-a");
    const r = release("lock-a");
    expect(r.ok).toBe(true);
    expect(r.calls).not.toMatch(/npm/);
    expect(r.calls).toMatch(/systemctl restart pickupchecker-poller/);
  });
  it("installs again when the lockfile changed", () => {
    release("lock-a");
    expect(release("lock-b").calls).toMatch(/npm ci/);
  });
  it("a failed install neither restarts the poller nor counts as installed", () => {
    release("lock-a");
    const failed = release("lock-b", true);
    expect(failed.ok).toBe(false);
    expect(failed.calls).not.toMatch(/systemctl restart/);
    expect(release("lock-a").calls).toMatch(/npm ci/);
  });
});
