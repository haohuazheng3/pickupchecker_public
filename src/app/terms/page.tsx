import type { Metadata } from "next";
import { Page } from "@/components/site/Page";
export const metadata: Metadata = { title: "Terms of Service", description: "The terms for using PickupChecker: live stock data shown as is, alerts on paid plans, and what we can and cannot promise.", alternates: { canonical: "/terms" } };
export default function Terms() {
  return (
    <Page title="Terms of Service" lead="Last updated December 1, 2026.">
      <h2>The service</h2>
      <p>PickupChecker sends phone and email notifications about in-store pickup availability of selected iPhone models at Apple Stores in the United States, based on publicly displayed availability on apple.com. We don&apos;t sell devices, reserve them for you, or guarantee that a notification results in a purchase.</p>
      <h2>Accounts</h2>
      <p>You sign in with a one-time email code. Keep access to that mailbox secure; you are responsible for activity under your account.</p>
      <h2>Subscriptions</h2>
      <p>Browsing live stock, the map and the restock log is free. Alerts need a plan: Plus (US$5/month, 10 alerts), Pro (US$10/month, 20) or Max (US$20/month, 50), billed in advance by Stripe and renewing monthly until cancelled. Cancel anytime; alerts keep sending to the end of the paid period, then stop. An upgrade starts at once and is charged for the days left in the period; a downgrade starts at your next renewal, and the rest of the current period isn&apos;t refunded or credited. Refunds follow the <a href="/refunds">Refund Policy</a>: within 7 days of a payment, as long as no restock alert has reached you since. Prices may change with 30 days&apos; notice.</p>
      <h2 id="referrals">Referral rewards</h2>
      <p>A member who has had a plan can share a personal link. When a new customer creates an account through that link and pays for a plan, the member earns 50% of what that customer pays in the 30 days after their first payment: the first month, and the charge for an upgrade made in that time. Renewals and later months earn nothing, and a payment made with a 100% discount earns nothing.</p>
      <p>Only new customers count. You can&apos;t refer yourself or your own other accounts or mailboxes, and we may withhold rewards we believe come from fake, duplicate or self-made sign-ups, or from advertising that bids on the PickupChecker name. When you share your link, say that you may earn a reward. A reward clears 14 days after the payment it comes from and is cancelled if that payment is refunded or disputed. Once US$10 has cleared you can ask for a payout in US dollars to PayPal, Venmo or Cash App; we send payouts by hand, within 3 to 5 business days of your request. You are responsible for any tax on what you earn, and where the law requires it we may ask for tax details before paying. We can change or end the programme at any time; rewards that have already cleared stay payable.</p>
      <h2>Acceptable use</h2>
      <p>Personal, non-commercial use. No scraping, reselling of alerts, or automated accounts.</p>
      <h2>Availability and accuracy</h2>
      <p>Stock data comes from Apple and can be delayed, wrong or withdrawn. The service is provided &ldquo;as is&rdquo; without warranties; our liability is limited to the fees you paid in the last 3 months.</p>
      <h2>Changes and termination</h2>
      <p>We may update these terms or stop the service; material changes are announced by email. We may suspend accounts that break these terms.</p>
      <h2>Contact</h2>
      <p>hello@pickupchecker.com</p>
    </Page>
  );
}
