-- 0024_workout_plan_templates.sql
-- Additive: reusable workout plan templates admin can save, edit, and apply
-- to bookings instead of building each routine from scratch.

CREATE TABLE IF NOT EXISTS workout_plan_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  description text,
  dayCount integer NOT NULL DEFAULT 1,           -- days per week this plan spans
  isActive boolean NOT NULL DEFAULT true,
  coverImageUrl text,                            -- optional preview image
  sourcePdfUrl text,                             -- optional pre-built PDF uploaded by admin
  createdBy uuid,                                -- references admin who created
  createdAt timestamptz NOT NULL DEFAULT now(),
  updatedAt timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workout_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  templateId uuid NOT NULL REFERENCES workout_plan_templates(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  exerciseId uuid REFERENCES exercises(id) ON DELETE SET NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  subcategory text,
  sets integer,
  reps integer,
  durationSec integer,
  restSec integer,
  cues text,
  targetAreas text[] NOT NULL DEFAULT '{}',
  mediaUrl text,                                 -- snapshot of exercise image
  dayOfWeek integer,                             -- 1..7 (Mon..Sun), null = any day
  isWarmup boolean NOT NULL DEFAULT false,
  isCoolDown boolean NOT NULL DEFAULT false,
  createdAt timestamptz NOT NULL DEFAULT now(),
  updatedAt timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workout_plan_items_template_idx ON workout_plan_items(templateId, position);
