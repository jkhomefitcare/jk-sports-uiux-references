-- Trainer profiles: photo, public listing flag, working hours, areas, payout UPI.
-- Applied to Supabase (jk-sports) via SQL editor; kept here for repo history.
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "photo" text;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "listed" boolean NOT NULL DEFAULT true;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "working_hours" text NOT NULL DEFAULT 'Mon-Sat 07:00-20:00';
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "areas" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "payout_upi" text;
