-- Workout system: exercise library, booking routines, dual-verified items,
-- trainer form-error observations. Applied to Supabase (jk-sports) on
-- 2026-12-13 via MCP SQL; idempotent (safe to re-run after 0000-0009).

CREATE TABLE IF NOT EXISTS "exercises" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "slug" text UNIQUE,
  "name" text NOT NULL,
  "category" text NOT NULL,
  "subcategory" text,
  "target_areas" text[] NOT NULL DEFAULT '{}',
  "description" text,
  "cues" text,
  "common_errors" text[] NOT NULL DEFAULT '{}',
  "difficulty" text NOT NULL DEFAULT 'beginner',
  "media_url" text,
  "active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "workout_assignments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "booking_id" uuid REFERENCES "bookings"("id") ON DELETE CASCADE,
  "customer_id" uuid REFERENCES "customers"("id") ON DELETE SET NULL,
  "trainer_id" uuid REFERENCES "trainers"("id") ON DELETE SET NULL,
  "title" text NOT NULL DEFAULT 'Session workout',
  "status" text NOT NULL DEFAULT 'draft',
  "scheduled_date" date,
  "notes" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "workout_assignments_booking_uidx"
  ON "workout_assignments"("booking_id") WHERE "booking_id" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "workout_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "assignment_id" uuid NOT NULL REFERENCES "workout_assignments"("id") ON DELETE CASCADE,
  "exercise_id" uuid REFERENCES "exercises"("id") ON DELETE SET NULL,
  "position" integer NOT NULL DEFAULT 0,
  "name" text NOT NULL,
  "category" text NOT NULL DEFAULT 'General',
  "subcategory" text,
  "sets" integer,
  "reps" integer,
  "duration_sec" integer,
  "rest_sec" integer,
  "cues" text,
  "target_areas" text[] NOT NULL DEFAULT '{}',
  "trainer_done_at" timestamptz,
  "trainer_done_by" text,
  "customer_done_at" timestamptz,
  "customer_done_by" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "workout_items_assignment_idx"
  ON "workout_items"("assignment_id", "position");

CREATE TABLE IF NOT EXISTS "workout_errors" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "item_id" uuid NOT NULL REFERENCES "workout_items"("id") ON DELETE CASCADE,
  "booking_id" uuid REFERENCES "bookings"("id") ON DELETE CASCADE,
  "trainer_id" uuid REFERENCES "trainers"("id") ON DELETE SET NULL,
  "tags" text[] NOT NULL DEFAULT '{}',
  "severity" text NOT NULL DEFAULT 'minor',
  "deduction" integer NOT NULL DEFAULT 0,
  "notes" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE "exercises" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workout_assignments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workout_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "workout_errors" ENABLE ROW LEVEL SECURITY;

-- Seed library (13 exercises): march-in-place, arm-circles, cat-cow,
-- suryanamaskar, wall/incline/knee/standard pushup, bodyweight-squat,
-- sit-to-stand, glute-bridge, bird-dog, deep-breathing.
-- (INSERT ... ON CONFLICT (slug) DO NOTHING; full VALUES in git history 980f090.)
