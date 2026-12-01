-- "Still in stock" reminders now run for the rest of the store's day (owner, 2026-11-25: 「很多门店都有货，但是并没有
-- 半个小时给我推送一次」; until then 2 hours). Every 15 s each poller asks for the alerts sent since the store's last
-- 9 PM (src/lib/stock/reminders.ts dueQuery). notifications had no index that leads with created_at: the 2-hour
-- version of that question already read the whole table (110,000 rows) each time.
CREATE INDEX IF NOT EXISTS notifications_at_idx ON notifications (created_at);
