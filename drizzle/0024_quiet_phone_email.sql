-- When we last emailed a member an alert because none of their phones had confirmed a push in a week (2026-11-25):
-- at most one such email a day (src/lib/stock/notify.ts claimQuietPhoneEmail). Null: never.
-- A nullable column with no default is a catalog-only change (no table rewrite).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "quiet_phone_email_at" timestamp with time zone;
