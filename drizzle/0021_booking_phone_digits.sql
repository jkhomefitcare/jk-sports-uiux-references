-- 0021: Add normalized customer_phone_digits column to bookings for fast public lookup
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS customer_phone_digits TEXT;

-- Backfill existing rows: keep only digits, last 10
UPDATE bookings
SET customer_phone_digits = regexp_replace(customer_phone, '\D', '', 'g')
WHERE customer_phone_digits IS NULL;

-- Trim to last 10 digits (consistent with lookup normalization)
UPDATE bookings
SET customer_phone_digits = right(customer_phone_digits, 10)
WHERE customer_phone_digits IS NOT NULL AND length(customer_phone_digits) > 10;

CREATE INDEX IF NOT EXISTS bookings_customer_phone_digits_idx ON bookings(customer_phone_digits);
