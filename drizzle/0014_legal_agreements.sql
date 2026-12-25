-- Legal documentation & digital acceptance audit trails
-- Trainer Partner & Non-Circumvention Agreement (trainers + applications)
-- and customer Terms/Privacy consent (bookings).
-- Applied to Supabase (jk-sports); idempotent.
-- NOTE: drizzle/meta journal stops at 0001, so migrations from 0002 onward
-- are hand-written SQL in this repo (see 0011/0012/0013 precedent).

ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "agreement_version" text;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "agreement_accepted_at" timestamp with time zone;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "agreement_accepted_ip" text;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "agreement_user_agent" text;

ALTER TABLE "trainer_applications" ADD COLUMN IF NOT EXISTS "agreement_version" text;
ALTER TABLE "trainer_applications" ADD COLUMN IF NOT EXISTS "agreement_accepted_at" timestamp with time zone;
ALTER TABLE "trainer_applications" ADD COLUMN IF NOT EXISTS "agreement_accepted_ip" text;
ALTER TABLE "trainer_applications" ADD COLUMN IF NOT EXISTS "agreement_user_agent" text;

ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "terms_version" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "terms_accepted_at" timestamp with time zone;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "privacy_consent_at" timestamp with time zone;

-- Backfill note: existing trainers have NULL agreement_accepted_at and are
-- gated in /trainer until they digitally sign the current agreement version
-- (POST /api/trainer/accept-agreement). Existing bookings predate checkout
-- consent and keep NULL terms_accepted_at.
