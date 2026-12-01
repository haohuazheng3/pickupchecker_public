import Link from "next/link";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { AdminTools } from "@/components/admin/AdminTools";
import { openPayoutCount } from "@/lib/referral";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ops", robots: { index: false, follow: false } };

const TABS: [string, string][] = [
  ["/admin", "Overview"], ["/admin/poller", "Poller"], ["/admin/stock", "Stock"], ["/admin/alerts", "Alerts"], ["/admin/users", "Users"], ["/admin/referrals", "Referrals"],
  ["/admin/errors", "Errors"], ["/admin/logs", "Logs"], ["/admin/inbox", "Inbox"], ["/admin/system", "System"],
];

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const who = await requireAdmin();
  const path = (await headers()).get("x-pathname") ?? "/admin";
  // Payout requests waiting for the owner: a number on the tab, whichever admin page is open. Never worth failing
  // the whole panel for (it is also how the owner looks at a database in trouble).
  const waiting = await openPayoutCount().catch(() => 0);
  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-5">
      <div className="pane flex flex-wrap items-center gap-2 px-3 py-2">
        <span className="eyebrow me-1 ps-1">Ops</span>
        <nav className="flex flex-wrap gap-1" aria-label="Admin sections">
          {TABS.map(([href, label]) => <Link key={href} href={href} className="chip px-3 py-1.5 text-xs" data-on={href === "/admin" ? path === "/admin" : path.startsWith(href)}>{label}{href === "/admin/referrals" && waiting > 0 && <b className="ms-1.5 text-warn" title={`${waiting} payout request${waiting === 1 ? "" : "s"} waiting`}>{waiting}</b>}</Link>)}
        </nav>
        <div className="ms-auto flex items-center gap-2">
          <AdminTools via={who.via} />
        </div>
      </div>
      <div className="mt-4 space-y-4">{children}</div>
      <p className="mt-6 text-center text-[11px] text-ink-3">Times are shown in your browser&apos;s zone · figures come straight from the database on every load</p>
    </div>
  );
}
