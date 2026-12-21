-- Booking consent audit enrichment + pending-application dedupe guard.
-- Applied to Supabase (jk-sports / ulkppopxilhyyydfdowz); idempotent.
-- Hand-written SQL in this repo (see 0014 precedent).
--
-- Bookings: record which Privacy Policy version was accepted plus the
-- IP/user-agent at checkout (mirrors the trainer agreement audit trail),
-- so consent can be proven per booking, not just timestamped.
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "terms_ip" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "terms_user_agent" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "privacy_version" text;

-- One pending trainer application per email (case-insensitive).
-- NOTE: creation fails if historical duplicates exist — check first with:
--   select lower(email), count(*) from trainer_applications
--   where status = 'applied' group by 1 having count(*) > 1;
CREATE UNIQUE INDEX IF NOT EXISTS "trainer_applications_pending_email_idx"
  ON "trainer_applications" (lower("email"))
  WHERE "status" = 'applied';
