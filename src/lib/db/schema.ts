/**
 * PickupChecker database schema (Postgres 17 on the poller host, Drizzle).
 *
 * Writes are idempotent everywhere (the poller and the site write concurrently, without transactions):
 * unique keys + ON CONFLICT, conditional UPDATEs, and "unknown ≠ unavailable" states.
 */
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  doublePrecision,
  bigserial,
  bigint,
  index,
  uniqueIndex,
  unique,
  primaryKey,
  date,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/* ------------------------------------------------------------------ platform */

export const users = pgTable("users", {
  id: text("id").primaryKey(), // Clerk user id
  email: text("email").notNull(),
  stripeCustomerId: text("stripe_customer_id"),
  createdAt: ts("created_at").notNull().defaultNow(),
  lastSeenAt: ts("last_seen_at"),
  /** When we last emailed "notifications stopped on your phone" (one email per 30 days, not per dead device). */
  pushStoppedNotifiedAt: ts("push_stopped_notified_at"),
  /** When we last emailed a member whose alerts go by email "turn on phone notifications" (at most every 14 days). */
  pushNudgeSentAt: ts("push_nudge_sent_at"),
  /** When we last sent the merged alert email of a member whose phones confirm no pushes (stock/quietPhoneMail.ts; migration 0024). */
  quietPhoneEmailAt: ts("quiet_phone_email_at"),
  /** The person's language version ("ja-jp", "de-ch"…; null = English): pushes, emails, Stripe and the dashboard follow it (docs/i18n.md §6). */
  locale: text("locale"),
  /** Email every alert even when a device gets the push (set by hand when a member asks for both; default off). */
  emailWithPush: boolean("email_with_push").notNull().default(false),
  /** The member's referral code (their link is /?ref=<code>); made the first time they open the referral box. */
  refCode: text("ref_code"),
  /** The member whose link this account was created from (lib/referral.ts), and when. */
  referredBy: text("referred_by"),
  referredAt: ts("referred_at"),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(), // Stripe subscription id
    userId: text("user_id").notNull().references(() => users.id),
    model: text("model").notNull().default("all"), // legacy per-model plans; "all" since the alert-count plans
    plan: text("plan").notNull().default("plus"), // the plan in force (paid for this period): plus | pro | max
    alertLimit: integer("alert_limit").notNull().default(10),
    status: text("status").notNull(), // active | trialing | past_due | canceled | incomplete | unpaid
    priceId: text("price_id"),
    currentPeriodEnd: ts("current_period_end"),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    /** A downgrade waiting for the next renewal: the plan it renews on (lower than `plan`, which is paid for this period). */
    nextPlan: text("next_plan"),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("subscriptions_user_idx").on(t.userId)],
);

/** One alert rule: a model with storage/color filters and a store set. */
export const watches = pgTable(
  "watches",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    subscriptionId: text("subscription_id").references(() => subscriptions.id),
    model: text("model").notNull(),
    // One rule = one store × one exact configuration (2026-10-30): each array holds exactly one value.
    // Rows written before that (several storages/colours, a ZIP radius, "all US") are inactive with
    // deactivated_reason = 'legacy_shape' and shown on the account page as "set this alert up again".
    storages: jsonb("storages").$type<string[]>().notNull().default([]),
    colors: jsonb("colors").$type<string[]>().notNull().default([]),
    storeNumbers: jsonb("store_numbers").$type<string[]>().notNull().default([]),
    zip: text("zip"),
    radiusMiles: integer("radius_miles"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    deactivatedReason: text("deactivated_reason"),
    active: boolean("active").notNull().default(true),
    paused: boolean("paused").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("watches_user_idx").on(t.userId), index("watches_model_idx").on(t.model)],
);

/**
 * Web Push subscriptions (one row per browser/installed app). Alerts go to every enabled device of
 * the watch's owner; a 404/410 from the push service disables the row instead of deleting it so the
 * account page can explain why a phone stopped receiving alerts.
 */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    platform: text("platform").notNull().default("unknown"), // ios | android | desktop | unknown
    standalone: boolean("standalone").notNull().default(false), // installed to the Home Screen
    userAgent: text("user_agent"),
    createdAt: ts("created_at").notNull().defaultNow(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    lastSentAt: ts("last_sent_at"),
    disabledAt: ts("disabled_at"),
    lastError: text("last_error"),
    /** Consecutive delivery failures that were not 404/410; reset on success, disabled at 5. */
    failCount: integer("fail_count").notNull().default(0),
    /** PushSubscription.expirationTime as reported by the browser (null = never). */
    expirationTime: ts("expiration_time"),
    /** base64url VAPID public key the browser subscribed with: a rotated key means re-subscribe. */
    appServerKey: text("app_server_key"),
    /** The last push this device confirmed receiving (sw.js receipt, migration 0017); lastSentAt only says the push service took it. */
    lastDeliveredAt: ts("last_delivered_at"),
    /** How this device is sent its pushes: 0 site default, 1 declarative, 2 declarative + receipt companion, 9 classic (lib/push/payload.ts pushModeFor; migration 0026). */
    pushMode: integer("push_mode").notNull().default(0),
  },
  (t) => [uniqueIndex("push_subscriptions_endpoint_idx").on(t.endpoint), index("push_subscriptions_user_idx").on(t.userId)],
);

export const stripeEvents = pgTable("stripe_events", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: ts("received_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ stock */

export const stores = pgTable(
  "stores",
  {
    storeNumber: text("store_number").primaryKey(), // "R032"
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    state: text("state").notNull(), // full name, e.g. "New York"; other countries: the region (= region)
    stateCode: text("state_code").notNull(), // "NY"; other countries: the region's short code, else its name
    postalCode: text("postal_code"),
    street: text("street"),
    phone: text("phone"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    timezone: text("timezone"), // IANA, from Apple's store page (written for non-US stores; US rows use the state table)
    hours: jsonb("hours").$type<{ days: string[]; opens: string | null; closes: string | null }[]>(),
    image: text("image"),
    url: text("url"),
    active: boolean("active").notNull().default(true),
    /** ISO 3166-1 alpha-2 ("US", "CA", "GB" …), as the data files and Apple use it (migration 0009). */
    country: text("country").notNull().default("US"),
    /** The level between country and city in Apple's store list (US: the state; province, prefecture …). */
    region: text("region"),
  },
  (t) => [index("stores_state_idx").on(t.stateCode), index("stores_country_idx").on(t.country)],
);

export const skus = pgTable("skus", {
  partNumber: text("part_number").primaryKey(), // "MJQ34LL/A" — one row per part number, every country
  sku: text("sku").notNull(), // "MJQ34"
  model: text("model").notNull(), // "18-pro"
  modelName: text("model_name").notNull(), // "iPhone 18 Pro"
  storage: text("storage").notNull(),
  color: text("color").notNull(),
  priceUsd: doublePrecision("price_usd"), // US parts only; other countries' prices live in the static catalogues
  active: boolean("active").notNull().default(true),
});

/** Current state per (store, sku). status: available | unavailable | unknown */
export const storeSkuStatus = pgTable(
  "store_sku_status",
  {
    storeNumber: text("store_number").notNull(),
    partNumber: text("part_number").notNull(),
    status: text("status").notNull().default("unknown"),
    quote: text("quote"), // Apple's pickupSearchQuote, e.g. "Available Today"
    since: ts("since"), // when the current status began
    lastCheckedAt: ts("last_checked_at"),
    lastChangedAt: ts("last_changed_at"),
    lastAvailableAt: ts("last_available_at"),
    // An observed change waiting for confirmation (stock/ingest.ts CONFIRM): one response never flips a status alone.
    pendingStatus: text("pending_status"),
    pendingSince: ts("pending_since"),
    pendingSeen: integer("pending_seen").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.storeNumber, t.partNumber] }),
    index("sss_part_status_idx").on(t.partNumber, t.status),
    // No index on last_available_at: it moves on most writes, which would keep them from being HOT (migration 0011).
  ],
);

/** Every transition. kind: restock (→available) | soldout (→unavailable) */
export const availabilityEvents = pgTable(
  "availability_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    storeNumber: text("store_number").notNull(),
    partNumber: text("part_number").notNull(),
    kind: text("kind").notNull(),
    quote: text("quote"),
    at: ts("at").notNull().defaultNow(),
    sweepId: text("sweep_id"),
    notifiedAt: ts("notified_at"),
    /** unknown → available: the first time we ever saw the pair, not a real restock (excluded from feeds/stats). */
    firstSeen: boolean("first_seen").notNull().default(false),
    /**
     * Sell-outs only: the last check that still saw the pair available (migration 0012). With the restock's `at` and
     * this event's `at` it bounds how long the restock lasted, to the spacing of two checks (5–15 s).
     */
    seenUntil: ts("seen_until"),
  },
  (t) => [index("events_at_idx").on(t.at), index("events_part_idx").on(t.partNumber, t.at), index("events_store_idx").on(t.storeNumber, t.at)],
);

/**
 * Restocks published by other trackers (migration 0010; scripts/import-restock-reports.ts). Not PickupChecker's
 * confirmed restocks: never counted, never in a feed or an alert — pages draw them as a separate, labelled series
 * (src/lib/restockReports.ts). source = the tracker's name ("DuoReady"); kind = snapshot | candidate, as published.
 */
export const restockReports = pgTable(
  "restock_reports",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    storeNumber: text("store_number").notNull(),
    partNumber: text("part_number").notNull(),
    at: ts("at").notNull(),
    source: text("source").notNull(),
    sourceUrl: text("source_url"),
    kind: text("kind").notNull(),
    importedAt: ts("imported_at").notNull().defaultNow(),
  },
  (t) => [unique("restock_reports_store_part_at_source_key").on(t.storeNumber, t.partNumber, t.at, t.source), index("restock_reports_store_idx").on(t.storeNumber, t.at)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    watchId: text("watch_id").notNull(),
    userId: text("user_id").notNull(),
    eventId: integer("event_id"),
    storeNumber: text("store_number").notNull(),
    partNumber: text("part_number").notNull(),
    channel: text("channel").notNull().default("email"), // email | push
    status: text("status").notNull(), // sent | failed | skipped
    providerId: text("provider_id"),
    error: text("error"),
    latencyMs: integer("latency_ms"),
    createdAt: ts("created_at").notNull().defaultNow(),
    /** Push only: when the first of the member's devices confirmed receiving it (sw.js receipt, migration 0017). */
    deliveredAt: ts("delivered_at"),
  },
  (t) => [
    index("notifications_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_dedupe_idx").on(t.watchId, t.eventId),
    // The reminders' "alerts sent since the store's day began", every 15 s (lib/stock/reminders.ts; migration 0023).
    index("notifications_at_idx").on(t.createdAt),
  ],
);


/**
 * Alerts pushed to phones that confirm nothing, waiting to be merged into one email (lib/stock/quietPhoneMail.ts,
 * migration 0025). `sentAt`: the email that carried the row; `closedAt` + `note`: settled without one.
 */
export const quietPhoneMail = pgTable(
  "quiet_phone_mail",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: text("user_id").notNull(),
    watchId: text("watch_id").notNull(),
    eventId: integer("event_id"),
    storeNumber: text("store_number").notNull(),
    partNumber: text("part_number").notNull(),
    quote: text("quote"),
    createdAt: ts("created_at").notNull().defaultNow(),
    sentAt: ts("sent_at"),
    closedAt: ts("closed_at"),
    note: text("note"),
  },
  (t) => [
    index("quiet_phone_mail_open_idx").on(t.userId, t.createdAt).where(sql`${t.sentAt} IS NULL AND ${t.closedAt} IS NULL`),
    index("quiet_phone_mail_sent_idx").on(t.userId, t.sentAt),
  ],
);

/** "Still in stock" pushes after an alert (lib/stock/reminders.ts, migration 0022): apart from the alert log. */
export const stockReminders = pgTable(
  "stock_reminders",
  {
    notificationId: bigint("notification_id", { mode: "number" }).notNull().references(() => notifications.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    userId: text("user_id").notNull(),
    status: text("status").notNull().default("sending"), // sending | sent | failed
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.notificationId, t.seq] }), index("stock_reminders_at_idx").on(t.createdAt)],
);

/* ------------------------------------------------------------------ poller observability */

/** One row per Apple request. */
export const pollLog = pgTable(
  "poll_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    at: ts("at").notNull().defaultNow(),
    sweepId: text("sweep_id"),
    egress: text("egress").notNull(), // ipv6:<addr> | vercel | cloudflare | local
    anchor: text("anchor").notNull(), // zip | store:R### (fast lane) | confirm:R### | <cc>:R### (other countries' sweep)
    batch: integer("batch").notNull(),
    httpStatus: integer("http_status"),
    ok: boolean("ok").notNull(),
    durationMs: integer("duration_ms"),
    bytes: integer("bytes"),
    storesSeen: integer("stores_seen"),
    error: text("error"),
    /** null = a US request; else the lower-case site code of the country asked ("uk"). Migration 0009. */
    country: text("country"),
  },
  // poll_log_ok_idx (ok, at) was dropped on 2026-11-16 (migration 0019): 938 MB on the 1 GB database host, scanned
  // ~1,000 times in two weeks, and nothing a visitor sees used it. Failure lookups use the partial index below (a few
  // hundred kB); window-long counts in the ops review read poll_hourly.
  (t) => [index("poll_log_at_idx").on(t.at), index("poll_log_failed_at_idx").on(t.at).where(sql`not ${t.ok}`)],
);

/** One row per sweep (a full pass over all anchors × batches). */
export const sweeps = pgTable(
  "sweeps",
  {
    id: text("id").primaryKey(),
    startedAt: ts("started_at").notNull(),
    finishedAt: ts("finished_at"),
    mode: text("mode").notNull(), // full | degraded (the US anchor sweep) | intl (other countries, per store)
    host: text("host").notNull(),
    requests: integer("requests").notNull().default(0),
    failures: integer("failures").notNull().default(0),
    storesCovered: integer("stores_covered").notNull().default(0),
    transitions: integer("transitions").notNull().default(0),
    durationMs: integer("duration_ms"),
  },
  (t) => [index("sweeps_started_idx").on(t.startedAt)],
);

/** Heartbeat + egress health, keyed by name. */
export const pollerState = pgTable("poller_state", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Error inbox: grouped by fingerprint. */
export const errorGroups = pgTable(
  "error_groups",
  {
    fingerprint: text("fingerprint").primaryKey(),
    source: text("source").notNull(), // web | poller | worker
    message: text("message").notNull(),
    sample: jsonb("sample").$type<Record<string, unknown>>(),
    count: integer("count").notNull().default(1),
    firstSeenAt: ts("first_seen_at").notNull().defaultNow(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    resolvedAt: ts("resolved_at"),
  },
  (t) => [index("error_groups_last_idx").on(t.lastSeenAt)],
);

/**
 * Operational events worth keeping (poller start/stop/mode switches, throttling, watchdog ticks,
 * admin logins, deploys). Low volume; the admin "Logs" page and the 24 h health strips read it.
 */
export const opsLog = pgTable(
  "ops_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    at: ts("at").notNull().defaultNow(),
    source: text("source").notNull(), // poller | web | cron | worker
    level: text("level").notNull().default("info"), // debug | info | warn | error
    message: text("message").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>(),
  },
  (t) => [index("ops_log_at_idx").on(t.at), index("ops_log_source_idx").on(t.source, t.at)],
);

export const contactMessages = pgTable("contact_messages", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  email: text("email").notNull(),
  subject: text("subject"),
  message: text("message").notNull(),
  ip: text("ip"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/** test@pickupchecker.com inbox (Cloudflare Email Routing → worker → /api/inbox/ingest). */
export const inboxMessages = pgTable(
  "inbox_messages",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    to: text("to").notNull(),
    from: text("from").notNull(),
    subject: text("subject"),
    text: text("text"),
    html: text("html"),
    headers: jsonb("headers").$type<Record<string, string>>(),
    auth: jsonb("auth").$type<{ spf?: string; dkim?: string; dmarc?: string }>(),
    receivedAt: ts("received_at").notNull().defaultNow(),
  },
  (t) => [index("inbox_received_idx").on(t.receivedAt)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: ts("reset_at").notNull(),
});

export const appState = pgTable("app_state", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/** Google Search Console search analytics, one row per day × query × page × device × country (pulled daily by /api/cron/gsc). */
export const gscDaily = pgTable(
  "gsc_daily",
  {
    date: date("date").notNull(),
    query: text("query").notNull(),
    page: text("page").notNull(),
    device: text("device").notNull(),
    country: text("country").notNull(),
    clicks: integer("clicks").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    ctr: doublePrecision("ctr").notNull().default(0),
    position: doublePrecision("position").notNull().default(0),
    fetchedAt: ts("fetched_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ name: "gsc_daily_pk", columns: [t.date, t.query, t.page, t.device, t.country] }), index("gsc_daily_page_idx").on(t.page, t.date), index("gsc_daily_query_idx").on(t.query, t.date)],
);

/* ------------------------------------------------------------------ referrals (lib/referral.ts, migration 0021) */

/** A member's request to be paid their cleared rewards; the owner sends the money by hand and marks it paid. */
export const referralPayouts = pgTable(
  "referral_payouts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: text("user_id").notNull(),
    amountCents: integer("amount_cents").notNull(),
    method: text("method").notNull(), // paypal | venmo | cashapp
    handle: text("handle").notNull(),
    status: text("status").notNull().default("requested"), // requested | paid | rejected
    requestedAt: ts("requested_at").notNull().defaultNow(),
    settledAt: ts("settled_at"),
    note: text("note"),
  },
  (t) => [index("referral_payouts_user_idx").on(t.userId)],
);

/** One row per paid invoice of a referred account inside its first 30 days: half of it is the referrer's. */
export const referralRewards = pgTable(
  "referral_rewards",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    referrerId: text("referrer_id").notNull(),
    referredId: text("referred_id").notNull(),
    invoiceId: text("invoice_id").notNull().unique(),
    amountPaidCents: integer("amount_paid_cents").notNull(),
    rewardCents: integer("reward_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    reason: text("reason").notNull(),
    paidAt: ts("paid_at").notNull(),
    availableAt: ts("available_at").notNull(),
    status: text("status").notNull().default("earned"), // earned | void | paid
    voidReason: text("void_reason"),
    flag: text("flag"),
    payoutId: bigint("payout_id", { mode: "number" }),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("referral_rewards_referrer_idx").on(t.referrerId), index("referral_rewards_referred_idx").on(t.referredId)],
);
