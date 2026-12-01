-- Referral rewards (owner, 2026-11-21: 「根据这个refer链接注册并且购买了订阅的用户，用户可以获得该用户的首次订阅费用的50%现金返还」).
-- A member shares /?ref=<code>; an account created from that link is theirs (users.referred_by). Half of what that
-- account pays in its first 30 days is the referrer's, payable 14 days after each payment, by hand (PayPal, Venmo,
-- Cash App). The ledger keeps user ids as text without foreign keys so it survives an account's deletion.
ALTER TABLE users ADD COLUMN IF NOT EXISTS ref_code text;
CREATE UNIQUE INDEX IF NOT EXISTS users_ref_code_idx ON users (ref_code) WHERE ref_code IS NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_at timestamptz;
CREATE INDEX IF NOT EXISTS users_referred_by_idx ON users (referred_by) WHERE referred_by IS NOT NULL;

CREATE TABLE IF NOT EXISTS referral_payouts (
  id bigserial PRIMARY KEY,
  user_id text NOT NULL,
  amount_cents integer NOT NULL,
  method text NOT NULL,          -- paypal | venmo | cashapp
  handle text NOT NULL,          -- PayPal email, @venmo, $cashtag
  status text NOT NULL DEFAULT 'requested', -- requested | paid | rejected
  requested_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  note text
);
CREATE INDEX IF NOT EXISTS referral_payouts_user_idx ON referral_payouts (user_id);
-- One open request per member: a second click cannot ask for the same money twice.
CREATE UNIQUE INDEX IF NOT EXISTS referral_payouts_one_open_idx ON referral_payouts (user_id) WHERE status = 'requested';

CREATE TABLE IF NOT EXISTS referral_rewards (
  id bigserial PRIMARY KEY,
  referrer_id text NOT NULL,
  referred_id text NOT NULL,
  invoice_id text NOT NULL UNIQUE,   -- one reward per paid invoice, however often Stripe repeats the event
  amount_paid_cents integer NOT NULL,
  reward_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'usd',
  reason text NOT NULL,              -- Stripe's billing_reason: subscription_create | subscription_update
  paid_at timestamptz NOT NULL,
  available_at timestamptz NOT NULL, -- paid_at + 14 days
  status text NOT NULL DEFAULT 'earned', -- earned | void | paid
  void_reason text,
  flag text,                         -- something for the owner to look at before paying (refund after payout, plan ended early)
  payout_id bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS referral_rewards_referrer_idx ON referral_rewards (referrer_id);
CREATE INDEX IF NOT EXISTS referral_rewards_referred_idx ON referral_rewards (referred_id);
CREATE INDEX IF NOT EXISTS referral_rewards_payout_idx ON referral_rewards (payout_id) WHERE payout_id IS NOT NULL;
