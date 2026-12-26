-- 0023: Trainer interest in open booking requests (admin decides assignment).
-- Additive only. Trainers see privacy-limited open requests and tap
-- "I'm available"; the owner then assigns one interested trainer (or any
-- eligible trainer directly). No existing rows are changed.

CREATE TABLE IF NOT EXISTS booking_interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  trainer_id UUID NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'interested',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  decided_by TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS booking_interests_booking_trainer_unique
  ON booking_interests (booking_id, trainer_id);
CREATE INDEX IF NOT EXISTS booking_interests_booking_status_idx
  ON booking_interests (booking_id, status);
CREATE INDEX IF NOT EXISTS booking_interests_trainer_created_idx
  ON booking_interests (trainer_id, created_at);
