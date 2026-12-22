-- Exercise illustrations: snapshot media on workout items + seed the
-- generated start->end diagrams for the 13-exercise library.
-- Applied to Supabase (jk-sports); idempotent. SVG assets live in
-- public/exercises/ (regenerate with scripts/generate-exercise-svgs.py).

ALTER TABLE "workout_items" ADD COLUMN IF NOT EXISTS "media_url" text;

UPDATE "exercises" SET "media_url" = '/exercises/deep-breathing.svg' WHERE "slug" = 'deep-breathing' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/cat-cow.svg' WHERE "slug" = 'cat-cow' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/incline-pushup.svg' WHERE "slug" = 'incline-pushup' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/knee-pushup.svg' WHERE "slug" = 'knee-pushup' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/standard-pushup.svg' WHERE "slug" = 'standard-pushup' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/wall-pushup.svg' WHERE "slug" = 'wall-pushup' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/bird-dog.svg' WHERE "slug" = 'bird-dog' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/sit-to-stand.svg' WHERE "slug" = 'sit-to-stand' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/bodyweight-squat.svg' WHERE "slug" = 'bodyweight-squat' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/glute-bridge.svg' WHERE "slug" = 'glute-bridge' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/arm-circles.svg' WHERE "slug" = 'arm-circles' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/march-in-place.svg' WHERE "slug" = 'march-in-place' AND "media_url" IS NULL;
UPDATE "exercises" SET "media_url" = '/exercises/suryanamaskar.svg' WHERE "slug" = 'suryanamaskar' AND "media_url" IS NULL;
