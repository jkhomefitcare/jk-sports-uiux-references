-- 0024_workout_plan_templates.sql
-- Additive: reusable workout plan templates admin can save, edit, and apply
-- to bookings instead of building each routine from scratch.

CREATE TABLE IF NOT EXISTS workout_plan_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  description text,
  day_count integer NOT NULL DEFAULT 1,          -- days per week this plan spans
  is_active boolean NOT NULL DEFAULT true,
  cover_image_url text,                          -- optional preview image
  source_pdf_url text,                           -- optional pre-built PDF uploaded by admin
  created_by uuid,                               -- references admin who created
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS workout_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES workout_plan_templates(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  exercise_id uuid REFERENCES exercises(id) ON DELETE SET NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  subcategory text,
  sets integer,
  reps integer,
  duration_sec integer,
  rest_sec integer,
  cues text,
  target_areas text[] NOT NULL DEFAULT '{}',
  media_url text,                                -- snapshot of exercise image
  day_of_week integer,                           -- 1..7 (Mon..Sun), null = any day
  is_warmup boolean NOT NULL DEFAULT false,
  is_cool_down boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workout_plan_items_template_idx ON workout_plan_items(template_id, position);
