import { payBy, usd, type AdminPayout } from "@/lib/referral";
import { Table, isPast, timeAgo } from "@/components/admin/Bits";

const BTN = "rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-ink/6";

/**
 * Payout requests as the owner works through them: who asked, how much, where to send it and the two buttons
 * (plain forms to /api/admin/referrals). Shown on /admin/referrals (every request) and, for the ones still waiting,
 * at the top of /admin (owner, 2026-12-01). Nothing here moves money: the owner sends it by hand, then "Mark paid".
 */
export function PayoutTable({ payouts }: { payouts: AdminPayout[] }) {
  return (
    <Table head={["Requested", "Pay by", "Member", "Amount", "Send to", "Rewards", "Flags", "Status", ""]} rows={payouts.map((p) => {
      const open = p.status === "requested";
      const due = payBy(p.requestedAt);
      return [
        timeAgo(p.requestedAt),
        open ? <span key="d" className={`whitespace-nowrap ${isPast(due.getTime()) ? "font-semibold text-bad" : ""}`}>{due.toISOString().slice(0, 10)}{isPast(due.getTime()) ? " · overdue" : ""}</span> : "",
        p.email ?? p.userId, <b key="a">{usd(p.amountCents)}</b>,
        <span key="h"><span className="text-ink-3">{p.method}</span> <code className="select-all text-xs">{p.handle}</code></span>, p.rewards,
        p.flags ? <span key="f" className="text-warn">{p.flags}</span> : "",
        open ? <span key="s" className="text-warn">requested</span> : `${p.status}${p.settledAt ? ` · ${timeAgo(p.settledAt)}` : ""}${p.note ? ` · ${p.note}` : ""}`,
        open ? (
          <form key="b" method="post" action="/api/admin/referrals" className="flex flex-wrap items-center gap-1.5">
            <input type="hidden" name="id" value={p.id} />
            <input name="note" placeholder="note (optional)" className="w-32 rounded-lg border border-line bg-transparent px-2 py-1 text-xs" />
            <button name="action" value="paid" className={`${BTN} text-accent`}>Mark paid</button>
            <button name="action" value="rejected" className={`${BTN} text-bad`}>Reject</button>
          </form>
        ) : "",
      ];
    })} />
  );
}
