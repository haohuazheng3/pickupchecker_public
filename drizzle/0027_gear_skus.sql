-- 2026-12-06: Apple HomeView and Apple TV 4K are tracked at US stores (data/apple/gear.json, catalog-core GEAR).
-- skus is the admin's part list (scripts/seed.ts mirrors PART_INDEX into it); stock rows do not depend on it.
-- Idempotent: a part already there is left as it is.
INSERT INTO "skus" ("part_number", "sku", "model", "model_name", "storage", "color", "price_usd", "active") VALUES
  ('MDH14LL/A', 'MDH14', 'homeview', 'Apple HomeView', 'Tabletop', 'Silver', 299, true),
  ('MDH24LL/A', 'MDH24', 'homeview', 'Apple HomeView', 'Tabletop', 'Space Gray', 299, true),
  ('MDH34LL/A', 'MDH34', 'homeview', 'Apple HomeView', 'Tabletop', 'Starlight', 299, true),
  ('MDH44LL/A', 'MDH44', 'homeview', 'Apple HomeView', 'Tabletop', 'Rose Pink', 299, true),
  ('MDV64LL/A', 'MDV64', 'homeview', 'Apple HomeView', 'Wall-mounted', 'Silver', 299, true),
  ('MDV74LL/A', 'MDV74', 'homeview', 'Apple HomeView', 'Wall-mounted', 'Space Gray', 299, true),
  ('MLFF4LL/A', 'MLFF4', 'apple-tv-4k', 'Apple TV 4K', '128GB', 'Black', 299, true)
ON CONFLICT ("part_number") DO NOTHING;
