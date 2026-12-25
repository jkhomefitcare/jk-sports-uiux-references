-- Free WhatsApp toolkit: customer opt-in, reusable message templates,
-- and click tracking for the tracked wa.me redirect links (/api/wa/[source]).
-- Settings themselves live in app_settings under the "whatsapp" key, and
-- broadcast sends are logged in the existing campaigns table.
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "whatsapp_opt_in" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "whatsapp_opt_in_at" timestamptz;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "whatsapp_templates" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" text NOT NULL,
  "shortcut" text,
  "body" text NOT NULL,
  "created_at" timestamptz DEFAULT now(),
  "updated_at" timestamptz DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "whatsapp_clicks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "source" text NOT NULL,
  "created_at" timestamptz DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "whatsapp_clicks_source_idx" ON "whatsapp_clicks" ("source");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "whatsapp_clicks_created_idx" ON "whatsapp_clicks" ("created_at");
