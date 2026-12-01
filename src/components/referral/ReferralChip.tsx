"use client";
/**
 * The dashboard's referral label and its box (owner, 2026-11-21: 「在 Dashboard 上面的一个小标签…比较显眼…正中间…
 * 点击了之后才会有一个灯箱」). The label sits centred above everything else; the box (a native <dialog>, a bottom
 * sheet on phones like the alert one) holds the member's link, what it has earned and, once $10 has cleared, the
 * payout request. Rules and numbers come from lib/referral.ts through the page; nothing here decides money.
 */
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { LANG_TAG, fill } from "@/lib/i18n/format";
import type { Lang } from "@/lib/i18n/locales";
import type { ReferralStrings } from "@/lib/referralLink";
import { track } from "@/lib/track";

/** What the page hands over (lib/referral.ts ReferralSummary, with money already counted in cents). */
export interface ReferralView {
  link: string;
  signups: number;
  paying: number;
  pendingCents: number;
  availableCents: number;
  paidCents: number;
  request: { amountCents: number; method: Method; handle: string; requestedAt: string } | null;
  rewards: { cents: number; state: "pending" | "available" | "requested" | "paid" | "void"; paidAt: string; availableAt: string }[];
  /** Half of each plan's monthly price, the least a payout can be, and the days a reward takes to clear. */
  examples: { plus: number; pro: number; max: number };
  minPayoutCents: number;
  holdDays: number;
}
type Method = "paypal" | "venmo" | "cashapp";
const METHODS: { id: Method; name: string }[] = [{ id: "paypal", name: "PayPal" }, { id: "venmo", name: "Venmo" }, { id: "cashapp", name: "Cash App" }];
const usd = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

export function ReferralChip({ s, lang, view }: { s: ReferralStrings; lang: Lang; view: ReferralView }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [method, setMethod] = useState<Method>("paypal");
  const [handle, setHandle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const day = useCallback((iso: string) => new Intl.DateTimeFormat(LANG_TAG[lang], { month: "short", day: "numeric" }).format(new Date(iso)), [lang]);
  const methodName = (m: Method) => METHODS.find((x) => x.id === m)!.name;
  // Inside an Arabic sentence a dollar amount or a handle is its own left-to-right island: without it the bidi
  // rules move the sign to the other side of the number ("17.50$"). Other languages get the plain string.
  const ltr = (v: string) => (lang === "ar" ? `\u2066${v}\u2069` : v);
  const money = (cents: number) => ltr(usd(cents));
  // The share sheet exists on phones only: decided when the box opens, so the server and the browser render the same.
  const [canShare, setCanShare] = useState(false);

  const open = () => {
    const dlg = ref.current;
    if (!dlg || dlg.open) return;
    document.documentElement.classList.add("dialog-open");
    setCanShare(typeof navigator.share === "function");
    dlg.showModal();
    track("referral_opened");
  };
  const close = () => ref.current?.close();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(view.link);
    } catch {
      // No clipboard permission (an in-app browser): select the field so one long-press copies it.
      const el = document.getElementById("referral-link") as HTMLInputElement | null;
      el?.focus(); el?.select();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
    track("referral_link_copied");
  };
  const share = async () => {
    try { await navigator.share({ text: s.shareText, url: view.link }); track("referral_link_shared"); } catch { /* closed the sheet */ }
  };
  const request = async () => {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const r = await fetch("/api/referral/payout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ method, handle }) });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (r.ok && j?.ok) {
        track("referral_payout_requested", { method });
        router.refresh();
      } else {
        const e = j?.error;
        setError(e === "handle" ? fill(s.payout.errHandle, { method: methodName(method) }) : e === "minimum" ? fill(s.payout.errMinimum, { min: money(view.minPayoutCents) }) : e === "open" ? s.payout.errOpen : s.payout.errGeneric);
      }
    } catch {
      setError(s.payout.errGeneric);
    } finally {
      setBusy(false);
    }
  };

  const ready = view.availableCents >= view.minPayoutCents && !view.request;
  const hint = method === "paypal" ? s.payout.paypalHint : method === "venmo" ? s.payout.venmoHint : s.payout.cashappHint;
  const fold = "group rounded-2xl border border-line";
  const foldHead = "flex cursor-pointer list-none items-center justify-between gap-3 px-3.5 py-2.5 text-sm font-medium text-ink-2 hover:text-ink [&::-webkit-details-marker]:hidden";
  const chevron = <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 7.5 5 5 5-5" /></svg>;
  return (
    <>
      {/* The label: the logo's green, centred above everything else; what it means is inside the box. */}
      <div className="flex justify-center">
        <button type="button" onClick={open} className="refer-pill" data-referral-chip aria-haspopup="dialog">
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z" />
          </svg>
          <span className="min-w-0">{s.chip}</span>
          {view.availableCents > 0 && <span className="refer-pill-badge">{fill(s.chipReady, { amount: money(view.availableCents) })}</span>}
        </button>
      </div>

      <dialog ref={ref} className="alert-dialog referral-dialog" aria-labelledby="referral-title" onClose={() => document.documentElement.classList.remove("dialog-open")}
        onClick={(e) => { if (e.target === ref.current) close(); }}>
        <div className="relative px-4 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
          <button type="button" onClick={close} aria-label={s.close}
            className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full text-ink-2 transition hover:bg-ink/8 hover:text-ink sm:end-4 sm:top-4">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
          <h2 id="referral-title" className="display pe-10 text-xl sm:text-2xl">{s.title}</h2>
          <p className="mt-1.5 text-sm text-ink-2">{fill(s.lead, { plus: money(view.examples.plus), pro: money(view.examples.pro), max: money(view.examples.max) })}</p>

          <div className="mt-4 flex gap-2">
            <input id="referral-link" readOnly value={view.link} dir="ltr" aria-label={s.linkLabel} onFocus={(e) => e.currentTarget.select()} className="input min-w-0 flex-1 font-mono text-sm" />
            <button type="button" onClick={copy} className="btn btn-primary shrink-0" aria-live="polite">{copied ? s.copied : s.copy}</button>
            {canShare && <button type="button" onClick={share} className="btn btn-ghost shrink-0">{s.share}</button>}
          </div>

          {/* Four numbers; what has been paid out already is one quiet line under them. */}
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([[s.stats.signups, String(view.signups), false], [s.stats.paying, String(view.paying), false], [s.stats.pending, usd(view.pendingCents), false], [s.stats.available, usd(view.availableCents), view.availableCents > 0]] as const).map(([label, value, on]) => (
              <div key={label} className={`flex flex-col justify-between rounded-[var(--radius-3)] border px-3 py-2.5 ${on ? "border-accent/40 bg-accent/10" : "border-line bg-[var(--fill-1)]"}`}>
                <dt className="text-xs text-ink-3">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums" dir="ltr">{value}</dd>
              </div>
            ))}
          </dl>
          {view.paidCents > 0 && <p className="mt-2 text-xs text-ink-3">{s.stats.paidOut} · <span dir="ltr" className="tabular-nums">{usd(view.paidCents)}</span></p>}

          <section className="mt-4">
            {view.request ? (
              <p className="text-sm text-ink-2">{fill(s.payout.requested, { amount: money(view.request.amountCents), date: day(view.request.requestedAt), method: methodName(view.request.method), handle: ltr(view.request.handle) })}</p>
            ) : !ready ? (
              <p className="text-sm text-ink-3">{fill(s.payout.below, { min: money(view.minPayoutCents) })}</p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); void request(); }}>
                <h3 className="eyebrow">{s.payout.title}</h3>
                <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={s.payout.method}>
                  {METHODS.map((m) => (
                    <button key={m.id} type="button" role="radio" aria-checked={method === m.id} data-on={method === m.id} onClick={() => { setMethod(m.id); setError(null); }} className="chip chip-sm px-3.5 py-2">{m.name}</button>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input value={handle} onChange={(e) => { setHandle(e.target.value); setError(null); }} placeholder={hint} aria-label={hint} dir="ltr" maxLength={120}
                    inputMode={method === "paypal" ? "email" : "text"} autoComplete="off" autoCapitalize="none" spellCheck={false} className="input min-w-0 flex-1" />
                  <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !handle.trim()}>{busy ? s.payout.sending : fill(s.payout.request, { amount: money(view.availableCents) })}</button>
                </div>
                {method !== "paypal" && <p className="mt-2 text-xs text-ink-3">{s.payout.usOnly}</p>}
                {error && <p className="mt-2 text-sm text-bad" role="alert">{error}</p>}
              </form>
            )}
          </section>

          {/* The rest is one tap away: each reward, and the rules. */}
          <div className="mt-4 space-y-2">
            {view.rewards.length > 0 && (
              <details className={fold}>
                <summary className={foldHead}><span>{s.history} <span className="ms-1 rounded-full bg-ink/6 px-2 py-0.5 text-xs tabular-nums text-ink-3">{view.rewards.length}</span></span>{chevron}</summary>
                <ul className="divide-y divide-line border-t border-line px-3.5 text-sm">
                  {view.rewards.map((r, i) => (
                    <li key={i} className={`flex justify-between gap-3 py-2 ${r.state === "void" ? "text-ink-3 line-through" : ""}`}>
                      <span className="tabular-nums" dir="ltr">{usd(r.cents)} · {day(r.paidAt)}</span>
                      <span className="text-ink-3">{r.state === "pending" ? fill(s.state.pending, { date: day(r.availableAt) }) : s.state[r.state]}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <details className={fold}>
              <summary className={foldHead}><span>{s.rulesTitle}</span>{chevron}</summary>
              <div className="border-t border-line px-3.5 py-3">
                <ul className="list-disc space-y-1 ps-5 text-sm text-ink-2">
                  {s.rules.map((r) => <li key={r}>{r}</li>)}
                  <li>{fill(s.pendingNote, { days: view.holdDays })}</li>
                </ul>
                <p className="mt-2 text-sm"><Link href="/terms#referrals" className="underline decoration-line-2 hover:text-ink">{s.terms}</Link></p>
              </div>
            </details>
          </div>
        </div>
      </dialog>
    </>
  );
}
