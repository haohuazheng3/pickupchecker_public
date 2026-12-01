"use client";
/**
 * The dashboard's last row: "Delete account" (owner 2026-12-01: every member can delete their own account, which
 * until then took an email to us). Two steps, like "Cancel subscription": the row says what goes and what a running
 * plan loses, the first button asks, the second deletes (POST /api/me/delete). Afterwards this browser stops
 * receiving pushes and is signed out to the home page.
 */
import { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Section } from "@/components/alerts/Section";
import { TrashIcon } from "./icons";
import { DASHBOARD_GROUP } from "@/lib/dashboard";
import { useAppLocale, useLang, useT } from "@/components/i18n/LangProvider";
import { day as dayIn, fill } from "@/lib/i18n/format";
import { signInHome } from "@/lib/i18n/locales";
import { forgetMe } from "@/lib/me";
import { track } from "@/lib/track";

/** `plan`: the paid plan running now (deleting ends it); `ending`: it is already cancelled and paid until `endsAt`. */
export interface DeletePlan { name: string; endsAt: string | null; ending: boolean }

/** Stop pushes to this browser: the server rows are gone, the browser's own subscription would otherwise linger. */
async function dropPush(): Promise<void> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    await sub?.unsubscribe();
  } catch { /* no service worker, or not allowed: nothing to stop */ }
}

export function DeleteAccountSection({ email, plan, rewardsCents }: { email: string; plan: DeletePlan | null; rewardsCents: number }) {
  const d = useT().account.del;
  const lang = useLang();
  const { signOut } = useClerk();
  const home = signInHome(useAppLocale() ?? undefined);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const confirm = async () => {
    setBusy(true); setError(false);
    try {
      const r = await fetch("/api/me/delete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ confirm: true }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean };
      if (!r.ok || !j.ok) throw new Error("not deleted");
    } catch { setError(true); setBusy(false); return; }
    track("account_deleted", { plan: plan ? plan.name : "none" });
    forgetMe();
    await dropPush();
    // The sign-in account no longer exists, so Clerk may refuse the sign-out call: leave for the home page either way.
    try { await signOut({ redirectUrl: home }); } catch { window.location.assign(home); }
  };
  const until = plan?.endsAt ? (lang === "en" ? new Date(plan.endsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : dayIn(lang, plan.endsAt, "UTC")) : null;
  return (
    <Section id="delete-account" group={DASHBOARD_GROUP} icon={<TrashIcon />} title={d.title} summary={d.summary} defaultOpen={false}>
      <p className="text-sm text-ink-2">{d.lead}</p>
      {plan && <p className="mt-2 text-sm font-medium text-ink">{plan.ending && until ? fill(d.planEnding, { plan: plan.name, date: until }) : fill(d.plan, { plan: plan.name })}</p>}
      {rewardsCents > 0 && <p className="mt-2 text-sm text-ink-2">{fill(d.rewards, { amount: `$${(rewardsCents / 100).toFixed(2)}` })}</p>}
      <p className="mt-2 text-xs text-ink-3">{d.kept}</p>
      {!asking ? (
        <button type="button" className="btn btn-ghost btn-sm mt-4" style={{ color: "var(--bad)" }} onClick={() => setAsking(true)}>{d.start}</button>
      ) : (
        <div className="mt-4 rounded-2xl border border-line-2 p-4" role="group" aria-label={d.title}>
          <div className="break-words font-semibold">{fill(d.confirmQ, { email })}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm" style={{ background: "var(--bad)", color: "#fff" }} disabled={busy} aria-busy={busy} onClick={() => void confirm()}>
              {busy && <span className="spinner" />}{d.confirm}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => { setAsking(false); setError(false); }}>{d.keep}</button>
          </div>
          {error && <p role="alert" className="mt-3 text-sm text-bad">{d.failed}</p>}
        </div>
      )}
    </Section>
  );
}
