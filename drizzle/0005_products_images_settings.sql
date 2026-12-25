-- 0005: product image support + app settings (promo broadcast toggle)

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "image_url" text;

CREATE TABLE IF NOT EXISTS "app_settings" (
  "key" text PRIMARY KEY,
  "value" jsonb NOT NULL
);
