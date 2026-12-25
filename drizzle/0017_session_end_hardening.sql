-- Session-end hardening: separate end OTP, payout hold + dispute flags.
-- Applied to Supabase (jk-sports); idempotent. Run before deploying the
-- session-end code that reads/writes these columns.

ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "end_otp_hash" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "end_otp" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "end_otp_expires_at" timestamp with time zone;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "ended_by" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "payout_hold" boolean NOT NULL DEFAULT false;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "dispute_flag" boolean NOT NULL DEFAULT false;

-- Held/disputed sessions are the admin review queue.
CREATE INDEX IF NOT EXISTS "bookings_payout_hold_idx" ON "bookings" ("payout_hold") WHERE "payout_hold" = true;
