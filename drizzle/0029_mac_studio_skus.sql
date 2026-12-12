-- 2026-12-12: Mac Studio is tracked in the US and in every other country (data/apple/gear.json, gear-intl.json;
-- catalog-core GEAR). Apple stocks two configurations for pickup, the same two everywhere: M5 Max (18-core CPU,
-- 32-core GPU, 36GB memory, 512GB storage) and M5 Ultra (30-core CPU, 64-core GPU, 96GB memory, 1TB storage), in
-- silver; the `storage` column holds the chip, the option a buyer picks first.
-- skus is the admin's part list, one row per part number (a part several countries share is one row; price_usd is
-- for US parts only, as scripts/seed.ts writes it). Stock rows do not depend on it. Idempotent.
INSERT INTO "skus" ("part_number", "sku", "model", "model_name", "storage", "color", "price_usd", "active") VALUES
  ('MHL64LL/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', 2499, true),
  ('MHL74LL/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', 5499, true),
  ('MHL64VC/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74VC/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64B/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74B/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64X/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74X/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64ZD/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74ZD/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64T/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74T/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64GR/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74GR/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64J/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74J/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64KH/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74KH/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64ZP/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74ZP/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64AB/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74AB/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64SM/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74SM/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64FS/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74FS/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64TA/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74TA/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64E/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74E/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true),
  ('MHL64TU/A', 'MHL64', 'mac-studio', 'Mac Studio', 'M5 Max', 'Silver', NULL, true),
  ('MHL74TU/A', 'MHL74', 'mac-studio', 'Mac Studio', 'M5 Ultra', 'Silver', NULL, true)
ON CONFLICT ("part_number") DO NOTHING;
