import { Suspense } from "react";
import { desc, eq, sql } from "drizzle-orm";
import { ensureUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { activeSubscriptionsFor } from "@/lib/billing";
import { effectivePlan, isPaidPlan, PAID_PLANS, PLANS } from "@/lib/plans";
import { STORE_INDEX, PART_INDEX, countryOfStore } from "@/lib/apple/catalog";
import { editorHomeCountry } from "@/lib/editorHome";
import { alertSetOf } from "@/lib/alertSet";
import { Identify } from "@/components/account/Identify";
import { SignOutButton } from "@/components/account/SignOutButton";
import { OtherEmailHint } from "@/components/account/OtherEmailHint";
import { DeviceList } from "@/components/account/DeviceList";
import { PushSetup } from "@/components/push/PushSetup";
import { EmailAlerts } from "@/components/account/EmailAlerts";
import { emailAlertState } from "@/lib/account/emailAlerts";
import { hasMobileDevice } from "@/lib/push/platform";
import { env } from "@/lib/env";
import { summarizeDevices } from "@/lib/devices";
import { endpointHash } from "@/lib/push/policy";
import { RestockTimes, RestockTimesSkeleton } from "@/components/account/RestockTimes";
import { FastCheckoutCard } from "@/components/account/FastCheckoutCard";
import { RefreshOnAlertsChange } from "@/components/account/RefreshOnAlertsChange";
import { LanguageSection } from "@/components/account/LanguageSection";
import { DeleteAccountSection } from "@/components/account/DeleteAccountSection";
import { AlertEditor } from "@/components/alerts/AlertEditor";
import { Section } from "@/components/alerts/Section";
import { CancelPlanLink, PlanPanel } from "@/components/alerts/PlanPanel";
import { HydrationProbe } from "@/components/account/HydrationProbe";
import { ReferralChip, type ReferralView } from "@/components/referral/ReferralChip";
import { REFERRAL, canRefer, referralSummary } from "@/lib/referral";
import { referralLink } from "@/lib/referralLink";
import { SourceSurvey } from "@/components/account/SourceSurvey";
import { CardIcon, InboxIcon } from "@/components/account/icons";
import { DASHBOARD_GROUP } from "@/lib/dashboard";
import { ASKED_META } from "@/lib/survey/sources";
import { buildPhoneCatalog, pickerStoresFor } from "@/components/alerts/catalog";
import type { CountryCode } from "@/lib/apple/countries";
import { pageLocale, requestLocale, setPageLocale, t } from "@/lib/i18n/server";
import { dict } from "@/lib/i18n/dict";
import { ago, day } from "@/lib/i18n/format";
import { appleStoreLabel, configLabel } from "@/lib/i18n/places";

export const dynamic = "force-dynamic";

/** What the referral box shows a member who has had a plan (null: no label). Half of each plan's price as the examples. */
async function referralView(userId: string, nativeId: string): Promise<ReferralView | null> {
  if (!(await canRefer(userId))) return null;
  const r = await referralSummary(userId);
  const half = (k: "plus" | "pro" | "max") => Math.floor(PLANS[k].priceUsd * 100 * REFERRAL.share);
  return {
    link: referralLink(env.siteUrl(), r.code, nativeId), signups: r.signups, paying: r.paying,
    pendingCents: r.totals.pendingCents, availableCents: r.totals.availableCents, paidCents: r.totals.paidCents,
    request: r.request, rewards: r.rewards, examples: { plus: half("plus"), pro: half("pro"), max: half("max") },
    minPayoutCents: REFERRAL.minPayoutCents, holdDays: REFERRAL.holdDays,
  };
}

export async function generateMetadata() {
  return { title: dict((await requestLocale()).lang).account.meta.title, robots: { index: false } };
}

/**
 * The dashboard, one page of folded rows (one accordion: opening a row folds the others): notifications and email, phones,
 * stores, plan, the checkout guide, restock patterns, alerts sent, language, delete account. Nothing opens a dialog or another page except Stripe's own checkout, and once
 * per account the one-tap "where did you hear about us" (SourceSurvey; answers go to Neon).
 * Written in the person's language whatever countries their stores are in; times in each store's own zone.
 */
export default async function Account() {
  setPageLocale(await requestLocale());
  const d = t().account;
  const lang = pageLocale().lang;
  const u = await ensureUser();
  if (!u) return null; // proxy redirects signed-out users
  const [watches, subs, sent, devices, [ever]] = await Promise.all([
    db().select().from(schema.watches).where(eq(schema.watches.userId, u.id)).orderBy(desc(schema.watches.createdAt)),
    activeSubscriptionsFor(u.id),
    db().select().from(schema.notifications).where(eq(schema.notifications.userId, u.id)).orderBy(desc(schema.notifications.createdAt)).limit(20),
    db().select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, u.id)).orderBy(desc(schema.pushSubscriptions.createdAt)),
    // Has this account ever had a subscription? Never: it may be the wrong address (OtherEmailHint under Plan).
    db().select({ n: sql<number>`count(*)::int` }).from(schema.subscriptions).where(eq(schema.subscriptions.userId, u.id)),
  ]);
  const row = await db().select().from(schema.users).where(eq(schema.users.id, u.id)).limit(1);
  // The referral label (owner 2026-11-21): for members who have had a plan. Never the reason the dashboard fails.
  const referral = await referralView(u.id, pageLocale().native ? pageLocale().id : "").catch(() => null);
  const { plan, sub } = effectivePlan(subs);
  const active = watches.filter((w) => w.active).length;
  const renews = sub?.currentPeriodEnd ? day(lang, sub.currentPeriodEnd, "UTC") : null;
  const deviceInfo = summarizeDevices(devices, lang);
  // The email part of the first row: on by the rule while no phone or tablet gets the alerts, the member's own
  // switch once one does (owner 2026-12-02; lib/account/emailAlerts.ts).
  const pushing = devices.filter((x) => !x.disabledAt);
  const mailState = emailAlertState(pushing, Boolean(row[0]?.emailWithPush));
  const fit = PAID_PLANS.find((k) => PLANS[k].limit >= active) ?? "max";
  // An account may watch stores in several countries: the picker opens on the country most of them are in,
  // and every chosen store keeps its name (grouped by country) whatever list is showing.
  const set = alertSetOf(watches);
  const chosen = pickerStoresFor(set.stores, lang);
  // With nothing active it no longer drops to the US: see editorHomeCountry (ops review 2026-11-11).
  const past = watches.filter((w) => !w.active).map((w) => countryOfStore(w.storeNumbers[0] ?? "")).filter((c): c is CountryCode => Boolean(c));
  const home = editorHomeCountry(chosen.map((s) => s.country), past, pageLocale().cc);
  return (
    <div id="account-root" className="mx-auto max-w-3xl space-y-2.5 px-4 pt-6">
      <HydrationProbe />
      <Identify userRef={u.id} email={u.email} />
      <RefreshOnAlertsChange />
      {env.surveyDatabaseUrl() && !u.meta[ASKED_META] && <SourceSurvey s={d.source} lang={lang} />}
      {referral && <ReferralChip s={d.referral} lang={lang} view={referral} />}
      <div className="flex items-center justify-between gap-3 pb-1 pt-1">
        <div className="min-w-0">
          <h1 className="display text-3xl sm:text-4xl">{d.title}</h1>
          <div className="mt-0.5 truncate text-sm text-ink-3" title={d.signedInAs(u.email)}>{u.email}</div>
        </div>
        <SignOutButton />
      </div>

      {/* Every module below is a folded row of one accordion (owner 2026-11-21): a title, one line, at most one open.
          Under the headline (phones × stores) comes first, as since 2026-11-05: are phone notifications on? Its
          pills say so, and whether email is, without opening anything. */}
      <AlertEditor variant="page" catalog={buildPhoneCatalog(home, lang)} known={chosen} account={{ set, plan: { key: plan.key, limit: plan.limit, used: active } }}
        lead={(
          <PushSetup row vapidPublicKey={env.vapidPublicKey()} account={deviceInfo} hasPhone={hasMobileDevice(pushing)}
            mailOn={mailState !== "off"} mail={<EmailAlerts state={mailState} email={u.email} />}
            renewing={plan.key !== "free" && sub?.currentPeriodEnd && !sub.cancelAtPeriodEnd ? { plan: PLANS[plan.key].name, renewsAt: sub.currentPeriodEnd.toISOString() } : null}>
            {devices.length > 0 && (
              <DeviceList devices={devices.map((x) => ({ id: x.id, hash: endpointHash(x.endpoint), platform: x.platform, standalone: x.standalone, added: ago(lang, x.createdAt), lastAlert: x.lastSentAt ? ago(lang, x.lastSentAt) : null, disabledAt: x.disabledAt?.toISOString() ?? null, lastError: x.lastError }))} />
            )}
          </PushSetup>
        )} />

      <Section id="plan" group={DASHBOARD_GROUP} icon={<CardIcon />} title={d.plan.title} defaultOpen={false}
        foot={plan.key !== "free" ? (!sub?.cancelAtPeriodEnd ? <CancelPlanLink /> : undefined) : (ever?.n ?? 0) === 0 ? <OtherEmailHint email={u.email} /> : undefined}
        summary={plan.key === "free" ? d.plan.none : `${PLANS[plan.key].name}${renews ? (sub?.cancelAtPeriodEnd ? d.plan.ends(renews) : d.plan.renews(renews)) : ""}`}>
        <PlanPanel recommend={plan.key === "free" ? fit : active > plan.limit ? PAID_PLANS.find((k) => PLANS[k].limit >= active) ?? "max" : null}
          plan={{ key: plan.key, limit: plan.limit, used: active, renewsAt: sub?.currentPeriodEnd?.toISOString() ?? null, cancelAtPeriodEnd: Boolean(sub?.cancelAtPeriodEnd), status: sub?.status ?? null, hasCustomer: Boolean(row[0]?.stripeCustomerId), nextPlan: isPaidPlan(sub?.nextPlan) && sub?.nextPlan !== plan.key ? sub.nextPlan : null }} />
      </Section>

      {/* What to do before the next alert, so the push leaves four taps; the guide and the window below. */}
      <FastCheckoutCard />

      {/* Streams in after the rest: thirty days of events for every store the user watches. */}
      <Suspense fallback={active ? <RestockTimesSkeleton /> : null}>
        <RestockTimes watches={watches} />
      </Suspense>

      <Section id="sent" group={DASHBOARD_GROUP} icon={<InboxIcon />} title={d.sent.title} defaultOpen={false} summary={sent.length ? d.sent.last(ago(lang, sent[0].createdAt)) : d.sent.none}>
        {sent.length === 0 ? <p className="text-sm text-ink-3">{d.sent.empty}</p> : (
          <ul className="divide-y divide-line text-sm">
            {sent.map((n) => {
              const item = PART_INDEX.get(n.partNumber); const store = STORE_INDEX.get(n.storeNumber);
              // English as always; another language: Apple's own colour and store names in it.
              const what = item ? (lang === "en" ? `${item.model} ${item.storage} ${item.color}` : `${item.model} ${configLabel(item, lang)}`) : n.partNumber;
              const where = store && lang !== "en" ? appleStoreLabel(store, lang) : `Apple ${store?.name ?? n.storeNumber}`;
              return <li key={n.id} className="flex justify-between gap-3 py-2"><span>{what} · {where}</span><span className="shrink-0 text-ink-3">{n.channel === "push" ? d.sent.channel.push : d.sent.channel.email} · {d.sent.status[n.status === "sent" && n.deliveredAt ? "delivered" : n.status] ?? n.status} · {ago(lang, n.createdAt)}</span></li>;
            })}
          </ul>
        )}
      </Section>

      <LanguageSection saved={row[0]?.locale ?? null} />

      {/* The last row: the member deletes the account themselves (owner 2026-12-01). A running plan ends with it;
          referral money not paid out yet is given up, and the row says so before the button. */}
      <DeleteAccountSection email={u.email}
        plan={plan.key !== "free" && sub ? { name: PLANS[plan.key].name, endsAt: sub.currentPeriodEnd?.toISOString() ?? null, ending: Boolean(sub.cancelAtPeriodEnd) } : null}
        rewardsCents={referral ? referral.pendingCents + referral.availableCents + (referral.request?.amountCents ?? 0) : 0} />
    </div>
  );
}
