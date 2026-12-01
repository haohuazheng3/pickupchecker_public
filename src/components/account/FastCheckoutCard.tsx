/**
 * The dashboard's "reserve it in 20 seconds" row (folded, like every module there): five numbered steps, two to four words each, so the push
 * leaves four taps; the guide and the member's own restock window one tap away. Lives next to "When your stores
 * restock"; the typical lifetime is the same US figure the guide quotes, so the two never disagree.
 */
import { PendingLink as Link } from "@/components/ui/PendingLink";
import { duoRestockTimes } from "@/lib/content/restockTimes";
import { SPEED } from "@/lib/plans";
import { Stat, StatGrid, StepStrip } from "@/components/ui/Viz";
import { t } from "@/lib/i18n/server";
import { Section } from "@/components/alerts/Section";
import { BoltIcon } from "./icons";
import { DASHBOARD_GROUP } from "@/lib/dashboard";

export async function FastCheckoutCard() {
  const d = t().account.fast, u = t().account.units;
  const times = await duoRestockTimes("us");
  const median = times.sellout?.medianSec ?? null;
  return (
    <Section id="fast-checkout" group={DASHBOARD_GROUP} icon={<BoltIcon />} title={d.title} summary={d.guide} defaultOpen={false}>
      <div className="mb-3 text-xs text-ink-3">{d.sub}</div>
      <StatGrid cols={3}>
        <Stat value={median ?? "~60"} unit={u.s} label={d.lasts} tone="warn" />
        <Stat value={SPEED.alertSec} unit={u.s} label={d.push} />
        <Stat value="4" unit={u.taps} label={d.tapsLeft} tone="accent" />
      </StatGrid>
      <StepStrip className="mt-3" steps={d.steps} />
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/how-to-grab-an-iphone-duo-restock" className="btn btn-primary btn-sm">{d.guide}</Link>
        <a href="#restock-times" className="btn btn-ghost btn-sm">{d.window}</a>
      </div>
    </Section>
  );
}
