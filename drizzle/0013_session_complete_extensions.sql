-- Session completion extensions
-- Adds follow-up scheduling, no-show, refund-flag, and customer per-item verification fields.
-- Applied to Supabase (jk-sports); idempotent.

ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "follow_up_at" timestamp with time zone;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "follow_up_done" boolean NOT NULL DEFAULT false;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "no_show" boolean NOT NULL DEFAULT false;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "refund_flag" boolean NOT NULL DEFAULT false;

-- Create an index for the admin follow-ups queue.
CREATE INDEX IF NOT EXISTS "bookings_follow_up_idx" ON "bookings" ("follow_up_at") WHERE "follow_up_done" = false;
