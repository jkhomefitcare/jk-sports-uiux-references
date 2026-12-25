--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "likes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "visitor_id" text NOT NULL,
  "target_type" text NOT NULL,
  "target_id" text NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  CONSTRAINT "likes_target_type_check" CHECK ("target_type" IN ('service','trainer')),
  CONSTRAINT "likes_visitor_target_unique" UNIQUE ("visitor_id","target_type","target_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "likes_target_idx" ON "likes" ("target_type","target_id");
