"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { platformLabel, type Platform } from "@/lib/push/platform";
import { currentSubscription, turnOffPush, PUSH_CHANGED } from "@/lib/push/client";
import { endpointHash } from "@/lib/push/policy";
import { useT } from "@/components/i18n/LangProvider";
import { fill } from "@/lib/i18n/format";

/**
 * `added` / `lastAlert` arrive formatted ("3h ago"): computed here they would drift from the server render and fail hydration.
 * `hash`: the tail of the row's push endpoint (policy.ts endpointHash), by which this browser recognises its own row.
 */
export interface DeviceView { id: string; hash: string; platform: string; standalone: boolean; added: string; lastAlert: string | null; disabledAt: string | null; lastError: string | null }

/** Every browser / Home Screen app that registered for notifications on this account. */
export function DeviceList({ devices }: { devices: DeviceView[] }) {
  const d = useT().account.devices;
  const router = useRouter();
  const [removed, setRemoved] = useState<string[]>([]); // over the server's list, which a refresh replaces
  const items = devices.filter((d) => !removed.includes(d.id));
  const [busy, setBusy] = useState<string | null>(null);
  // Which row is the browser or app being used right now: several "iPhone · Home Screen app" rows look the same.
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => {
    let gone = false;
    void currentSubscription().then((sub) => { if (!gone) setHere(sub ? endpointHash(sub.endpoint) : null); });
    return () => { gone = true; };
  }, [devices]);
  const remove = async (x: DeviceView) => {
    setBusy(x.id);
    try {
      await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: x.id }) });
      setRemoved((r) => [...r, x.id]);
      // This device's own row: removing it is "Turn off" here. Without it the card went on saying "On", with no button
      // to turn notifications on again, and the next visit registered the device anew (owner 2026-11-25).
      if (here && x.hash === here) await turnOffPush();
      window.dispatchEvent(new Event(PUSH_CHANGED)); // the card re-reads this device's state
      router.refresh(); // and the page its summary of the account's devices ("Alerts go to your …")
    } finally { setBusy(null); }
  };
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-ink/3 text-sm">
      {items.map((x) => (
        <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <span>
            <span className="font-medium">{d.platforms[x.platform] ?? platformLabel(x.platform as Platform)}</span>
            <span className="text-ink-3">{fill(d.meta, { kind: x.standalone ? d.homeScreenApp : d.browser, added: x.added })}{x.lastAlert ? fill(d.lastAlert, { when: x.lastAlert }) : ""}</span>
            {here && x.hash === here && <span className="ms-2 rounded-full bg-ink/6 px-2 py-0.5 text-xs text-ink-2">{d.thisDevice}</span>}
            {x.disabledAt && <span className="ms-2 rounded-full bg-bad/15 px-2 py-0.5 text-xs text-bad">{d.stopped}</span>}
          </span>
          <button type="button" className="text-ink-3 hover:text-ink" disabled={busy === x.id} onClick={() => void remove(x)}>{d.remove}</button>
        </li>
      ))}
    </ul>
  );
}
