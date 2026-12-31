import { pgTable, pgEnum, uuid, text, integer, timestamp, date, time, boolean, jsonb, numeric, index, check, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/* ---------------------------------- enums ---------------------------------- */

export const serviceMode = pgEnum("service_mode", ["home", "centre", "hospital"]);
export const bookingStatus = pgEnum("booking_status", ["new", "confirmed", "assigned", "arrived", "in_service", "completed", "departed", "cancelled", "pending_verification"]);
export const bookingSource = pgEnum("booking_source", ["website", "whatsapp", "phone"]);
export const paymentStatus = pgEnum("payment_status", ["pending", "paid", "pending_owner_verification"]);
export const paymentMethod = pgEnum("payment_method", ["cash", "upi", "online", "none"]);
export const therapistPref = pgEnum("therapist_pref", ["any", "male", "female"]);
export const complaintStatus = pgEnum("complaint_status", ["new", "review", "assigned", "resolved", "closed"]);
export const orderStatus = pgEnum("order_status", ["new", "confirmed", "delivered"]);
export const eventType = pgEnum("event_type", ["Competition", "Workshop", "Fitness Run", "Challenge"]);
export const activityKind = pgEnum("activity_kind", ["booking", "assign", "arrive", "start", "complete", "review", "complaint", "payment", "event", "message", "order", "gallery"]);
export const trainerApplicationStatus = pgEnum("trainer_application_status", ["applied", "approved", "rejected"]);
export const offerStyle = pgEnum("offer_style", ["bar", "hero", "card"]);

/* ---------------------------------- tables ---------------------------------- */

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  emoji: text("emoji").notNull(),
  pricePaise: integer("price_paise").notNull(),
  durationMin: integer("duration_min").notNull(),
  modes: serviceMode("modes").array().notNull(),
  imageUrl: text("image_url").notNull(),
  description: text("description").notNull(),
  includes: text("includes").array().notNull(),
  benefits: text("benefits").array().notNull(),
  checklist: text("checklist").array().notNull(),
  badge: text("badge"),
  category: text("category").notNull().default("Therapy"),
  isOffer: boolean("is_offer").default(false).notNull(),
  active: boolean("active").default(true).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  check("services_price_nonneg", sql`${t.pricePaise} >= 0`),
]);

export const trainers = pgTable("trainers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").unique(),
  name: text("name").notNull(),
  gender: text("gender"),
  role: text("role").notNull(),
  specialties: text("specialties").array(),
  serviceSlugs: text("service_slugs").array().notNull(),
  experienceYears: integer("experience_years"),
  rating: numeric("rating", { precision: 2, scale: 1 }).default("0"),
  reviewCount: integer("review_count").default(0),
  languages: text("languages").array(),
  area: text("area"),
  phone: text("phone").notNull(),
  jobsDone: integer("jobs_done").default(0),
  offDuty: boolean("off_duty").default(false),
  color: text("color"),
  bio: text("bio"),
  photo: text("photo"),
  listed: boolean("listed").notNull().default(true),
  workingHours: text("working_hours").notNull().default("Mon-Sat 07:00-20:00"),
  areas: text("areas").array().notNull().default([]),
  payoutUpi: text("payout_upi"),
  commissionPct: numeric("commission_pct").notNull().default("60"),
  credentials: text("credentials").array().notNull().default([]),
  // Clerk user ID (text, e.g. "user_…") — identity lives in Clerk, not Supabase Auth.
  clerkUserId: text("clerk_user_id"),
  // Trainer Partner & Non-Circumvention Agreement digital acceptance audit trail.
  agreementVersion: text("agreement_version"),
  agreementAcceptedAt: timestamp("agreement_accepted_at", { withTimezone: true }),
  agreementAcceptedIp: text("agreement_accepted_ip"),
  agreementUserAgent: text("agreement_user_agent"),
}, (t) => [
  check("trainers_gender_check", sql`${t.gender} in ('m','f')`),
]);

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").unique(),
  clerkUserId: text("clerk_user_id"),
  name: text("name").notNull(),
  phoneE164: text("phone_e164").notNull().unique(),
  area: text("area"),
  address: text("address"),
  photo: text("photo"),
  bio: text("bio"),
  notes: text("notes").default(""),
  whatsappOptIn: boolean("whatsapp_opt_in").default(false).notNull(),
  whatsappOptInAt: timestamp("whatsapp_opt_in_at", { withTimezone: true }),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow(),
});

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingNo: text("booking_no").notNull().unique(),
  serviceId: uuid("service_id").notNull().references(() => services.id),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  /** Normalized 10-digit digits-only phone for fast public lookup (indexed). */
  customerPhoneDigits: text("customer_phone_digits"),
  address: text("address").notNull(),
  area: text("area").notNull(),
  mode: serviceMode("mode").notNull(),
  date: date("date").notNull(),
  time: time("time").notNull(),
  durationMin: integer("duration_min").notNull(),
  pricePaise: integer("price_paise").notNull(),
  discountPaise: integer("discount_paise").default(0),
  couponCode: text("coupon_code"),
  therapistPref: therapistPref("therapist_pref").default("any"),
  sameDay: boolean("same_day").default(false),
  notes: text("notes").default(""),
  painAreas: text("pain_areas").array().default(sql`'{}'::text[]`),
  source: bookingSource("source").default("website"),
  status: bookingStatus("status").default("new"),
  trainerId: uuid("trainer_id").references(() => trainers.id, { onDelete: "set null" }),
  otpHash: text("otp_hash"),
  otp: text("otp"),
  otpExpiresAt: timestamp("otp_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  arrivedAt: timestamp("arrived_at", { withTimezone: true }),
  startedAt: timestamp("started_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  departedAt: timestamp("departed_at", { withTimezone: true }),
  reportChecklist: text("report_checklist").array(),
  reportNotes: text("report_notes"),
  reportPhotos: text("report_photos").array().notNull().default(sql`'{}'::text[]`),
  paymentStatus: paymentStatus("payment_status").default("pending"),
  paymentMethod: paymentMethod("payment_method").default("none"),
  paymentRazorpayOrderId: text("payment_razorpay_order_id"),
  paymentRazorpayPaymentId: text("payment_razorpay_payment_id"),
  paymentSettledAt: timestamp("payment_settled_at", { withTimezone: true }),
  visitToken: text("visit_token"),
  // Separate end-of-session OTP (minted at start, distinct from arrival OTP).
  // Plaintext mirrors the existing `otp` pattern: it is only exposed to the
  // booking's own customer while in_service; verification uses the hash.
  endOtpHash: text("end_otp_hash"),
  endOtp: text("end_otp"),
  endOtpExpiresAt: timestamp("end_otp_expires_at", { withTimezone: true }),
  endedBy: text("ended_by"), // trainer | owner
  payoutHold: boolean("payout_hold").default(false).notNull(),
  disputeFlag: boolean("dispute_flag").default(false).notNull(),
  planSteps: jsonb("plan_steps").default(sql`'[]'::jsonb`),
  customerConfirmedAt: timestamp("customer_confirmed_at", { withTimezone: true }),
  cancelReason: text("cancel_reason"),
  cancelledBy: text("cancelled_by"),
  followUpAt: timestamp("follow_up_at", { withTimezone: true }),
  followUpDone: boolean("follow_up_done").default(false).notNull(),
  noShow: boolean("no_show").default(false).notNull(),
  refundFlag: boolean("refund_flag").default(false).notNull(),
  // Customer Terms & Privacy consent audit trail (accepted at checkout).
  termsVersion: text("terms_version"),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
  privacyConsentAt: timestamp("privacy_consent_at", { withTimezone: true }),
  termsIp: text("terms_ip"),
  termsUserAgent: text("terms_user_agent"),
  privacyVersion: text("privacy_version"),
  // Guest → account linking. guest_id is set at booking time for account-less
  // bookings and stored in localStorage (jk-guest-id). After the user signs up
  // with Clerk, clerk_user_id is populated and is_guest is flipped to false,
  // so the dashboard shows their pre-sign-up sessions too. email is captured
  // at booking time as a fallback matching key.
  clerkUserId: text("clerk_user_id"),
  guestId: text("guest_id"),
  isGuest: boolean("is_guest").default(true).notNull(),
  email: text("email"),
}, (t) => [
  check("bookings_discount_lte_price", sql`${t.discountPaise} <= ${t.pricePaise}`),
  index("bookings_customer_phone_idx").on(t.customerPhone),
  index("bookings_customer_phone_digits_idx").on(t.customerPhoneDigits),
  index("bookings_status_idx").on(t.status),
  index("bookings_date_time_idx").on(t.date, t.time),
  index("bookings_trainer_status_idx").on(t.trainerId, t.status),
  index("bookings_clerk_user_id_idx").on(t.clerkUserId),
  index("bookings_guest_id_idx").on(t.guestId),
  index("bookings_email_idx").on(t.email),
]);

export const bookingTimeline = pgTable("booking_timeline", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  at: timestamp("at", { withTimezone: true }).defaultNow(),
  label: text("label").notNull(),
  actorRole: text("actor_role"),
}, (t) => [
  index("booking_timeline_booking_at_idx").on(t.bookingId, t.at),
]);

/** Trainer "I'm available" interest in an open request. Admin picks one to assign. */
export const bookingInterests = pgTable("booking_interests", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  trainerId: uuid("trainer_id").notNull().references(() => trainers.id, { onDelete: "cascade" }),
  // interested | withdrawn | selected | declined
  status: text("status").notNull().default("interested"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  decidedBy: text("decided_by"),
}, (t) => [
  unique("booking_interests_booking_trainer_unique").on(t.bookingId, t.trainerId),
  index("booking_interests_booking_status_idx").on(t.bookingId, t.status),
  index("booking_interests_trainer_created_idx").on(t.trainerId, t.createdAt),
]);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id).unique(),
  rating: integer("rating").notNull(),
  punctuality: integer("punctuality").notNull(),
  quality: integer("quality").notNull(),
  behaviour: integer("behaviour").notNull(),
  text: text("text").default(""),
  customerImageUrl: text("customer_image_url"),
  videoUrl: text("video_url"),
  isFeatured: boolean("is_featured").notNull().default(false),
  displayName: text("display_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  check("reviews_rating_range", sql`${t.rating} between 1 and 5`),
  check("reviews_punctuality_range", sql`${t.punctuality} between 1 and 5`),
  check("reviews_quality_range", sql`${t.quality} between 1 and 5`),
  check("reviews_behaviour_range", sql`${t.behaviour} between 1 and 5`),
]);

export const complaints = pgTable("complaints", {
  id: uuid("id").primaryKey().defaultRandom(),
  complaintNo: text("complaint_no").unique(),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  category: text("category").notNull(),
  text: text("text").notNull(),
  status: complaintStatus("status").default("new"),
  assignee: text("assignee"),
  resolution: text("resolution"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("complaints_status_idx").on(t.status),
]);

export const events = pgTable("events", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  name: text("name").notNull(),
  type: eventType("type").notNull(),
  feePaise: integer("fee_paise").notNull(),
  earlyBirdPaise: integer("early_bird_paise"),
  earlyBirdDeadline: date("early_bird_deadline"),
  date: date("date").notNull(),
  deadline: date("deadline").notNull(),
  venue: text("venue").notNull(),
  maxParticipants: integer("max_participants").notNull(),
  baseRegistrations: integer("base_registrations").default(0),
  imageUrl: text("image_url"),
  description: text("description"),
  categories: text("categories").array(),
  highlights: text("highlights").array(),
  active: boolean("active").default(true),
});

export const eventRegistrations = pgTable("event_registrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  regNo: text("reg_no").unique(),
  eventId: uuid("event_id").notNull().references(() => events.id),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  category: text("category").notNull(),
  amountPaise: integer("amount_paise").notNull(),
  method: text("method"),
  razorpayOrderId: text("razorpay_order_id"),
  checkedIn: boolean("checked_in").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("event_registrations_event_idx").on(t.eventId),
]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  pricePaise: integer("price_paise").notNull(),
  mrpPaise: integer("mrp_paise").notNull(),
  emoji: text("emoji"),
  imageUrl: text("image_url"),
  stock: integer("stock").default(0),
  tint: text("tint"),
  blurb: text("blurb"),
  active: boolean("active").default(true),
});

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderNo: text("order_no").unique(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  items: jsonb("items").notNull(),
  totalPaise: integer("total_paise").notNull(),
  paymentMethod: text("payment_method"),
  status: orderStatus("status").default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("orders_status_idx").on(t.status),
]);

export const campaigns = pgTable("campaigns", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  audience: text("audience").notNull(),
  message: text("message").notNull(),
  count: integer("count"),
  delivered: integer("delivered"),
  channel: text("channel"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const activity = pgTable("activity", {
  id: uuid("id").primaryKey().defaultRandom(),
  at: timestamp("at", { withTimezone: true }).defaultNow(),
  text: text("text").notNull(),
  kind: activityKind("kind").notNull(),
});

export const coupons = pgTable("coupons", {
  code: text("code").primaryKey(),
  discountPct: numeric("discount_pct", { precision: 5, scale: 2 }).notNull(),
  active: boolean("active").default(true),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").default(0),
});

export const galleryItems = pgTable("gallery_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  src: text("src").notNull(),
  caption: text("caption"),
  source: text("source").default("upload").notNull(),
  addedAt: timestamp("added_at", { withTimezone: true }).defaultNow(),
});

export const likes = pgTable("likes", {
  id: uuid("id").primaryKey().defaultRandom(),
  visitorId: text("visitor_id").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  check("likes_target_type_check", sql`${t.targetType} in ('service','trainer')`),
  unique("likes_visitor_target_unique").on(t.visitorId, t.targetType, t.targetId),
  index("likes_target_idx").on(t.targetType, t.targetId),
]);

export const trainerApplications = pgTable("trainer_applications", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").unique(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  specialties: text("specialties").array().notNull(),
  serviceSlugs: text("service_slugs").array().notNull(),
  experienceYears: integer("experience_years").notNull(),
  languages: text("languages").array().notNull(),
  areas: text("areas").array().notNull(),
  bio: text("bio").notNull(),
  gender: text("gender"),
  photo: text("photo"),
  clerkUserId: text("clerk_user_id"),
  refCode: text("ref_code"),
  // Trainer Partner & Non-Circumvention Agreement acceptance at application time.
  agreementVersion: text("agreement_version"),
  agreementAcceptedAt: timestamp("agreement_accepted_at", { withTimezone: true }),
  agreementAcceptedIp: text("agreement_accepted_ip"),
  agreementUserAgent: text("agreement_user_agent"),
  status: trainerApplicationStatus("status").default("applied"),
  notice: text("notice"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow(),
});

export const adminAuditLog = pgTable("admin_audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorClerkId: text("actor_clerk_id"),
  actorEmail: text("actor_email"),
  action: text("action").notNull(),
  target: text("target"),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const offers = pgTable("offers", {  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  style: offerStyle("style").default("bar"),
  imageUrl: text("image_url"),
  couponCode: text("coupon_code"),
  discountPct: numeric("discount_pct", { precision: 5, scale: 2 }).default("0"),
  discountFlatPaise: integer("discount_flat_paise").default(0),
  linkHref: text("link_href").default("/book"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  active: boolean("active").default(false),
  sortOrder: integer("sort_order").default(0),
  impressions: integer("impressions").default(0),
  clicks: integer("clicks").default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  title: text("title").notNull(),
  tag: text("tag"),
  excerpt: text("excerpt"),
  body: text("body"),
  imageUrl: text("image_url"),
  published: boolean("published").default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const sessionEvents = pgTable("session_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // scan | session_started | session_completed | step_completed | trainer_note
  label: text("label"),
  payload: jsonb("payload"),
  at: timestamp("at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("session_events_booking_at_idx").on(t.bookingId, t.at),
]);

/* ------------------------------ workouts ------------------------------ */

export const exercises = pgTable("exercises", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  subcategory: text("subcategory"),
  targetAreas: text("target_areas").array().notNull().default(sql`'{}'::text[]`),
  description: text("description"),
  cues: text("cues"),
  commonErrors: text("common_errors").array().notNull().default(sql`'{}'::text[]`),
  difficulty: text("difficulty").notNull().default("beginner"),
  mediaUrl: text("media_url"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const workoutAssignments = pgTable("workout_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  trainerId: uuid("trainer_id").references(() => trainers.id, { onDelete: "set null" }),
  title: text("title").notNull().default("Session workout"),
  status: text("status").notNull().default("draft"),
  scheduledDate: date("scheduled_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  unique("workout_assignments_booking_uidx").on(t.bookingId),
]);

export const workoutItems = pgTable("workout_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  assignmentId: uuid("assignment_id").notNull().references(() => workoutAssignments.id, { onDelete: "cascade" }),
  exerciseId: uuid("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
  position: integer("position").notNull().default(0),
  name: text("name").notNull(),
  category: text("category").notNull().default("General"),
  subcategory: text("subcategory"),
  sets: integer("sets"),
  reps: integer("reps"),
  durationSec: integer("duration_sec"),
  restSec: integer("rest_sec"),
  cues: text("cues"),
  targetAreas: text("target_areas").array().notNull().default(sql`'{}'::text[]`),
  // Snapshot of the library exercise's illustration at assignment time, so
  // trainer/customer see exactly what was assigned even if the library
  // entry is later edited. Fallback at read time: the live exercise row.
  mediaUrl: text("media_url"),
  trainerDoneAt: timestamp("trainer_done_at", { withTimezone: true }),
  trainerDoneBy: text("trainer_done_by"),
  customerDoneAt: timestamp("customer_done_at", { withTimezone: true }),
  customerDoneBy: text("customer_done_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("workout_items_assignment_idx").on(t.assignmentId, t.position),
]);

export const workoutErrors = pgTable("workout_errors", {
  id: uuid("id").primaryKey().defaultRandom(),
  itemId: uuid("item_id").notNull().references(() => workoutItems.id, { onDelete: "cascade" }),
  bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
  trainerId: uuid("trainer_id").references(() => trainers.id, { onDelete: "set null" }),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  severity: text("severity").notNull().default("minor"),
  deduction: integer("deduction").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

/* Reusable workout plan templates — admin builds once, applies to many bookings. */
export const workoutPlanTemplates = pgTable("workout_plan_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category").notNull().default("General"),
  description: text("description"),
  dayCount: integer("day_count").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  coverImageUrl: text("cover_image_url"),
  sourcePdfUrl: text("source_pdf_url"),
  createdBy: uuid("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const workoutPlanItems = pgTable("workout_plan_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  templateId: uuid("template_id").notNull().references(() => workoutPlanTemplates.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
  exerciseId: uuid("exercise_id").references(() => exercises.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  category: text("category").notNull().default("General"),
  subcategory: text("subcategory"),
  sets: integer("sets"),
  reps: integer("reps"),
  durationSec: integer("duration_sec"),
  restSec: integer("rest_sec"),
  cues: text("cues"),
  targetAreas: text("target_areas").array().notNull().default(sql`'{}'::text[]`),
  mediaUrl: text("media_url"),
  dayOfWeek: integer("day_of_week"),
  isWarmup: boolean("is_warmup").notNull().default(false),
  isCoolDown: boolean("is_cooldown").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("workout_plan_items_template_idx").on(t.templateId, t.position),
]);

/* App-level preferences (e.g. promo broadcast toggle). */
export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
});

/* Free WhatsApp toolkit: reusable message texts managed from /admin/whatsapp. */
export const whatsappTemplates = pgTable("whatsapp_templates", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  shortcut: text("shortcut"),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

/* Click log for tracked wa.me redirect links (/api/wa/[source]). */
export const whatsappClicks = pgTable("whatsapp_clicks", {
  id: uuid("id").primaryKey().defaultRandom(),
  source: text("source").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("whatsapp_clicks_source_idx").on(t.source),
  index("whatsapp_clicks_created_idx").on(t.createdAt),
]);

/* WhatsApp session completion reports sent by the admin via wa.me click-to-chat.
 * Tracks what was sent, to whom, when, and the message text — audit trail,
 * no duplicates per booking while pending/sent. */
export const whatsappReports = pgTable("whatsapp_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  trainerName: text("trainer_name").notNull(),
  serviceName: text("service_name").notNull(),
  sessionDate: text("session_date").notNull(),
  sessionTime: text("session_time").notNull(),
  checklist: text("checklist").array().notNull().default(sql`'{}'::text[]`),
  trainerNotes: text("trainer_notes").notNull().default(""),
  trainerRating: integer("trainer_rating"),
  messageText: text("message_text").notNull(),
  status: text("status").notNull().default("pending"), // pending | sent | skipped
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
  index("whatsapp_reports_status_idx").on(t.status),
  index("whatsapp_reports_booking_idx").on(t.bookingId),
  unique("whatsapp_reports_booking_unique").on(t.bookingId),
]);

/* Distributed rate-limit buckets backed by Postgres (replaces in-memory Map
 * so limits survive across Vercel Function invocations). */
export const rateLimitBuckets = pgTable("rate_limit_buckets", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

