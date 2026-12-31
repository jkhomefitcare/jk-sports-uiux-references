-- 0027_fix_workout_plan_column_names.sql
-- Fix from 0024: camelCase identifiers (dayCount, isActive, ...) were folded by
-- Postgres to lowercase-concatenated names (daycount, isactive, ...), while the
-- app schema (src/db/schema.ts) expects snake_case (day_count, is_active, ...).
-- Every insert/select on workout_plan_templates/items failed with 42703.
-- Guarded renames: safe to run even where names are already correct.
-- Both tables contained 0 rows when this was applied, so no data is affected;
-- FKs and the template index follow column renames automatically.

DO $$
BEGIN
  -- workout_plan_templates
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='daycount') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN daycount TO day_count;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='isactive') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN isactive TO is_active;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='coverimageurl') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN coverimageurl TO cover_image_url;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='sourcepdfurl') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN sourcepdfurl TO source_pdf_url;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='createdby') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN createdby TO created_by;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='createdat') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN createdat TO created_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_templates' AND column_name='updatedat') THEN
    ALTER TABLE workout_plan_templates RENAME COLUMN updatedat TO updated_at;
  END IF;

  -- workout_plan_items
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='templateid') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN templateid TO template_id;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='exerciseid') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN exerciseid TO exercise_id;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='durationsec') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN durationsec TO duration_sec;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='restsec') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN restsec TO rest_sec;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='targetareas') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN targetareas TO target_areas;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='mediaurl') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN mediaurl TO media_url;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='dayofweek') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN dayofweek TO day_of_week;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='iswarmup') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN iswarmup TO is_warmup;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='iscooldown') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN iscooldown TO is_cool_down;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='createdat') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN createdat TO created_at;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='workout_plan_items' AND column_name='updatedat') THEN
    ALTER TABLE workout_plan_items RENAME COLUMN updatedat TO updated_at;
  END IF;
END $$;
