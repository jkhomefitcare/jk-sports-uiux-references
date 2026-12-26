-- 0023_service_category_offer.sql
-- Admin-controlled catalogue fields: every service carries its public
-- category (drives the /services filter pills) and an "offer" flag
-- (renders an Offer badge). `active` remains the Show-on-website toggle.
-- Additive only — safe to run before or after deploying the code that
-- reads the new columns. Run manually against Supabase (SQL editor/psql).

ALTER TABLE services ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Therapy';
ALTER TABLE services ADD COLUMN IF NOT EXISTS is_offer boolean NOT NULL DEFAULT false;

-- Backfill the 8 seeded services from their static catalogue categories.
UPDATE services SET category = 'Massage' WHERE slug IN ('home-massage', 'sports-massage');
UPDATE services SET category = 'Rehab' WHERE slug IN ('physiotherapy', 'rehab-program', 'hospital-care');
UPDATE services SET category = 'Fitness' WHERE slug IN ('sports-training', 'strength-conditioning');
UPDATE services SET category = 'Therapy' WHERE slug = 'steam-sauna';
