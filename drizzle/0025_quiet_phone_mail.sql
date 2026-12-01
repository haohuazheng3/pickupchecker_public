-- Alerts that were pushed to phones which confirm nothing, waiting to be merged into one email (2026-11-25,
-- src/lib/stock/quietPhoneMail.ts). sent_at: the email that carried the row; closed_at + note: settled without one
-- (no new store, sold out again, a phone confirmed, plan ending, daily ceiling, send failed). Rows go after 14 days.
CREATE TABLE IF NOT EXISTS "quiet_phone_mail" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"watch_id" text NOT NULL,
	"event_id" integer,
	"store_number" text NOT NULL,
	"part_number" text NOT NULL,
	"quote" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"note" text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quiet_phone_mail_open_idx" ON "quiet_phone_mail" ("user_id","created_at") WHERE "sent_at" IS NULL AND "closed_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "quiet_phone_mail_sent_idx" ON "quiet_phone_mail" ("user_id","sent_at");
