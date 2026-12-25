-- Clerk becomes the auth provider (Supabase = database/storage only).
-- Clerk user IDs are text ("user_..."), so the old UUID column that
-- referenced Supabase auth.users becomes a plain text column.
-- Existing values are old Supabase Auth UUIDs: imported Clerk users get
-- NEW Clerk IDs, so clear the stale links -- re-link by email after the
-- Clerk user import (see docs/clerk-supabase-setup.md).
--
-- The FK is dropped dynamically (by definition match, not by name):
-- the two 0000_* files in this repo create it under different names.
--> statement-breakpoint
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.trainers'::regclass
      AND contype = 'f'
      AND pg_get_constraintdef(oid) LIKE '%auth_user_id%'
  LOOP
    EXECUTE format('ALTER TABLE public.trainers DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;
--> statement-breakpoint
ALTER TABLE "trainers" ALTER COLUMN "auth_user_id" TYPE text USING "auth_user_id"::text;
--> statement-breakpoint
ALTER TABLE "trainers" RENAME COLUMN "auth_user_id" TO "clerk_user_id";
--> statement-breakpoint
UPDATE "trainers" SET "clerk_user_id" = NULL;
--> statement-breakpoint
ALTER TABLE "trainer_applications" RENAME COLUMN "supabase_user_id" TO "clerk_user_id";
--> statement-breakpoint
UPDATE "trainer_applications" SET "clerk_user_id" = NULL;
