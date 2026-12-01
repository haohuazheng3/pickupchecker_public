import { REFERRAL, adminPayouts, adminReferralTotals, adminRewards, usd } from "@/lib/referral";
import { Table, timeAgo, Stat } from "@/components/admin/Bits";
import { Section } from "@/components/admin/Status";

/**
 * Referral rewards for the owner: payout requests to send by hand (then "Mark paid"), every reward with the account
 * it came from, and a way to void one. The rules are in lib/referral.ts; nothing here moves money.
 */
export default async function AdminReferrals() {
  const [totals, payouts, rewards] = await Promise.all([adminReferralTotals(), adminPayouts(), adminRewards()]);
  const open = payouts.filter((p) => p.status === "requested");
  const btn = "rounded-lg border border-line px-2.5 py-1 text-xs hover:bg-ink/6";
  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Referred accounts" value={totals.referred} sub="created through a member's link" />
        <Stat label="Rewards earned" value={usd(totals.earnedCents)} sub={`${Math.round(REFERRAL.share * 100)}% of first-${REFERRAL.windowDays}-day payments`} />
        <Stat label="Owed (not paid yet)" value={usd(totals.owedCents)} sub="cleared or still in the 14-day hold" />
        <Stat label="Requested" value={usd(totals.requestedCents)} sub={`${open.length} open request${open.length === 1 ? "" : "s"}`} tone={open.length ? "warn" : undefined} />
        <Stat label="Paid out" value={usd(totals.paidCents)} />
      </section>

      <Section title="Payout requests">
        <p className="mb-2 text-xs text-ink-3">Send the money yourself (PayPal, Venmo, Cash App), then press “Mark paid”. Look at the flags and at the rewards below first; “Reject” puts the rewards back to “ready” (void them one by one if they should not be paid at all).</p>
        <Table head={["Requested", "Member", "Amount", "Send to", "Rewards", "Flags", "Status", ""]} rows={payouts.map((p) => [
          timeAgo(p.requestedAt), p.email ?? p.userId, <b key="a">{usd(p.amountCents)}</b>, <span key="h"><span className="text-ink-3">{p.method}</span> <code className="text-xs">{p.handle}</code></span>, p.rewards,
          p.flags ? <span key="f" className="text-warn">{p.flags}</span> : "",
          p.status === "requested" ? <span key="s" className="text-warn">requested</span> : `${p.status}${p.settledAt ? ` · ${timeAgo(p.settledAt)}` : ""}${p.note ? ` · ${p.note}` : ""}`,
          p.status === "requested" ? (
            <form key="b" method="post" action="/api/admin/referrals" className="flex flex-wrap items-center gap-1.5">
              <input type="hidden" name="id" value={p.id} />
              <input name="note" placeholder="note (optional)" className="w-32 rounded-lg border border-line bg-transparent px-2 py-1 text-xs" />
              <button name="action" value="paid" className={`${btn} text-accent`}>Mark paid</button>
              <button name="action" value="rejected" className={`${btn} text-bad`}>Reject</button>
            </form>
          ) : "",
        ])} />
      </Section>

      <Section title="Rewards">
        <Table head={["Paid", "Referrer", "Referred account", "Their plan now", "They paid", "Reward", "State", "Flag", ""]} rows={rewards.map((r) => [
          timeAgo(r.paidAt), r.referrerEmail ?? "(deleted)",
          <span key="e">{r.referredEmail ?? "(deleted)"}{r.referredJoined ? <span className="text-ink-3"> · joined {timeAgo(r.referredJoined)}</span> : null}</span>,
          r.referredPlan ? `${r.referredPlan} · ${r.referredStatus ?? "?"}` : "no plan",
          `${usd(r.amountPaidCents)} · ${r.reason.replace("subscription_", "")}`, <b key="r">{usd(r.rewardCents)}</b>,
          r.status === "void" ? <span key="s" className="text-ink-3">void · {r.voidReason}</span> : r.status === "paid" ? "paid" : r.payoutId != null ? "in a request" : r.state === "available" ? "ready" : `clears ${r.availableAt.toISOString().slice(0, 10)}`,
          r.flag ? <span key="f" className="text-warn">{r.flag}</span> : "",
          r.status === "earned" ? (
            <form key="b" method="post" action="/api/admin/referrals" className="flex items-center gap-1.5">
              <input type="hidden" name="id" value={r.id} />
              <input name="note" placeholder="why" className="w-28 rounded-lg border border-line bg-transparent px-2 py-1 text-xs" />
              <button name="action" value="void" className={`${btn} text-bad`}>Void</button>
            </form>
          ) : "",
        ])} />
      </Section>
    </>
  );
}
