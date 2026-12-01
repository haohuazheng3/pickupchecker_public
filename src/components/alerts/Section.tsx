"use client";
/**
 * The site's section block: a card whose header row (an icon, the title, a one-line summary, a chevron) folds the
 * body away. Everything on the dashboard and in the alert panels is one of these — no dialogs, no extra pages.
 * Another part of the page can open one and bring it into view: openSection("plan"); so does a link to #id.
 *
 * Sections that share a `group` are an accordion (owner, 2026-11-21: 「都要默认折叠，展开一个就自动关闭其他所有模块」):
 * opening one folds the others, so the dashboard is a short list of rows with at most one body on screen.
 */
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

const OPEN_REQUEST = "pc:open-section";
const OPENED = "pc:section-opened";

export function openSection(id: string) {
  window.dispatchEvent(new CustomEvent(OPEN_REQUEST, { detail: id }));
}

export function Section({ id, title, summary, badge, foot, defaultOpen = true, inner = false, onOpen, group, icon, status, summaryFolded = false, children }: {
  id: string; title: ReactNode; summary?: ReactNode; badge?: ReactNode; defaultOpen?: boolean;
  /** A line under the header, outside the fold, shown open or folded (the plan's "Cancel subscription"). */
  foot?: ReactNode;
  /** Told the first time the section is open (lazy bodies). */
  onOpen?: () => void;
  /** Nested in another card (the alert panels): a lighter frame. */
  inner?: boolean;
  /** Sections with the same group fold each other: one open at a time. */
  group?: string;
  /** A small picture before the title (the dashboard's rows). */
  icon?: ReactNode;
  /** A state pill that starts the summary line (the title keeps the first line to itself on a phone). */
  status?: ReactNode;
  /** The summary is the body's first sentence: show it on the folded row only, so it is not read twice. */
  summaryFolded?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  const root = useRef<HTMLElement>(null);
  // Why it was opened: by a tap ("near": scroll only if its header is hidden or its body runs off the screen once
  // the others have folded) or by a link or another part of the page ("start": always scroll to it).
  const reveal = useRef<"near" | "start" | null>(null);
  useEffect(() => { if (open) onOpen?.(); }, [open, onOpen]);

  const show = useCallback((how: "near" | "start") => {
    reveal.current = how;
    setOpen(true);
    if (group) window.dispatchEvent(new CustomEvent(OPENED, { detail: { group, id } }));
  }, [group, id]);

  // Arriving at /page#id, or following an in-page link to #id, opens that section ("See plans" → /account#plan).
  useEffect(() => {
    const fromHash = () => { if (window.location.hash === `#${id}`) show("start"); };
    const t = window.setTimeout(fromHash, 0);
    window.addEventListener("hashchange", fromHash);
    return () => { window.clearTimeout(t); window.removeEventListener("hashchange", fromHash); };
  }, [id, show]);
  useEffect(() => {
    const onRequest = (e: Event) => { if ((e as CustomEvent<string>).detail === id) show("start"); };
    const onOpened = (e: Event) => {
      const d = (e as CustomEvent<{ group: string; id: string }>).detail;
      if (group && d.group === group && d.id !== id) setOpen(false);
    };
    window.addEventListener(OPEN_REQUEST, onRequest);
    window.addEventListener(OPENED, onOpened);
    return () => { window.removeEventListener(OPEN_REQUEST, onRequest); window.removeEventListener(OPENED, onOpened); };
  }, [id, group, show]);
  // Once it is open and the others have folded (one commit: the taps' state changes are batched), is its header
  // still where the eye is? Measured here, not in a frame callback: a page in the background gets no frames.
  useEffect(() => {
    const how = reveal.current;
    if (!open || !how) return;
    reveal.current = null;
    const el = root.current;
    if (!el) return;
    // Under the page header, or running off the bottom of the screen: put its header at the top.
    const box = el.getBoundingClientRect();
    if (how === "start" || box.top < 96 || box.bottom > window.innerHeight) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);

  const pad = inner ? "px-4" : "px-4 sm:px-5";
  return (
    <section id={id} ref={root} data-open={open} className={`${inner ? "pane-2" : "pane"} scroll-mt-28 overflow-hidden`}>
      <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => (open ? setOpen(false) : show("near"))}
        className={`flex w-full items-center gap-3 py-3.5 text-start transition hover:bg-ink/[0.025] ${pad}`}>
        {icon != null && <span aria-hidden className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors ${open ? "bg-accent/15 text-accent" : "bg-ink/6 text-ink-2"}`}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2"><span className={inner ? "font-semibold" : "text-[1.0625rem] font-semibold leading-6"}>{title}</span>{badge}</span>
          {(status != null || (summary != null && !(summaryFolded && open))) && (
            <span className="mt-0.5 flex min-w-0 items-center gap-2 text-sm text-ink-3">
              {status != null && <span className="shrink-0">{status}</span>}
              {summary != null && !(summaryFolded && open) && <span className="min-w-0 truncate">{summary}</span>}
            </span>
          )}
        </span>
        <svg viewBox="0 0 20 20" className={`h-5 w-5 shrink-0 text-ink-3 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 7.5l5 5 5-5" /></svg>
      </button>
      {foot != null && <div className={`-mt-2 pb-3 ${inner ? "px-4" : icon != null ? "pe-4 ps-16 sm:ps-[4.25rem]" : pad}`}>{foot}</div>}
      <div id={bodyId} hidden={!open} className={`border-t border-line pt-4 ${inner ? "px-4 pb-4" : `${pad} pb-5`}`}>{children}</div>
    </section>
  );
}

/** A count chip for a section title. */
export function Count({ n }: { n: number }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${n > 0 ? "bg-accent/12 text-accent" : "bg-ink/6 text-ink-3"}`}>{n}</span>;
}
