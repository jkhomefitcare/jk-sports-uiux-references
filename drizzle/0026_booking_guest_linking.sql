-- Link guest bookings to Clerk accounts after sign-up.
-- Adds clerkUserId (filled post-sign-up), guestId (set at booking time for
-- account-less bookings), isGuest flag, and email for matching.

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS clerk_user_id text;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS guest_id text;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS is_guest boolean NOT NULL DEFAULT true;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS email text;

CREATE INDEX IF NOT EXISTS bookings_clerk_user_id_idx ON bookings (clerk_user_id);
CREATE INDEX IF NOT EXISTS bookings_guest_id_idx ON bookings (guest_id);
CREATE INDEX IF NOT EXISTS bookings_email_idx ON bookings (email);

-- Backfill: any booking that already has a customerId is considered
-- "linked" (not a pure guest booking). Leave is_guest = true only where
-- customerId is null and no clerk_user_id exists.
UPDATE bookings
SET is_guest = false
WHERE customer_id IS NOT NULL;
