"use client";
/**
 * Pricing-page CTA for a paid plan: starts checkout, sends a signed-out visitor to sign in first. A
 * subscriber's own plan is labelled; another plan opens the same review-and-confirm the dashboard uses
 * (today's charge or credit, the new monthly price) right under the button — nothing changes before Confirm.
 */
import { useApiError } from "@/components/i18n/useApiError";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { PLANS, comparePlans, isPaidPlan, type PaidPlanKey, type PlanKey } from "@/lib/plans";
import { fetchMe, forgetMe } from "@/lib/me";
import { track } from "@/lib/track";
import { ChangeConfirm } from "@/components/alerts/PlanPanel";
import { useLocale, useT } from "@/components/i18n/LangProvider";
import { fill } from "@/lib/i18n/format";
import { signInHome } from "@/lib/i18n/locales";
import { openAlertLightbox } from "@/lib/alertLightbox";

export function PlanButton({ plan, label, primary }: { plan: PaidPlanKey; label: string; primary?: boolean }) {
  const t = useT().alerts;
  const tErr = useApiError();
  // /pricing follows the person's language: signing in happens on that language's home ("/ja-jp?signin=1").
  const loc = useLocale();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [current, setCurrent] = useState<PlanKey | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [used, setUsed] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let gone = false;
    void fetchMe().then((me) => { if (!gone && me?.plan) { setCurrent(me.plan.key); setUsed(me.plan.used); setCancelled(Boolean(me.plan.cancelAtPeriodEnd)); } });
    return () => { gone = true; };
  }, [isLoaded, isSignedIn]);
  const subscribed = current != null && isPaidPlan(current);
  const go = async () => {
    setBusy(true); setErr(null);
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan }) });
      if (res.status === 401) { setBusy(false); openAlertLightbox(`${signInHome(loc.native ? loc : undefined)}?signin=1&next=${encodeURIComponent("/pricing")}`); return; }
      const j = (await res.json()) as { url?: string; changed?: boolean; error?: string };
      if (!res.ok || !j.url) throw new Error((j.error ? tErr(j.error) : undefined) ?? t.editor.checkoutUnavailable);
      track(j.changed ? "plan_changed" : "checkout_started", { plan });
      forgetMe();
      window.location.assign(j.url);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  if (current === plan || done) {
    // The way out next to it (2026-11-22): members looked for cancelling on this page, then wrote in.
    return (
      <>
        <a href="/account#plan" className="btn btn-ghost mt-6 w-full">{done ? fill(t.button.onPlan, { plan: PLANS[plan].name }) : t.button.yourPlan}</a>
        {!done && !cancelled && <a href="/account/cancel" className="mt-3 block text-center text-sm text-ink-2 underline decoration-ink-3/50 underline-offset-4 hover:text-ink" onClick={() => track("cancel_shortcut", { from: "pricing", plan })}>{t.plan.cancelSub}</a>}
      </>
    );
  }
  const up = subscribed && comparePlans(plan, current!) > 0;
  const text = subscribed ? fill(up ? t.plan.upgradeTo : t.plan.switchTo, { plan: PLANS[plan].name }) : label;
  return (
    <>
      <button type="button" className={`btn mt-6 w-full ${(subscribed ? up : primary) ? "btn-primary" : "btn-ghost"}`} disabled={busy} aria-expanded={subscribed ? reviewing : undefined}
        onClick={() => { if (subscribed) setReviewing((v) => !v); else void go(); }}>{busy && <span className="spinner" />}{text}</button>
      {subscribed && reviewing && <ChangeConfirm to={plan} used={used} onCancel={() => setReviewing(false)} onDone={() => { setReviewing(false); setDone(true); forgetMe(); router.refresh(); }} />}
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
    </>
  );
}
