-- Session completion + customer confirm + emergency cancel
-- Adds customer confirmation timestamp and cancel audit fields to bookings.
-- Applied to Supabase (jk-sports); idempotent.

ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "customer_confirmed_at" timestamp with time zone;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "cancel_reason" text;
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "cancelled_by" text;

-- Backfill: mark previously departed/completed bookings as not customer-confirmed
-- (column defaults to NULL, meaning not yet confirmed).
