-- Idempotent: add customer profile fields so customers can control their own
-- profile picture and self-description, plus a Clerk user link so a signed-in
-- account can claim/update its own customer record.
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "clerk_user_id" text;
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "photo" text;
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "bio" text;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'customers_clerk_user_id_idx'
  ) THEN
    CREATE UNIQUE INDEX "customers_clerk_user_id_idx" ON "customers" ("clerk_user_id");
  END IF;
END $$;
