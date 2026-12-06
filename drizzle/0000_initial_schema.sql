CREATE TYPE "public"."activity_kind" AS ENUM('booking', 'assign', 'arrive', 'start', 'complete', 'review', 'complaint', 'payment', 'event', 'message', 'order');--> statement-breakpoint
CREATE TYPE "public"."booking_source" AS ENUM('website', 'whatsapp', 'phone');--> statement-breakpoint
CREATE TYPE "public"."booking_status" AS ENUM('new', 'confirmed', 'assigned', 'arrived', 'in_service', 'completed', 'departed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."complaint_status" AS ENUM('new', 'review', 'assigned', 'resolved', 'closed');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('Competition', 'Workshop', 'Fitness Run', 'Challenge');--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('new', 'confirmed', 'delivered');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('cash', 'upi', 'online', 'none');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'paid');--> statement-breakpoint
CREATE TYPE "public"."service_mode" AS ENUM('home', 'centre', 'hospital');--> statement-breakpoint
CREATE TYPE "public"."therapist_pref" AS ENUM('any', 'male', 'female');--> statement-breakpoint
CREATE TABLE "activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now(),
	"text" text NOT NULL,
	"kind" "activity_kind" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth.users" (
	"id" uuid PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE "booking_timeline" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"at" timestamp with time zone DEFAULT now(),
	"label" text NOT NULL,
	"actor_role" text
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_no" text NOT NULL,
	"service_id" uuid NOT NULL,
	"customer_id" uuid,
	"customer_name" text NOT NULL,
	"customer_phone" text NOT NULL,
	"address" text NOT NULL,
	"area" text NOT NULL,
	"mode" "service_mode" NOT NULL,
	"date" date NOT NULL,
	"time" time NOT NULL,
	"duration_min" integer NOT NULL,
	"price_paise" integer NOT NULL,
	"discount_paise" integer DEFAULT 0,
	"coupon_code" text,
	"therapist_pref" "therapist_pref" DEFAULT 'any',
	"same_day" boolean DEFAULT false,
	"notes" text DEFAULT '',
	"pain_areas" text[] DEFAULT '{}'::text[],
	"source" "booking_source" DEFAULT 'website',
	"status" "booking_status" DEFAULT 'new',
	"trainer_id" uuid,
	"otp_hash" text,
	"otp_expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"arrived_at" timestamp with time zone,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"departed_at" timestamp with time zone,
	"report_checklist" text[],
	"report_notes" text,
	"payment_status" "payment_status" DEFAULT 'pending',
	"payment_method" "payment_method" DEFAULT 'none',
	"payment_razorpay_order_id" text,
	"payment_razorpay_payment_id" text,
	"payment_settled_at" timestamp with time zone,
	CONSTRAINT "bookings_booking_no_unique" UNIQUE("booking_no"),
	CONSTRAINT "bookings_discount_lte_price" CHECK ("bookings"."discount_paise" <= "bookings"."price_paise")
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"audience" text NOT NULL,
	"message" text NOT NULL,
	"count" integer,
	"delivered" integer,
	"channel" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"complaint_no" text,
	"booking_id" uuid,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"category" text NOT NULL,
	"text" text NOT NULL,
	"status" "complaint_status" DEFAULT 'new',
	"assignee" text,
	"resolution" text,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "complaints_complaint_no_unique" UNIQUE("complaint_no")
);
--> statement-breakpoint
CREATE TABLE "coupons" (
	"code" text PRIMARY KEY NOT NULL,
	"discount_pct" numeric(5, 2) NOT NULL,
	"active" boolean DEFAULT true,
	"max_uses" integer,
	"used_count" integer DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"phone_e164" text NOT NULL,
	"area" text,
	"address" text,
	"notes" text DEFAULT '',
	"joined_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "customers_code_unique" UNIQUE("code"),
	CONSTRAINT "customers_phone_e164_unique" UNIQUE("phone_e164")
);
--> statement-breakpoint
CREATE TABLE "event_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reg_no" text,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"category" text NOT NULL,
	"amount_paise" integer NOT NULL,
	"method" text,
	"razorpay_order_id" text,
	"checked_in" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "event_registrations_reg_no_unique" UNIQUE("reg_no")
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text,
	"name" text NOT NULL,
	"type" "event_type" NOT NULL,
	"fee_paise" integer NOT NULL,
	"early_bird_paise" integer,
	"early_bird_deadline" date,
	"date" date NOT NULL,
	"deadline" date NOT NULL,
	"venue" text NOT NULL,
	"max_participants" integer NOT NULL,
	"base_registrations" integer DEFAULT 0,
	"image_url" text,
	"description" text,
	"categories" text[],
	"highlights" text[],
	"active" boolean DEFAULT true,
	CONSTRAINT "events_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_no" text,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"items" jsonb NOT NULL,
	"total_paise" integer NOT NULL,
	"payment_method" text,
	"status" "order_status" DEFAULT 'new',
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "orders_order_no_unique" UNIQUE("order_no")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"price_paise" integer NOT NULL,
	"mrp_paise" integer NOT NULL,
	"emoji" text,
	"stock" integer DEFAULT 0,
	"tint" text,
	"blurb" text,
	"active" boolean DEFAULT true,
	CONSTRAINT "products_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"punctuality" integer NOT NULL,
	"quality" integer NOT NULL,
	"behaviour" integer NOT NULL,
	"text" text DEFAULT '',
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "reviews_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "reviews_rating_range" CHECK ("reviews"."rating" between 1 and 5),
	CONSTRAINT "reviews_punctuality_range" CHECK ("reviews"."punctuality" between 1 and 5),
	CONSTRAINT "reviews_quality_range" CHECK ("reviews"."quality" between 1 and 5),
	CONSTRAINT "reviews_behaviour_range" CHECK ("reviews"."behaviour" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text NOT NULL,
	"emoji" text NOT NULL,
	"price_paise" integer NOT NULL,
	"duration_min" integer NOT NULL,
	"modes" "service_mode"[] NOT NULL,
	"image_url" text NOT NULL,
	"description" text NOT NULL,
	"includes" text[] NOT NULL,
	"benefits" text[] NOT NULL,
	"checklist" text[] NOT NULL,
	"badge" text,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "services_slug_unique" UNIQUE("slug"),
	CONSTRAINT "services_price_nonneg" CHECK ("services"."price_paise" >= 0)
);
--> statement-breakpoint
CREATE TABLE "trainers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"gender" text,
	"role" text NOT NULL,
	"specialties" text[],
	"service_slugs" text[] NOT NULL,
	"experience_years" integer,
	"rating" numeric(2, 1) DEFAULT '0',
	"review_count" integer DEFAULT 0,
	"languages" text[],
	"area" text,
	"phone" text NOT NULL,
	"jobs_done" integer DEFAULT 0,
	"off_duty" boolean DEFAULT false,
	"color" text,
	"bio" text,
	"auth_user_id" uuid,
	CONSTRAINT "trainers_code_unique" UNIQUE("code"),
	CONSTRAINT "trainers_gender_check" CHECK ("trainers"."gender" in ('m','f'))
);
--> statement-breakpoint
ALTER TABLE "booking_timeline" ADD CONSTRAINT "booking_timeline_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_trainer_id_trainers_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."trainers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "trainers_auth_user_id_auth.users_id_fk" FOREIGN KEY ("auth_user_id") REFERENCES "public"."auth.users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_timeline_booking_at_idx" ON "booking_timeline" USING btree ("booking_id","at");--> statement-breakpoint
CREATE INDEX "bookings_customer_phone_idx" ON "bookings" USING btree ("customer_phone");--> statement-breakpoint
CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");--> statement-breakpoint
CREATE INDEX "bookings_date_time_idx" ON "bookings" USING btree ("date","time");--> statement-breakpoint
CREATE INDEX "bookings_trainer_status_idx" ON "bookings" USING btree ("trainer_id","status");--> statement-breakpoint
CREATE INDEX "complaints_status_idx" ON "complaints" USING btree ("status");--> statement-breakpoint
CREATE INDEX "event_registrations_event_idx" ON "event_registrations" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");