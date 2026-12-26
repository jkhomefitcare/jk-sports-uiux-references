/**
 * Zod validation schemas — source of truth: docs/05-api-contracts.md
 * Every server action / API route must validate incoming data with these.
 *
 * NOTE: requires `zod` dependency (add to package.json: `pnpm add zod`).
 */
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Normalize an Indian mobile number: keep digits, take last 10, prefix +91. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `+91${digits}` : raw;
}

/* ------------------------------------------------------------------ */
/* Rourkela service localities (server-side normalization)             */
/* ------------------------------------------------------------------ */

export const CANONICAL_AREAS = [
  "Sector 5",
  "Civil Township",
  "Chhend Colony",
  "Koel Nagar",
  "Udit Nagar",
  "Bondamunda",
  "Basanti Colony",
  "Vedvyas",
  "Kalunga",
  "Raghunathpali",
  "Panposh",
  "Bisra Road",
] as const;

const ORDINAL_WORDS: Record<string, string> = {
  one: "1", two: "2", three: "3", four: "4", five: "5",
  six: "6", seven: "7", eight: "8", nine: "9", ten: "10",
  first: "1", second: "2", third: "3", fourth: "4", fifth: "5",
  sixth: "6", seventh: "7", eighth: "8", ninth: "9", tenth: "10",
};

/**
 * Normalize a free-text locality to its canonical spelling: trim/collapse
 * whitespace, case-fold, map ordinal words ("Sector Five" → "Sector 5").
 * Returns null when the locality is not served.
 */
export function normalizeArea(raw: string): string | null {
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => ORDINAL_WORDS[w] ?? w)
    .join(" ");
  for (const area of CANONICAL_AREAS) {
    if (area.toLowerCase() === key) return area;
  }
  return null;
}

/** Phone input: any string; refine via .superRefine to require exactly 10 digits. */
export const phoneSchema = z
  .string()
  .min(1, "Mobile number is required")
  .superRefine((val, ctx) => {
    const digits = val.replace(/\D/g, "");
    if (digits.length !== 10) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Enter a valid 10-digit mobile number" });
    }
  });

/* ------------------------------------------------------------------ */
/* Enums (must mirror DB enum types — docs/04)                        */
/* ------------------------------------------------------------------ */

export const serviceModeSchema = z.enum(["home", "centre", "hospital"]);
export const bookingStatusSchema = z.enum([
  "new", "confirmed", "assigned", "arrived", "in_service",
  "completed", "departed", "cancelled",
]);
export const bookingSourceSchema = z.enum(["website", "whatsapp", "phone"]);
export const paymentStatusSchema = z.enum(["pending", "paid"]);
export const paymentMethodSchema = z.enum(["cash", "upi", "online", "none"]);
export const therapistPrefSchema = z.enum(["any", "male", "female"]);
export const complaintStatusSchema = z.enum(["new", "review", "assigned", "resolved", "closed"]);
export const orderStatusSchema = z.enum(["new", "confirmed", "delivered"]);
export const eventTypeSchema = z.enum(["Competition", "Workshop", "Fitness Run", "Challenge"]);
export const activityKindSchema = z.enum([
  "booking", "assign", "arrive", "start", "complete",
  "review", "complaint", "payment", "event", "message", "order",
]);
export const campaignChannelSchema = z.enum(["WhatsApp", "SMS", "Email"]);

/* ------------------------------------------------------------------ */
/* 1. Booking lifecycle                                                */
/* ------------------------------------------------------------------ */

export const createBookingSchema = z.object({
  serviceSlug: z.string().min(1),
  mode: serviceModeSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date (YYYY-MM-DD)"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Invalid slot time (HH:MM)"),
  sameDay: z.boolean().default(false),
  therapistPref: therapistPrefSchema.default("any"),
  name: z.string().trim().min(2, "Enter your full name"),
  phone: phoneSchema,
  address: z.string().trim().min(5, "Enter a complete address"),
  area: z.string().trim().min(1, "Select your area"),
  notes: z.string().max(500).default(""),
  painAreas: z.array(z.string()).max(12).default([]),
  coupon: z.string().trim().toUpperCase().optional().nullable(),
  payOnline: z.boolean().default(false),
  whatsappOptIn: z.boolean().default(false),
  // Origin channel (defaults website). WhatsApp bookings are never
  // auto-confirmed — they land in pending verification for the owner.
  source: bookingSourceSchema.default("website"),
  // Owner-only same-day cutoff override (honored server-side only for the
  // owner role, and audit-logged; ignored for everyone else).
  sameDayOverride: z.boolean().default(false),
  // Mandatory legal consent at checkout (Terms + Privacy, incl. booking all
  // follow-ups/extensions through JK Home Fitcare). Must be explicitly true.
  acceptedTerms: z.literal(true, { message: "Please accept the Terms & Conditions and Privacy Policy to book" }),
});
export type CreateBookingInput = z.infer<typeof createBookingSchema>;

export const bookingIdSchema = z.object({
  bookingId: z.string().min(1),
});

export const cancelBookingSchema = bookingIdSchema.extend({
  reason: z.string().max(300).optional(),
});

export const assignTrainerSchema = z.object({
  bookingId: z.string().min(1),
  trainerId: z.string().min(1),
});

export const markArrivedSchema = z.object({
  bookingId: z.string().min(1),
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
});

export const startServiceSchema = bookingIdSchema;

export const completeServiceSchema = z.object({
  bookingId: z.string().min(1),
  checklist: z.array(z.string()).min(1, "Select at least one delivered service"),
  notes: z.string().max(1000).default(""),
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
  collected: z.enum(["cash", "upi"]).optional(),
});

export const markDepartedSchema = bookingIdSchema;

/* ------------------------------------------------------------------ */
/* 2. Payments (Razorpay)                                              */
/* ------------------------------------------------------------------ */

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
});

export const markPaidSchema = z.object({
  bookingId: z.string().min(1),
  method: z.enum(["cash", "upi"]),
});

/* ------------------------------------------------------------------ */
/* 3. Reviews & complaints                                             */
/* ------------------------------------------------------------------ */

export const submitReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  punctuality: z.coerce.number().int().min(1).max(5),
  quality: z.coerce.number().int().min(1).max(5),
  behaviour: z.coerce.number().int().min(1).max(5),
  text: z.string().max(1000).default(""),
  customerImageUrl: z.string().url().optional().nullable(),
  videoUrl: z.string().url().optional().nullable(),
  displayName: z.string().trim().max(100).optional().nullable(),
});

export const fileComplaintSchema = z.object({
  bookingId: z.string().optional(),
  name: z.string().trim().min(2),
  phone: phoneSchema,
  category: z.string().trim().min(1),
  text: z.string().trim().min(10, "Describe the issue briefly"),
});

export const updateComplaintSchema = z.object({
  id: z.string().min(1),
  status: complaintStatusSchema.optional(),
  assignee: z.string().optional(),
  resolution: z.string().optional(),
});

/* ------------------------------------------------------------------ */
/* 4. Events (P2 — full launch)                                        */
/* ------------------------------------------------------------------ */

export const registerEventSchema = z.object({
  eventId: z.string().min(1),
  name: z.string().trim().min(2),
  phone: phoneSchema,
  category: z.string().trim().min(1), // includes T-shirt size suffix
  payOnline: z.boolean().default(true),
});

export const checkInRegistrationSchema = z.object({
  regId: z.string().min(1),
});

/* ------------------------------------------------------------------ */
/* 5. Store                                                           */
/* ------------------------------------------------------------------ */

export const placeOrderSchema = z.object({
  name: z.string().trim().min(2),
  phone: phoneSchema,
  items: z.array(z.object({ id: z.string().min(1), qty: z.coerce.number().int().min(1) })).min(1),
  paymentMethod: z.string().trim().min(1),
});

export const setOrderStatusSchema = z.object({
  orderId: z.string().min(1),
  status: orderStatusSchema,
});

/* ------------------------------------------------------------------ */
/* 6. Marketing campaigns                                              */
/* ------------------------------------------------------------------ */

export const createCampaignSchema = z.object({
  name: z.string().trim().min(1),
  audience: z.string().trim().min(1),
  message: z.string().trim().min(10),
  count: z.coerce.number().int().nonnegative(),
  channel: campaignChannelSchema,
});

/* ------------------------------------------------------------------ */
/* 6b. Free WhatsApp toolkit (admin-managed settings + templates)     */
/* ------------------------------------------------------------------ */

export const whatsappSettingsSchema = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().regex(/^\d{10,15}$/, "Enter a valid WhatsApp number with country code")),
  enabled: z.boolean().default(true),
  defaultMessage: z.string().trim().max(500).default(""),
  serviceMessages: z.record(z.string(), z.string().trim().max(500)).default({}),
});

export const whatsappTemplateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(80),
  shortcut: z.string().trim().max(24).optional().nullable(),
  body: z.string().trim().min(1, "Message text is required").max(1500),
});

export const whatsappTemplatePatchSchema = whatsappTemplateSchema.partial();

/* ------------------------------------------------------------------ */
/* 7. Auth                                                            */
/* ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email: z.string().regex(/^[^@\s]+@[^@\s]+$/, "Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

/* ------------------------------------------------------------------ */
/* Query / filter params (admin list endpoints)                        */
/* ------------------------------------------------------------------ */

export const bookingsQuerySchema = z.object({
  status: bookingStatusSchema.optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  q: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

export const phoneQuerySchema = z.object({
  phone: phoneSchema,
});
