-- Customer-visible arrival OTP: bookings previously stored only a hash of the
-- OTP (generated random, then discarded), so customers could never see the
-- code their trainer asked for. Store the plain 4-digit OTP alongside the hash
-- (hash is still what verification compares against) so the customer dashboard
-- and My Bookings can display it next to the arrival QR.
-- Applied to Supabase (jk-sports) on 2026-12-13 via MCP SQL; idempotent.

ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "otp" text;

-- Backfill: bookings created before this column existed have no plain OTP.
-- Their hash cannot be reversed, so clear it — verification falls back to the
-- plain column, and those bookings can still be started by QR scan.
UPDATE "bookings" SET "otp_hash" = NULL WHERE "otp" IS NULL AND "otp_hash" IS NOT NULL;
