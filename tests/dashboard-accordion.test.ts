import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DASHBOARD_GROUP } from "@/lib/dashboard";

/**
 * The dashboard is one accordion (owner, 2026-11-21: 「dashboard的所有模块比如phone，store，教程等等，都要默认折叠，
 * 展开一个就自动关闭其他所有模块」): every module is a folded row that shares one group, so at most one body is open.
 * A module added later as a plain card would break that quietly; these checks name every module.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("the dashboard's modules", () => {
  const rows: [string, string, string][] = [
    ["notifications", "src/components/push/PushSetup.tsx", '<Section id="notifications" group={DASHBOARD_GROUP}'],
    ["plan", "src/app/account/page.tsx", '<Section id="plan" group={DASHBOARD_GROUP}'],
    ["sent", "src/app/account/page.tsx", '<Section id="sent" group={DASHBOARD_GROUP}'],
    ["fast-checkout", "src/components/account/FastCheckoutCard.tsx", '<Section id="fast-checkout" group={DASHBOARD_GROUP}'],
    ["restock-times", "src/components/account/RestockTimes.tsx", '<Section id="restock-times" group={DASHBOARD_GROUP}'],
    ["sellout-times", "src/components/account/RestockTimes.tsx", '<Section id="sellout-times" group={DASHBOARD_GROUP}'],
    ["restock-timeline", "src/components/account/RestockTimeline.tsx", '<Section id="restock-timeline" group={DASHBOARD_GROUP}'],
    ["language", "src/components/account/LanguageSection.tsx", '<Section id="language" group={DASHBOARD_GROUP}'],
    ["delete-account", "src/components/account/DeleteAccountSection.tsx", '<Section id="delete-account" group={DASHBOARD_GROUP}'],
  ];

  it("are rows of one group, each folded until asked for, each with a picture", () => {
    expect(DASHBOARD_GROUP).toBe("account");
    for (const [id, file, open] of rows) {
      const src = read(file);
      const at = src.indexOf(open);
      expect(at, `${id} in ${file}`).toBeGreaterThan(-1);
      const tag = src.slice(at, src.indexOf(">\n", at) + 1);
      expect(tag, id).toContain("defaultOpen={false}");
      expect(tag, id).toMatch(/icon=\{<\w+Icon \/>\}/);
    }
  });

  it("fold the phones and stores lists too, on the dashboard only", () => {
    const editor = read("src/components/alerts/AlertEditor.tsx");
    for (const id of ["phones", "stores"]) {
      const m = editor.match(new RegExp(`<Section id=\\{inner \\? "alert-${id}" : "${id}"\\}[^\\n]*`));
      expect(m, id).not.toBeNull();
      // Panels on other pages (inner) keep their lists open and stand alone; the dashboard's are in the group.
      expect(m![0], id).toContain("group={inner ? undefined : DASHBOARD_GROUP}");
      expect(m![0], id).toContain("defaultOpen={inner}");
    }
  });

  it("leave no module on the page as an always-open card", () => {
    const page = read("src/app/account/page.tsx");
    const body = page.slice(page.indexOf('<div id="account-root"'));
    // Everything after the title is the editor (headline + rows), a Section, or a component that renders rows.
    expect(body).not.toMatch(/<section className="pane/);
    expect(body).toContain("<PushSetup row ");
    for (const f of ["src/components/account/FastCheckoutCard.tsx", "src/components/account/RestockTimeline.tsx"]) expect(read(f), f).not.toMatch(/<section className="pane p-5/);
    // The restock modules' only plain cards are the loading placeholders (folded rows themselves).
    expect(read("src/components/account/RestockTimes.tsx").match(/<section /g)?.length).toBe(1);
  });
});

describe("the accordion itself", () => {
  const section = read("src/components/alerts/Section.tsx");

  it("folds the others of its group when one opens, and only then", () => {
    expect(section).toContain('if (group) window.dispatchEvent(new CustomEvent(OPENED, { detail: { group, id } }));');
    expect(section).toContain("if (group && d.group === group && d.id !== id) setOpen(false);");
    // A tap toggles; opening goes through show(), which tells the group.
    expect(section).toContain('onClick={() => (open ? setOpen(false) : show("near"))}');
  });

  it("opens from a link to #id and from openSection(id), and brings its header into view", () => {
    expect(section).toContain('window.addEventListener("hashchange", fromHash)');
    expect(section).toContain("if ((e as CustomEvent<string>).detail === id) show(\"start\");");
    expect(section).toContain('el.scrollIntoView({ behavior: "smooth", block: "start" })');
    // Measured in the effect, not in a frame callback (a page in the background gets no frames).
    expect(section).not.toContain("requestAnimationFrame");
  });
});

describe("a page left open gets the new version", () => {
  it("asks which deployment is live and reloads once, only when nothing would be lost", () => {
    const watch = read("src/components/site/VersionWatch.tsx");
    // The id is handed over by the server: Next.js removes <html data-dpl-id> after the page starts, so reading
    // the DOM gives "" and the check would never run (found in Chrome on production, 2026-11-21).
    expect(watch).not.toContain("dataset.dplId");
    expect(watch).toContain("const mine = id;");
    expect(watch).toContain('fetch("/api/version", { cache: "no-store" })');
    expect(watch).toContain('document.querySelector("dialog[open]")');
    expect(watch).toContain("if (sessionStorage.getItem(DONE_KEY) === live) return;");
    expect(watch.match(/window\.location\.reload\(\)/g)?.length).toBe(1);
    expect(read("src/app/layout.tsx")).toContain('<VersionWatch id={process.env.SITE_BUILD ?? ""} />');
    // Asked soon after the app comes back, and every few minutes while it stays open (owner 2026-12-02).
    expect(watch).toContain("const AWAY_MS = 20_000;");
    expect(watch).toContain("const EVERY_MS = 5 * 60_000;");
  });

  it("answers with the build's own id, from the CDN", async () => {
    const route = read("src/app/api/version/route.ts");
    expect(route).toContain('export const dynamic = "force-static";');
    const { GET } = await import("@/app/api/version/route");
    process.env.SITE_BUILD = "0123abc";
    expect(await GET().json()).toEqual({ id: "0123abc" });
    delete process.env.SITE_BUILD;
    expect(await GET().json()).toEqual({ id: "" });
  });

  it("has an id however the site was built: the commit, not Vercel's deployment id", () => {
    // A build made in GitHub Actions has no VERCEL_DEPLOYMENT_ID: /api/version answered {"id":""} on production
    // from 2026-12-01 and no open page (the Home Screen app) noticed a new version until this was found on 12-02.
    const config = read("next.config.ts");
    expect(config).toContain('return process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "";');
    expect(config).toContain("SITE_BUILD: siteBuild()");
    for (const f of ["src/app/layout.tsx", "src/app/api/version/route.ts"]) expect(read(f), f).not.toMatch(/process\.env\.VERCEL_DEPLOYMENT_ID/);
  });
});
