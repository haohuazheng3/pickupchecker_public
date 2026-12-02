"use client";
/**
 * The email half of the dashboard's "Notifications & email" row (owner 2026-12-02: 「用户可以手动将这个邮件提醒开启」,
 * shown as something extra a member can have, never as something held back). One switch: on, every restock alert is
 * also emailed (users.email_with_push, POST /api/me/email-alerts). While no phone or tablet gets the alerts, email is
 * how they arrive at all, so the switch shows on and is not the member's to turn off (lib/account/emailAlerts.ts).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/i18n/LangProvider";
import { B } from "@/components/push/PushSetup";
import { track } from "@/lib/track";
import type { EmailAlertState } from "@/lib/account/emailAlerts";
import { MailIcon } from "./icons";

export function EmailAlerts({ state, email }: { state: EmailAlertState; email: string }) {
  const t = useT().account;
  const d = t.channels;
  const router = useRouter();
  // The tap shows at once; `from` is the server's answer it was made against, so a fresh one replaces it.
  const [tapped, setTapped] = useState<{ from: EmailAlertState; on: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const locked = state === "only" || state === "computer";
  const on = locked || (tapped && tapped.from === state ? tapped.on : state === "on");
  const toggle = async () => {
    if (locked || busy) return;
    const next = !on;
    setTapped({ from: state, on: next }); setBusy(true); setError(false);
    try {
      const r = await fetch("/api/me/email-alerts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ on: next }) });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean };
      if (!r.ok || !j.ok) throw new Error("not saved");
      track("email_alerts", { on: next });
      router.refresh();
    } catch { setTapped(null); setError(true); }
    setBusy(false);
  };
  const text = state === "only" ? d.only : state === "computer" ? d.computer : on ? d.on : d.offer;
  return (
    <div data-email-alerts={on ? "on" : "off"}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold">
          <span aria-hidden className="text-ink-2"><MailIcon /></span>
          {d.email}
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${on ? "bg-accent/15 text-accent" : "bg-ink/6 text-ink-2"}`}>{on ? t.push.pill.on : t.push.pill.ready}</span>
        </h3>
        <button type="button" role="switch" aria-checked={on} aria-label={d.email} aria-busy={busy} disabled={locked || busy} onClick={() => void toggle()}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-ink/20"} ${locked ? "opacity-60" : ""}`}>
          <span aria-hidden className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "start-[1.375rem]" : "start-0.5"}`} />
        </button>
      </div>
      <p className="mt-1.5 max-w-xl text-sm text-ink-2"><B text={text} vars={{ email: <bdi className="break-words font-medium text-ink">{email}</bdi> }} /></p>
      {error && <p role="alert" className="mt-2 text-sm text-bad">{d.failed}</p>}
    </div>
  );
}
