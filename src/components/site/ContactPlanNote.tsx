"use client";
/**
 * Above the contact form, for a signed-in reader: a paying member gets the way out without writing in ("Cancel
 * subscription" → /account/cancel, the plan's cancel step), a cancelled one sees that it already is and until when,
 * and an account that never paid is told it may be the wrong address. Most cancel emails came from members who
 * scrolled the dashboard, then tapped Contact in the footer (FlowGlance replay, 2026-11-22). Signed out: nothing.
 */
import { useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { fetchMe, type Me } from "@/lib/me";
import { PLANS, isPaidPlan } from "@/lib/plans";
import { useLang, useT } from "@/components/i18n/LangProvider";
import { Rich } from "@/components/i18n/Rich";
import { day, fill } from "@/lib/i18n/format";
import { track } from "@/lib/track";
import { OtherEmailHint } from "@/components/account/OtherEmailHint";

export function ContactPlanNote() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const d = useT().alerts.plan;
  const lang = useLang();
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let gone = false;
    void fetchMe().then((m) => { if (!gone) setMe(m); });
    return () => { gone = true; };
  }, [isLoaded, isSignedIn]);
  if (!isSignedIn || !me?.signedIn || !me.plan) return null;
  const box = "not-prose my-5 rounded-2xl border border-line-2 p-4 text-sm";
  const { key, cancelAtPeriodEnd, endsAt } = me.plan;
  if (isPaidPlan(key)) {
    const plan = PLANS[key].name;
    const date = endsAt ? day(lang, endsAt, "UTC") : "";
    if (cancelAtPeriodEnd) return <div className={box}><Rich text={fill(d.cancelled, { plan })} vars={{ date: <b>{date}</b> }} /></div>;
    return (
      <div className={box}>
        <div>{fill(d.contactCancel, { plan, date })}</div>
        <a href="/account/cancel" className="btn btn-sm mt-3" style={{ background: "var(--bad)", color: "#fff", textDecoration: "none" }} onClick={() => track("cancel_shortcut", { from: "contact", plan: key })}>{d.cancelSub}</a>
      </div>
    );
  }
  const email = user?.primaryEmailAddress?.emailAddress;
  if (me.everPaid || !email) return null;
  return <div className={box}><OtherEmailHint email={email} className="" /></div>;
}
