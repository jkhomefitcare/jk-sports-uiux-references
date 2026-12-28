/**
 * Frontend DTOs — mirror docs/05-api-contracts.md + docs/04-database-schema.md.
 * These are the shapes the UI consumes. Server responses are expected to
 * match these exactly (snake_case from the DB, as documented).
 */

export type ServiceMode = "home" | "centre" | "hospital";
export type BookingStatus =
  | "new" | "confirmed" | "assigned" | "arrived"
  | "in_service" | "completed" | "departed" | "cancelled" | "pending_verification";
export type BookingSource = "website" | "whatsapp" | "phone";
export type PaymentStatus = "pending" | "paid" | "pending_owner_verification";
export type PaymentMethod = "cash" | "upi" | "online" | "none";
export type TherapistPref = "any" | "male" | "female";
export type ComplaintStatus = "new" | "review" | "assigned" | "resolved" | "closed";
export type OrderStatus = "new" | "confirmed" | "delivered";
export type CampaignChannel = "WhatsApp" | "SMS" | "Email";
export type ActivityKind =
  | "booking" | "assign" | "arrive" | "start" | "complete"
  | "review" | "complaint" | "payment" | "event" | "message" | "order";

/* ---------- Catalog ---------- */

export interface Service {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  emoji: string;
  pricePaise: number;
  durationMin: number;
  modes: ServiceMode[];
  imageUrl: string;
  description: string;
  includes: string[];
  benefits: string[];
  checklist: string[];
  badge?: string;
}

export interface Trainer {
  id: string;
  code: string;
  name: string;
  gender: "m" | "f";
  role: string;
  specialties: string[];
  serviceSlugs: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
  languages: string[];
  area: string;
  phone: string;
  jobsDone: number;
  offDuty: boolean;
  color: string;
  bio: string;
  photo?: string;
  areas?: string[];
  listed?: boolean;
  // Aliases present on public/DB trainer payloads
  services?: string[];
  exp?: number;
}

export type TrainerAvailability = "available" | "on_job" | "off";

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  emoji: string;
  stock: number;
  tint: string;
  blurb: string;
}

export interface EventItem {
  id: string;
  slug: string;
  name: string;
  type: "Competition" | "Workshop" | "Fitness Run" | "Challenge";
  feePaise: number;
  earlyBirdPaise?: number;
  earlyBirdDeadline?: string;
  date: string;
  deadline: string;
  venue: string;
  maxParticipants: number;
  baseRegistrations: number;
  imageUrl: string;
  description: string;
  categories: string[];
  highlights: string[];
}

/* ---------- Booking domain ---------- */

export interface BookingTimelineEntry {
  at: string;          // ISO-8601
  label: string;
  actorRole?: string;
}

export interface BookingReport {
  checklist: string[];
  notes: string;
}

export interface BookingReview {
  rating: number;
  punctuality: number;
  quality: number;
  behaviour: number;
  text: string;
  at: string;
}

export interface Booking {
  id: string;
  bookingNo: string;
  serviceId: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  address: string;
  area: string;
  mode: ServiceMode;
  date: string;          // YYYY-MM-DD (IST)
  time: string;          // HH:MM (IST)
  durationMin: number;
  pricePaise: number;
  discountPaise: number;
  couponCode?: string;
  therapistPref: TherapistPref;
  sameDay: boolean;
  notes: string;
  painAreas: string[];
  source: BookingSource;
  status: BookingStatus;
  trainerId?: string;
  createdAt: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  departedAt?: string;
  report?: BookingReport;
  review?: BookingReview;
  /** Timestamp (ISO) when the customer confirmed receipt of the session. */
  customerConfirmedAt?: string;
  /** Reason text for an emergency mid-session cancel. */
  cancelReason?: string;
  /** Who cancelled mid-session: "trainer" | "customer". */
  cancelledBy?: string;
  /** Scheduled follow-up timestamp (ISO). */
  followUpAt?: string;
  /** Whether the follow-up has been completed. */
  followUpDone?: boolean;
  /** Whether the session was a no-show. */
  noShow?: boolean;
  /** Flagged for refund review (e.g. paid emergency cancel). */
  refundFlag?: boolean;
  /** Terms version accepted at checkout. */
  termsVersion?: string;
  termsAcceptedAt?: string;
  privacyConsentAt?: string;
  privacyVersion?: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  razorpayOrderId?: string;
  timeline: BookingTimelineEntry[];
  plan?: { title: string; detail?: string }[];
  visitToken?: string;
  /** DEMO-ONLY: never returned by the live API. Present in demo mode for the prototype flow. */
  otp?: string;
  /** Customer-only end-of-session OTP, present only while in_service and
   *  only on the booking owner's DTO. Never sent to trainer/admin state. */
  endOtp?: string;
  /** Who ended the session: "trainer" | "owner". */
  endedBy?: string;
  /** Payout blocked pending owner review (short/partial/force-ended/disputed). */
  payoutHold?: boolean;
  /** Customer raised a concern during/just after the session. */
  disputeFlag?: boolean;
  /** Clerk user ID (user_…), populated after the guest signs up and their
   *  pre-sign-up bookings are linked to their account. */
  clerkUserId?: string;
  /** Guest identifier set at booking time for account-less bookings; stored
   *  in localStorage (jk-guest-id) so the same device can later link the
   *  booking to a new Clerk account. */
  guestId?: string;
  /** True while the booking has no linked Clerk account. Flipped to false
   *  after post-sign-up linking. */
  isGuest?: boolean;
  /** Email captured at booking time, used as a fallback matching key when
   *  linking a guest booking to a newly created Clerk account. */
  email?: string;
}

export interface Customer {
  id: string;
  code: string;
  name: string;
  phoneE164: string;
  area: string;
  address: string;
  notes: string;
  joinedAt: string;
}

export interface Complaint {
  id: string;
  complaintNo: string;
  bookingId?: string;
  name: string;
  phone: string;
  category: string;
  text: string;
  status: ComplaintStatus;
  assignee?: string;
  resolution?: string;
  createdAt: string;
}

export interface EventRegistration {
  id: string;
  regNo: string;
  eventId: string;
  name: string;
  phone: string;
  category: string;
  amountPaise: number;
  method?: string;
  razorpayOrderId?: string;
  checkedIn: boolean;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNo: string;
  name: string;
  phone: string;
  items: { id: string; qty: number }[];
  totalPaise: number;
  paymentMethod?: string;
  status: OrderStatus;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  audience: string;
  message: string;
  count?: number;
  delivered?: number;
  channel?: string;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  at: string;
  text: string;
  kind: ActivityKind;
}

/* ---------- Payments ---------- */

export interface RazorpayOrder {
  /** Null when the gateway isn't configured — client must fall back to pay-at-visit. */
  razorpayOrderId: string | null;
  keyId: string | null;
  amountPaise: number;
  currency: "INR";
  prefill: { name: string; contact: string };
}

/* ---------- Admin overview ---------- */

export interface AdminOverview {
  metrics: {
    newEnquiries: number;
    todaysBookings: number;
    activeServices: number;
    trainersAvailable: number;
    trainersTotal: number;
    totalCustomers: number;
    completedServices: number;
    pendingPaymentsPaise: number;
    openComplaints: number;
  };
  revenueLast7Days: { day: string; paise: number }[];
  todaysSchedule: Booking[];
  activity: ActivityItem[];
}

/* ---------- Likes & search ---------- */

export type LikeTarget = "service" | "trainer";

export interface Like {
  id: string;
  visitorId: string;
  targetType: LikeTarget;
  targetId: string;
  createdAt: string;
}

export interface ToggleLikeResult {
  liked: boolean;
  count: number;
}

export interface SearchCustomerResult {
  id: string;
  name: string;
  phone: string;
  area: string;
}

export interface SearchTrainerResult {
  id: string;
  name: string;
  role: string;
  area: string;
  specialties: string[];
}

