-- Consolidated database setup/update (applied to Supabase project
-- ulkppopxilhyyydfdowz on 2026-12-13 via SQL/MCP; idempotent — safe to re-run
-- on a fresh database after 0000–0007).
--
-- 1) Trainer profiles (photo + listing + hours + areas + payout + commission
--    + credentials), application referral code, admin audit log.
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "photo" text;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "listed" boolean NOT NULL DEFAULT true;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "working_hours" text NOT NULL DEFAULT 'Mon-Sat 07:00-20:00';
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "areas" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "payout_upi" text;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "commission_pct" numeric NOT NULL DEFAULT 60;
ALTER TABLE "trainers" ADD COLUMN IF NOT EXISTS "credentials" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "trainer_applications" ADD COLUMN IF NOT EXISTS "ref_code" text;

CREATE TABLE IF NOT EXISTS "admin_audit_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "actor_clerk_id" text,
  "actor_email" text,
  "action" text NOT NULL,
  "target" text,
  "detail" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE "admin_audit_log" ENABLE ROW LEVEL SECURITY;

-- 2) WhatsApp trainer templates (wa.me deep links; sent from admin panel).
INSERT INTO "whatsapp_templates" (title, shortcut, body)
SELECT * FROM (VALUES
  ('Trainer approved','trainer-approved','Hi {name}! Great news — JK Home Fitcare has approved your trainer profile. Sign in on our website with this email to open your Trainer App and start accepting bookings. Welcome to the team!'),
  ('New job assigned','trainer-job','Hi {name}! A new job has been assigned to you on JK Home Fitcare. Open your Trainer App > Today to see the visit details, customer address and OTP steps.'),
  ('Payout sent','trainer-payout','Hi {name}! Your JK Home Fitcare payout has been sent. Check your Earnings tab in the Trainer App for the details. Thank you!')
) AS v(title, shortcut, body)
WHERE NOT EXISTS (SELECT 1 FROM "whatsapp_templates" w WHERE w.shortcut = v.shortcut);

-- 3) Catalog seeds (idempotent): 10 trainers (t1–t10), 8 products (p1–p8),
--    8 services, 4 events (e1–e4), JK10 coupon, 8 gallery images, 3 blog posts.
--    Seed VALUES live in git history commits of 2026-12-13 (src/lib/data.ts mirrors);
--    re-run instructions: see docs/17-acceptance-criteria.md + this repo's drizzle notes.
--    Operational tables (customers, bookings, orders) intentionally start empty.
