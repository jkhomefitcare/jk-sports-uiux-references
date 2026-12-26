-- 0025_review_media_featured.sql
-- Add customer photo, video testimonial, featured flag, and display name to reviews.
-- Additive only — safe to run before deploying the code that reads new columns.

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS customer_image_url text;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS display_name text;

CREATE INDEX IF NOT EXISTS reviews_is_featured_idx ON reviews(is_featured);
