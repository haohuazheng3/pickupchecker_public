-- How a device is sent its pushes (2026-12-03, src/lib/push/payload.ts pushModeFor):
--   0  the site's default (the classic way: our service worker turns the message into a banner);
--   1  declarative: iOS 18.4+ shows the banner by itself, without starting the Home Screen app;
--   2  declarative, with a quiet classic companion first whose only job is the delivery receipt;
--   9  classic, whatever the site's default becomes.
-- NOT NULL with a constant default is a catalog-only change on Postgres 11+ (no table rewrite).
ALTER TABLE "push_subscriptions" ADD COLUMN IF NOT EXISTS "push_mode" integer NOT NULL DEFAULT 0;
