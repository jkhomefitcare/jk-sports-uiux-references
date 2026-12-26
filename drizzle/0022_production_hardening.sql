-- 0022_production_hardening.sql
-- Additive, non-destructive production hardening. Run manually against
-- Supabase (SQL editor / psql) BEFORE relying on the new enum labels in
-- code; the app degrades gracefully to legacy labels until this is applied.
-- Do NOT wrap in BEGIN/COMMIT: ALTER TYPE ... ADD VALUE cannot run inside a
-- transaction block on older Postgres, and new labels are usable only after
-- this script completes.

-- 1) Backup of the services catalogue before schema edits (point-in-time copy).
CREATE TABLE IF NOT EXISTS services_backup_20261226 AS SELECT * FROM services;

-- 2) WhatsApp bookings await owner verification instead of auto-confirming.
ALTER TYPE booking_status ADD VALUE IF NOT EXISTS 'pending_verification';

-- 3) Trainer-recorded cash/UPI collections await owner verification.
ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'pending_owner_verification';

-- 4) Services audit/normalization timestamp (reused `active` convention unchanged).
ALTER TABLE services ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 5) Atomic booking-number sequence (code still allocates under an advisory
--    lock + UNIQUE constraint, so this is belt-and-braces for future use).
CREATE SEQUENCE IF NOT EXISTS booking_no_seq START 1001;
SELECT setval('booking_no_seq',
  GREATEST(1001,
    (SELECT COALESCE(MAX(CAST(REGEXP_REPLACE(booking_no, '^JK-', '') AS int)), 1000) + 1
     FROM bookings WHERE booking_no ~ '^JK-[0-9]+$')),
  false);
