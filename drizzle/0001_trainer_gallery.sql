CREATE TYPE "public"."trainer_application_status" AS ENUM('applied', 'approved', 'rejected');--> statement-breakpoint
ALTER TYPE "public"."activity_kind" ADD VALUE 'gallery';--> statement-breakpoint
CREATE TABLE "gallery_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"src" text NOT NULL,
	"caption" text,
	"source" text DEFAULT 'upload' NOT NULL,
	"added_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "trainer_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"specialties" text[] NOT NULL,
	"service_slugs" text[] NOT NULL,
	"experience_years" integer NOT NULL,
	"languages" text[] NOT NULL,
	"areas" text[] NOT NULL,
	"bio" text NOT NULL,
	"gender" text,
	"photo" text,
	"status" "trainer_application_status" DEFAULT 'applied',
	"notice" text,
	"joined_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "trainer_applications_code_unique" UNIQUE("code")
);
