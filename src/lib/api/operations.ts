/**

 * Frontend API operations — the ONLY layer the UI imports for data.

 * Mirrors docs/05-api-contracts.md exactly. Each operation dispatches to:

 *   - "demo": the prototype localStorage store (src/lib/store.ts)

 *   - "http": the live API (/api/* routes, to be implemented server-side)

 *

 * When the backend lands, set NEXT_PUBLIC_DATA_MODE=http and these calls go

 * to the real server unchanged.

 */



import { dataMode } from "./mode";

import { httpGet, httpPost, httpPatch, httpPut, httpDelete } from "./http";

import type {

  Booking, Customer, Complaint, EventRegistration, Order, Campaign, ActivityItem,

  RazorpayOrder, AdminOverview, Trainer, ToggleLikeResult, SearchCustomerResult, SearchTrainerResult,


} from "./types";



/* ============================================================================

 * Demo implementation (prototype store)

 * ========================================================================== */



import {

  createBooking as demoCreateBooking,

  confirmBooking as demoConfirmBooking,

  cancelBooking as demoCancelBooking,

  assignTrainer as demoAssignTrainer,

  markArrived as demoMarkArrived,

  startService as demoStartService,

  completeService as demoCompleteService,

  markDeparted as demoMarkDeparted,

  submitReview as demoSubmitReview,

  fileComplaint as demoFileComplaint,

  placeOrder as demoPlaceOrder,

  registerEvent as demoRegisterEvent,

  checkInRegistration as demoCheckInRegistration,

  setOrderStatus as demoSetOrderStatus,

  sendCampaign as demoSendCampaign,
  getVisitorId as demoGetVisitorId,

} from "@/lib/store";

import { TRAINERS, PRODUCTS, EVENTS } from "@/lib/data";

import type { NewBooking } from "@/lib/store";

import type { BStatus } from "@/lib/data";



function bookingToDto(b: import("@/lib/store").Booking): Booking {

  return {

    id: b.id,

    bookingNo: b.id,

    serviceId: b.service,

    customerId: b.customerId,

    customerName: b.name,

    customerPhone: b.phone,

    address: b.address,

    area: b.area,

    mode: b.mode,

    date: b.date,

    time: b.time,

    durationMin: b.duration,

    pricePaise: Math.round((b.price - b.discount) * 100),

    discountPaise: Math.round(b.discount * 100),

    couponCode: b.coupon,

    therapistPref: b.therapistPref,

    sameDay: b.sameDay,

    notes: b.notes,

    painAreas: b.painAreas,

    source: b.source,

    status: b.status as Booking["status"],

    trainerId: b.trainerId,

    createdAt: new Date(b.createdAt).toISOString(),

    arrivedAt: b.arrivedAt ? new Date(b.arrivedAt).toISOString() : undefined,

    startedAt: b.startedAt ? new Date(b.startedAt).toISOString() : undefined,

    completedAt: b.completedAt ? new Date(b.completedAt).toISOString() : undefined,

    departedAt: b.departedAt ? new Date(b.departedAt).toISOString() : undefined,

    report: b.report,

    review: b.review ? { ...b.review, at: new Date(b.review.at).toISOString() } : undefined,

    paymentStatus: b.payment.status,

    paymentMethod: b.payment.mode,

    timeline: b.timeline.map((t) => ({ at: new Date(t.at).toISOString(), label: t.label })),

    otp: b.otp, // demo-only

    endOtp: b.status === "in_service" ? b.endOtp : undefined,
    endedBy: b.endedBy,
    payoutHold: b.payoutHold ?? false,
    disputeFlag: b.disputeFlag ?? false,

    customerConfirmedAt: b.customerConfirmedAt ? new Date(b.customerConfirmedAt).toISOString() : undefined,

    cancelReason: b.cancelReason ?? undefined,

    cancelledBy: b.cancelledBy ?? undefined,

    followUpAt: b.followUpAt ? new Date(b.followUpAt).toISOString() : undefined,

    followUpDone: b.followUpDone ?? false,

    noShow: b.noShow ?? false,

    refundFlag: b.refundFlag ?? false,

    termsVersion: b.termsVersion ?? undefined,

    termsAcceptedAt: b.termsAcceptedAt ? new Date(b.termsAcceptedAt).toISOString() : undefined,

    privacyConsentAt: b.privacyConsentAt ? new Date(b.privacyConsentAt).toISOString() : undefined,

    clerkUserId: b.clerkUserId ?? undefined,

    guestId: b.guestId ?? undefined,

    isGuest: b.isGuest ?? true,

    email: b.email ?? undefined,

  };

}



/* ============================================================================

 * Operations (dispatched)

 * ========================================================================== */



export interface CreateBookingInput {

  serviceSlug: string;

  mode: "home" | "centre" | "hospital";

  date: string;

  time: string;

  sameDay: boolean;

  therapistPref: "any" | "male" | "female";

  name: string;

  phone: string;

  address: string;

  area: string;

  notes?: string;

  painAreas?: string[];

  coupon?: string;

  payOnline: boolean;

  whatsappOptIn?: boolean;

  /** Mandatory Terms & Privacy consent (must be true to book). */
  acceptedTerms: true;

  termsVersion?: string;

  /** Origin channel; whatsapp bookings stay pending verification. */
  source?: "website" | "whatsapp" | "phone";

  /** Owner-only same-day cutoff override (ignored server-side for others). */
  sameDayOverride?: boolean;

  /** Guest identifier for account-less bookings. */
  guestId?: string;

  /** Email captured at booking time for post-sign-up account linking. */
  email?: string;

}



export async function createBooking(input: CreateBookingInput): Promise<{ booking: Booking; razorpayOrderId?: string | null; keyId?: string | null }> {

  if (dataMode() === "demo") {

    const b = demoCreateBooking(input as unknown as NewBooking);

    return { booking: bookingToDto(b), razorpayOrderId: `demo_order_${b.id}`, keyId: "rzp_test_demo" };

  }

  return httpPost<{ booking: Booking; razorpayOrderId?: string | null; keyId?: string | null }>("/api/bookings", input);

}



export async function confirmBooking(bookingId: string): Promise<void> {

  if (dataMode() === "demo") return demoConfirmBooking(bookingId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/confirm");

}



export async function cancelBooking(bookingId: string, reason?: string): Promise<void> {

  if (dataMode() === "demo") return demoCancelBooking(bookingId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/cancel", { reason });

}

/** Customer free-cancel: only while unassigned AND within 24h of booking creation. */
export async function cancelBookingByCustomer(bookingId: string, input: { reason?: string }): Promise<void> {

  if (dataMode() === "demo") return demoCancelBooking(bookingId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/customer-cancel", input);

}



export async function assignTrainer(bookingId: string, trainerId: string): Promise<void> {

  if (dataMode() === "demo") return demoAssignTrainer(bookingId, trainerId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/assign", { trainerId });

}



export async function markArrived(bookingId: string, otp: string): Promise<void> {

  if (dataMode() === "demo") {

    const ok = demoMarkArrived(bookingId, otp);

    if (!ok) throw new Error("wrong_otp");

    return;

  }

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/arrived", { otp });

}



export async function startService(bookingId: string): Promise<void> {

  if (dataMode() === "demo") return demoStartService(bookingId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/start");

}



export async function completeService(

  bookingId: string,

  input: { checklist: string[]; notes?: string; otp: string; collected?: "cash" | "upi"; photos?: string[]; geo?: { lat: number; lng: number } | null },

): Promise<void> {

  if (dataMode() === "demo") {

    const ok = demoCompleteService(bookingId, { checklist: input.checklist, notes: input.notes ?? "" }, input.otp, input.collected);

    if (!ok) throw new Error("wrong_otp");

    return;

  }

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/complete", input);

}



export async function markDeparted(bookingId: string): Promise<void> {

  if (dataMode() === "demo") return demoMarkDeparted(bookingId);

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/depart");

}



export async function confirmCustomerReceipt(bookingId: string): Promise<void> {
  if (dataMode() === "demo") {
    const { confirmCustomerReceipt: demoConfirmCustomerReceipt } = await import("@/lib/store");
    return demoConfirmCustomerReceipt(bookingId);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/confirm-receipt");
}

/** Customer raises a concern (trainer left early, etc.) — holds payout, never ends the session. */
export async function reportSessionDispute(bookingId: string, reason: string): Promise<void> {
  if (dataMode() === "demo") {
    const { reportSessionDispute: demoDispute } = await import("@/lib/store");
    return demoDispute(bookingId, reason);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/dispute", { reason });
}

/** Owner force-ends a stuck/live session (always payout-held for review). */
export async function forceEndSession(bookingId: string, reason: string): Promise<void> {
  if (dataMode() === "demo") {
    const { forceEndSession: demoForceEnd } = await import("@/lib/store");
    return demoForceEnd(bookingId, reason);
  }
  return httpPost("/api/admin/bookings/" + encodeURIComponent(bookingId) + "/force-end", { reason });
}

/** Owner holds/releases payout on a departed session after review. */
export async function setSessionPayoutHold(bookingId: string, hold: boolean, reason?: string): Promise<void> {
  if (dataMode() === "demo") {
    const { setSessionPayoutHold: demoSetHold } = await import("@/lib/store");
    return demoSetHold(bookingId, hold, reason);
  }
  return httpPost("/api/admin/bookings/" + encodeURIComponent(bookingId) + "/payout-hold", { hold, reason });
}

export async function cancelEmergency(bookingId: string, reason: string, cancelledBy: "trainer" | "customer"): Promise<void> {
  if (dataMode() === "demo") {
    const { cancelEmergency: demoCancelEmergency } = await import("@/lib/store");
    return demoCancelEmergency(bookingId, reason, cancelledBy);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/cancel-emergency", { reason });
}

/** Log a customer-requested in-app session extension (+15/+30 min, pro-rata). */
export async function extendBookingSession(bookingId: string, extraMinutes: 15 | 30): Promise<{ durationMin: number; pricePaise: number; extensionPaise: number }> {
  if (dataMode() === "demo") {
    const { extendBookingSession: demoExtend } = await import("@/lib/store");
    const r = demoExtend(bookingId, extraMinutes);
    if (!r.ok) throw new Error("bad_status_transition");
    return { durationMin: r.durationMin ?? 0, pricePaise: Math.round((r.price ?? 0) * 100), extensionPaise: Math.round((r.extensionRupees ?? 0) * 100) };
  }
  return httpPost<{ durationMin: number; pricePaise: number; extensionPaise: number }>("/api/bookings/" + encodeURIComponent(bookingId) + "/extend", { extraMinutes });
}

/** Digitally accept the current Trainer Partner Agreement (trainer-app gate). */
export async function acceptTrainerAgreement(): Promise<void> {
  if (dataMode() === "demo") {
    const { acceptTrainerAgreement: demoAccept, getSnapshotState } = await import("@/lib/store");
    const { TRAINER_AGREEMENT_VERSION } = await import("@/lib/legal");
    const st = getSnapshotState();
    demoAccept(st.activeTrainerId, { agreementVersion: TRAINER_AGREEMENT_VERSION, agreementAcceptedAt: Date.now() });
    return;
  }
  await httpPost("/api/trainer/accept-agreement", { accepted: true });
}

/* ---------- Follow-up, no-show, quality ---------- */

export async function scheduleFollowUp(bookingId: string, followUpAt: string): Promise<void> {
  if (dataMode() === "demo") {
    const { scheduleFollowUp: demoScheduleFollowUp } = await import("@/lib/store");
    return demoScheduleFollowUp(bookingId, followUpAt);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/follow-up", { followUpAt });
}

export async function markFollowUpDone(bookingId: string): Promise<void> {
  if (dataMode() === "demo") {
    const { markFollowUpDone: demoMarkFollowUpDone } = await import("@/lib/store");
    return demoMarkFollowUpDone(bookingId);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/follow-up/done");
}

export async function markNoShow(bookingId: string, reason: string): Promise<void> {
  if (dataMode() === "demo") {
    const { markNoShow: demoMarkNoShow } = await import("@/lib/store");
    return demoMarkNoShow(bookingId, reason);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/no-show", { reason });
}

export async function markRefundFlag(bookingId: string, flag: boolean): Promise<void> {
  if (dataMode() === "demo") {
    const { markRefundFlag: demoMarkRefundFlag } = await import("@/lib/store");
    return demoMarkRefundFlag(bookingId, flag);
  }
  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/refund-flag", { flag });
}

export interface FollowUpRow {
  id: string;
  bookingNo: string;
  customerName: string;
  customerPhone: string;
  trainerId: string | null;
  followUpAt: string | null;
  status: string | null;
  rating: number | null;
}

export async function getFollowUps(): Promise<FollowUpRow[]> {
  if (dataMode() === "demo") return [];
  // Route wraps the list: GET /api/admin/follow-ups -> { followUps: [...] }
  const res = await httpGet<FollowUpRow[] | { followUps: FollowUpRow[] }>("/api/admin/follow-ups");
  return Array.isArray(res) ? res : (res?.followUps ?? []);
}

export async function computeSessionQuality(bookingId: string): Promise<{ ok: boolean; score: number; flags: string[]; totalItems: number; dualDone: number; formDeduction: number; rating: number | null } | null> {
  if (dataMode() === "demo") return null;
  return httpGet<{ ok: boolean; score: number; flags: string[]; totalItems: number; dualDone: number; formDeduction: number; rating: number | null }>(`/api/bookings/${encodeURIComponent(bookingId)}/quality`);
}

export async function getBookingsByPhone(phone: string): Promise<Booking[]> {

  if (dataMode() === "demo") {

    const { getBookingsForPhone } = await import("@/lib/store");

    return getBookingsForPhone(phone).map(bookingToDto);

  }

  return httpGet<Booking[]>("/api/bookings?phone=" + encodeURIComponent(phone));

}


export interface LinkGuestBookingsResult {
  linked: number;
}

export async function linkGuestBookings(input: {
  clerkUserId: string;
  guestId: string | null;
  email: string | null;
}): Promise<LinkGuestBookingsResult> {

  if (dataMode() === "demo") {
    const { linkGuestBookings: demoLink } = await import("@/lib/store");
    return demoLink(input.clerkUserId, input.guestId, input.email);
  }

  return httpPost<LinkGuestBookingsResult>("/api/bookings/link-guest", input);

}

export async function getBookingsByClerkUserId(clerkUserId: string): Promise<Booking[]> {

  if (dataMode() === "demo") {
    const { getBookingsForClerkUserId } = await import("@/lib/store");
    return getBookingsForClerkUserId(clerkUserId).map(bookingToDto);
  }

  return httpGet<Booking[]>("/api/bookings?clerkUserId=" + encodeURIComponent(clerkUserId));

}



export async function submitReview(

  bookingId: string,

  input: { rating: number; punctuality: number; quality: number; behaviour: number; text?: string; customerImageUrl?: string | null; videoUrl?: string | null; displayName?: string | null },

): Promise<void> {

  if (dataMode() === "demo") return demoSubmitReview(bookingId, { text: input.text ?? "", ...input });

  return httpPost("/api/reviews", { bookingId, ...input });

}


/* ---------------------------------- admin: reviews ---------------------------------- */

export interface AdminReviewRow {
  id: string;
  bookingId: string;
  bookingNo: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  trainerName: string | null;
  rating: number;
  text: string | null;
  customerImageUrl: string | null;
  videoUrl: string | null;
  isFeatured: boolean;
  displayName: string | null;
  createdAt: string | null;
}

export async function listAdminReviews(): Promise<AdminReviewRow[]> {
  if (dataMode() === "demo") return [];
  return httpGet<AdminReviewRow[]>("/api/admin/reviews");
}

export async function updateReview(id: string, patch: { isFeatured?: boolean; displayName?: string | null }): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPatch(`/api/admin/reviews/${encodeURIComponent(id)}`, patch);
}

export async function deleteReview(id: string): Promise<void> {
  if (dataMode() === "demo") return;
  await httpDelete(`/api/admin/reviews/${encodeURIComponent(id)}`);
}



export async function fileComplaint(

  input: { bookingId?: string; name: string; phone: string; category: string; text: string },

): Promise<Complaint> {

  if (dataMode() === "demo") return demoFileComplaint(input) as unknown as Complaint;

  return httpPost<Complaint>("/api/complaints", input);

}



export async function placeOrder(

  input: { name: string; phone: string; items: { id: string; qty: number }[]; paymentMethod: string },

): Promise<Order> {

  if (dataMode() === "demo") return demoPlaceOrder({ name: input.name, phone: input.phone, items: input.items, payment: input.paymentMethod }) as unknown as Order;

  return httpPost<Order>("/api/orders", input);

}



export async function registerEvent(

  input: { eventId: string; name: string; phone: string; category: string; payOnline?: boolean; razorpayOrderId?: string },

): Promise<{ registration: EventRegistration; razorpayOrderId?: string; keyId?: string; amountPaise?: number }> {

  if (dataMode() === "demo") {

    const ev = EVENTS.find((e) => e.id === input.eventId);

    const r = demoRegisterEvent({

      eventId: input.eventId, name: input.name, phone: input.phone,

      category: input.category, amount: ev?.fee ?? 0, method: "UPI",

    }) as unknown as EventRegistration;

    return { registration: r, razorpayOrderId: undefined };

  }

  return httpPost<{ registration: EventRegistration; razorpayOrderId?: string; keyId?: string; amountPaise?: number }>("/api/events/register", input);

}



export async function checkInRegistration(regId: string): Promise<void> {

  if (dataMode() === "demo") return demoCheckInRegistration(regId);

  return httpPost("/api/events/registrations/" + encodeURIComponent(regId) + "/checkin");

}



export async function setOrderStatus(orderId: string, status: "new" | "confirmed" | "delivered"): Promise<void> {

  if (dataMode() === "demo") return demoSetOrderStatus(orderId, status);

  return httpPatch("/api/orders/" + encodeURIComponent(orderId), { status });

}



export async function sendCampaign(

  input: { name: string; audience: string; message: string; count: number; channel: string },

): Promise<Campaign> {

  if (dataMode() === "demo") return demoSendCampaign(input) as unknown as Campaign;

  return httpPost<Campaign>("/api/campaigns", input);

}



/* ---------- Payments ---------- */



export async function createPaymentOrder(bookingNo: string, amountPaise: number): Promise<RazorpayOrder> {

  if (dataMode() === "demo") {

    return { razorpayOrderId: "demo_order_" + bookingNo, keyId: "rzp_test_demo", amountPaise, currency: "INR", prefill: { name: "", contact: "" } };

  }

  return httpPost<RazorpayOrder>("/api/payments/order", { bookingNo, amountPaise });

}



export async function verifyPayment(input: { orderId: string; paymentId: string; signature: string }): Promise<void> {

  if (dataMode() === "demo") return;

  return httpPost("/api/payments/verify", input);

}



/* ---------- Auth ---------- */



/* ---------- Admin reads ---------- */



export async function getAdminOverview(): Promise<AdminOverview> {

  if (dataMode() === "demo") {

    const { useDemo } = await import("@/lib/store");

    return {

      metrics: { newEnquiries: 0, todaysBookings: 0, activeServices: 0, trainersAvailable: 0, trainersTotal: TRAINERS.length, totalCustomers: 0, completedServices: 0, pendingPaymentsPaise: 0, openComplaints: 0 },

      revenueLast7Days: [],

      todaysSchedule: [],

      activity: [],

    };

  }

  return httpGet<AdminOverview>("/api/admin/overview");

}



export async function getTrainers(): Promise<Trainer[]> {

  if (dataMode() === "demo") return TRAINERS as unknown as Trainer[];

  return httpGet<Trainer[]>("/api/admin/trainers");

}

/** Public listed trainers for the Care Team page (no auth). */
export async function getPublicTrainers(): Promise<Trainer[]> {
  if (dataMode() === "demo") {
    return TRAINERS.map((t) => ({
      ...(t as unknown as Trainer),
      code: t.id,
      serviceSlugs: t.services,
      experienceYears: t.exp,
      reviewCount: t.reviews,
      areas: [t.area],
      listed: true,
    })) as Trainer[];
  }
  return httpGet<Trainer[]>("/api/trainers");
}

/** Scoped trainer-app state (own bookings/profile only). */
export async function getTrainerState(): Promise<AdminState> {
  if (dataMode() === "demo") {
    const { getSnapshotState } = await import("@/lib/store");
    return getSnapshotState();
  }
  return cachedState("trainer", () => httpGet<AdminState>("/api/trainer/state"));
}

/** Trainer self-claims an open job (http) or takes it via demo assign. */
export async function claimJob(bookingId: string, trainerId?: string): Promise<void> {
  if (dataMode() === "demo") {
    if (!trainerId) return;
    const { assignTrainer: demoAssign } = await import("@/lib/store");
    demoAssign(bookingId, trainerId);
    return;
  }
  await httpPost("/api/trainer/claim", { bookingId });
}

/** Owner marks a trainer's completed unpaid jobs as paid out. */
export async function markTrainerPaid(id: string): Promise<{ count: number; totalRupees: number }> {
  if (dataMode() === "demo") return { count: 0, totalRupees: 0 };
  return httpPost<{ count: number; totalRupees: number }>("/api/admin/trainers/" + encodeURIComponent(id) + "/payout", {});
}

/* ------------------------------ workouts ------------------------------ */

export interface ExerciseRow {
  id: string;
  slug?: string | null;
  name: string;
  category: string;
  subcategory?: string | null;
  targetAreas: string[];
  description?: string | null;
  cues?: string | null;
  commonErrors: string[];
  difficulty: string;
  mediaUrl?: string | null;
  active: boolean;
}

const DEMO_EXERCISES: ExerciseRow[] = [
  { id: "demo-1", name: "March in Place", category: "Warmup", subcategory: "General", targetAreas: ["Legs"], cues: "Stand tall, swing arms", commonErrors: ["Slouching"], difficulty: "beginner", active: true, mediaUrl: "/exercises/march-in-place.svg" },
  { id: "demo-2", name: "Suryanamaskar Sequence", category: "Warmup", subcategory: "Suryanamaskar", targetAreas: ["Full body"], cues: "Move step by step with breath", commonErrors: ["Rushing steps"], difficulty: "intermediate", active: true },
  { id: "demo-3", name: "Wall Push-up", category: "Pushup", subcategory: "Wall", targetAreas: ["Chest", "Shoulders"], cues: "Straight line head to heels", commonErrors: ["Elbows flaring"], difficulty: "beginner", active: true },
  { id: "demo-4", name: "Standard Push-up", category: "Pushup", subcategory: "Standard", targetAreas: ["Chest", "Core"], cues: "Straight plank line", commonErrors: ["Sagging hips", "Half reps"], difficulty: "intermediate", active: true },
  { id: "demo-5", name: "Bodyweight Squat", category: "Strength", subcategory: "Squat", targetAreas: ["Legs", "Glutes"], cues: "Knees track over toes", commonErrors: ["Knees caving inward"], difficulty: "beginner", active: true, mediaUrl: "/exercises/bodyweight-squat.svg" },
  { id: "demo-6", name: "Glute Bridge", category: "Strength", subcategory: "Hip", targetAreas: ["Glutes"], cues: "Squeeze at top", commonErrors: ["Lower-back arch"], difficulty: "beginner", active: true, mediaUrl: "/exercises/glute-bridge.svg" },
  { id: "demo-7", name: "Wall Push-up", category: "Pushup", subcategory: "Wall", targetAreas: ["Chest", "Arms"], cues: "Body straight, hands on wall", commonErrors: ["Bending at hips"], difficulty: "beginner", active: true, mediaUrl: "/exercises/wall-pushup.svg" },
  { id: "demo-8", name: "Forearm Plank", category: "Strength", subcategory: "Core", targetAreas: ["Core"], cues: "Elbows under shoulders, squeeze glutes", commonErrors: ["Hips sagging"], difficulty: "intermediate", active: true, mediaUrl: "/exercises/forearm-plank.svg" },
  { id: "demo-9", name: "Single-Leg Stand", category: "Balance", subcategory: "Static", targetAreas: ["Ankles", "Core"], cues: "Soft knee, eyes forward", commonErrors: ["Looking down"], difficulty: "beginner", active: true, mediaUrl: "/exercises/single-leg-stand.svg" },
  { id: "demo-10", name: "Seated Hamstring Stretch", category: "Mobility", subcategory: "Hamstring", targetAreas: ["Hamstrings"], cues: "Hinge at hips, flat back", commonErrors: ["Rounding back"], difficulty: "beginner", active: true, mediaUrl: "/exercises/seated-hamstring-stretch.svg" },
];

export async function listExercises(opts: { category?: string } = {}): Promise<ExerciseRow[]> {
  if (dataMode() === "demo") {
    return opts.category ? DEMO_EXERCISES.filter((e) => e.category === opts.category) : DEMO_EXERCISES;
  }
  const qs = opts.category ? `?category=${encodeURIComponent(opts.category)}` : "";
  return httpGet<ExerciseRow[]>(`/api/admin/exercises${qs}`);
}

export async function createExercise(input: {
  name: string; category: string; subcategory?: string; targetAreas?: string[];
  description?: string; cues?: string; commonErrors?: string[]; difficulty?: string; mediaUrl?: string;
}): Promise<ExerciseRow> {
  if (dataMode() === "demo") {
    return { id: `demo-${Date.now()}`, name: input.name, category: input.category, targetAreas: input.targetAreas ?? [], commonErrors: input.commonErrors ?? [], difficulty: input.difficulty ?? "beginner", active: true };
  }
  return httpPost<ExerciseRow>("/api/admin/exercises", input);
}

export async function updateExerciseRow(id: string, patch: Partial<ExerciseRow>): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPatch(`/api/admin/exercises/${encodeURIComponent(id)}`, patch);
}

export async function deactivateExercise(id: string): Promise<void> {
  if (dataMode() === "demo") return;
  await httpDelete(`/api/admin/exercises/${encodeURIComponent(id)}`);
}

export async function getBookingWorkout(bookingId: string): Promise<import("@/lib/store").WorkoutDto | null> {
  if (dataMode() === "demo") return null;
  return httpGet<import("@/lib/store").WorkoutDto | null>(`/api/admin/bookings/${encodeURIComponent(bookingId)}/workout`);
}

export async function upsertBookingWorkout(
  bookingId: string,
  payload: {
    title?: string; scheduledDate?: string | null;
    items: { exerciseId?: string; name?: string; category?: string; subcategory?: string; sets?: number | null; reps?: number | null; durationSec?: number | null; restSec?: number | null; cues?: string | null; targetAreas?: string[]; mediaUrl?: string | null }[];
  },
): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPut(`/api/admin/bookings/${encodeURIComponent(bookingId)}/workout`, payload);
}

export async function completeWorkoutItem(itemId: string, as: "trainer" | "customer"): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPost(`/api/workouts/items/${encodeURIComponent(itemId)}/complete`, { as });
}

export async function addWorkoutError(
  itemId: string,
  payload: { tags: string[]; severity: "minor" | "moderate" | "major"; notes?: string },
): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPost(`/api/workouts/items/${encodeURIComponent(itemId)}/errors`, payload);
}

/* ---------------------------------- workout plan templates ---------------------------------- */

export interface WorkoutPlanTemplate {
  id: string;
  name: string;
  category: string;
  description: string | null;
  dayCount: number;
  isActive: boolean;
  coverImageUrl: string | null;
  sourcePdfUrl: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  itemCount?: number;
}

export interface WorkoutPlanItem {
  id: string;
  templateId: string;
  position: number;
  exerciseId: string | null;
  name: string;
  category: string;
  subcategory: string | null;
  sets: number | null;
  reps: number | null;
  durationSec: number | null;
  restSec: number | null;
  cues: string | null;
  targetAreas: string[];
  mediaUrl: string | null;
  dayOfWeek: number | null;
  isWarmup: boolean;
  isCoolDown: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function listWorkoutPlanTemplates(includeInactive = false): Promise<WorkoutPlanTemplate[]> {
  if (dataMode() === "demo") return [];
  const qs = includeInactive ? "?include_inactive=true" : "";
  return httpGet<WorkoutPlanTemplate[]>(`/api/admin/workout-plans${qs}`);
}

export async function getWorkoutPlanTemplate(id: string): Promise<{ template: WorkoutPlanTemplate; items: WorkoutPlanItem[] } | null> {
  if (dataMode() === "demo") return null;
  return httpGet<{ template: WorkoutPlanTemplate; items: WorkoutPlanItem[] } | null>(`/api/admin/workout-plans/${encodeURIComponent(id)}`);
}

export async function createWorkoutPlanTemplate(input: {
  name: string; category?: string; description?: string; dayCount?: number; isActive?: boolean;
  coverImageUrl?: string | null; sourcePdfUrl?: string | null;
}): Promise<WorkoutPlanTemplate> {
  if (dataMode() === "demo") return { id: `demo-${Date.now()}`, ...input, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as any;
  return httpPost<WorkoutPlanTemplate>("/api/admin/workout-plans", input);
}

export async function updateWorkoutPlanTemplate(id: string, patch: Partial<{
  name: string; category: string; description: string | null; dayCount: number; isActive: boolean;
  coverImageUrl: string | null; sourcePdfUrl: string | null;
}>): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPatch(`/api/admin/workout-plans/${encodeURIComponent(id)}`, patch);
}

export async function deleteWorkoutPlanTemplate(id: string): Promise<void> {
  if (dataMode() === "demo") return;
  await httpDelete(`/api/admin/workout-plans/${encodeURIComponent(id)}`);
}

export async function upsertWorkoutPlanItems(templateId: string, items: {
  name: string; category?: string; subcategory?: string | null; exerciseId?: string | null;
  sets?: number | null; reps?: number | null; durationSec?: number | null; restSec?: number | null;
  cues?: string | null; targetAreas?: string[]; mediaUrl?: string | null; dayOfWeek?: number | null;
  isWarmup?: boolean; isCoolDown?: boolean;
}[]): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPost(`/api/admin/workout-plans/${encodeURIComponent(templateId)}/items`, items);
}

export async function applyWorkoutPlanTemplate(bookingId: string, templateId: string): Promise<{ assignmentId: string; template: WorkoutPlanTemplate }> {
  if (dataMode() === "demo") return { assignmentId: `demo-${Date.now()}`, template: { id: templateId, name: "Demo", category: "General", description: null, dayCount: 1, isActive: true, coverImageUrl: null, sourcePdfUrl: null, createdBy: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } };
  return httpPut<{ assignmentId: string; template: WorkoutPlanTemplate }>(`/api/admin/workout-plans/${encodeURIComponent(templateId)}/apply`, { bookingId });
}


export type CustomerWorkout = import("@/lib/store").WorkoutDto & {
  bookingId: string; bookingStatus: string; date: string; service: string;
};

export async function getCustomerWorkouts(): Promise<CustomerWorkout[]> {
  if (dataMode() === "demo") return [];
  return httpGet<CustomerWorkout[]>("/api/customer/workouts");
}

/** Owner-only panel-access toggles for a trainer's linked Clerk login. */
export async function setTrainerAccess(
  id: string,
  action: "trainer-on" | "trainer-off" | "admin-grant" | "admin-revoke" | "suspend" | "unsuspend",
): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPost("/api/admin/trainers/" + encodeURIComponent(id) + "/access", { action });
}



/* ---------- Admin state bundle (dashboard + list pages) ---------- */



/**

 * Admin/trainer surfaces consume the full operational state. In demo mode

 * this is exactly the prototype store's State (same shape — pages keep

 * working unchanged). When the backend ships, the /api/admin/state route must

 * return this same shape (documented in 05-api-contracts.md).

 */

import type { State as AdminState } from "@/lib/store";

export type { AdminState };



/* Shared in-flight dedupe: layout + pages mount separate useAdminData hooks,
   but must share ONE fetch while it is pending so pages never render
   demo-fallback data (there is none in http mode). There is deliberately NO
   time-based memoization/retry window: the entry is dropped as soon as the
   request settles (success or failure) and on jk:data-changed (mutations),
   so an errored mount never pins a stale rejected promise. */
let stateCache: { key: string; promise: Promise<AdminState> } | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("jk:data-changed", () => { stateCache = null; });
}
function cachedState(key: string, fetcher: () => Promise<AdminState>): Promise<AdminState> {
  if (stateCache && stateCache.key === key) return stateCache.promise;
  const promise = fetcher();
  stateCache = { key, promise };
  const drop = () => { if (stateCache?.promise === promise) stateCache = null; };
  promise.then(drop, drop);
  return promise;
}

export async function getAdminState(): Promise<AdminState> {

  if (dataMode() === "demo") {

    const { getSnapshotState } = await import("@/lib/store");

    return getSnapshotState();

  }

  return cachedState("admin", () => httpGet<AdminState>("/api/admin/state"));

}





export function getVisitorId(): string {

  if (dataMode() === "demo") {

    return demoGetVisitorId();

  }

  if (typeof window !== "undefined") {

    return window.localStorage.getItem("jk-visitor-id") ?? "anon";

  }

  return "anon";

}



export async function toggleLike(input: { visitorId: string; targetType: "service" | "trainer"; targetId: string }): Promise<ToggleLikeResult> {

  if (dataMode() === "demo") {

    const { toggleLike: demoToggleLike } = await import("@/lib/store");

    return demoToggleLike(input);

  }

  return httpPost<ToggleLikeResult>("/api/likes", input);

}

export async function isLiked(input: { visitorId: string; targetType: "service" | "trainer"; targetId: string }): Promise<boolean> {

  if (dataMode() === "demo") {

    const { isLiked: demoIsLiked } = await import("@/lib/store");

    return demoIsLiked(input);

  }

  const res = await httpGet<{ liked: boolean }>("/api/likes?visitorId=" + encodeURIComponent(input.visitorId) + "&targetType=" + input.targetType + "&targetId=" + encodeURIComponent(input.targetId));

  return res.liked;

}

export async function likeCount(input: { targetType: "service" | "trainer"; targetId: string }): Promise<number> {

  if (dataMode() === "demo") {

    const { likeCount: demoLikeCount } = await import("@/lib/store");

    return demoLikeCount(input);

  }

  const res = await httpGet<{ count: number }>("/api/likes?targetType=" + input.targetType + "&targetId=" + encodeURIComponent(input.targetId));

  return res.count;

}

export interface PublicReviewItem {
  id: string;
  serviceSlug: string;
  serviceName: string;
  rating: number;
  text: string;
  at?: string;
  customerImageUrl?: string;
  videoUrl?: string;
  displayName?: string;
  isFeatured?: boolean;
}

export interface PublicReviews {
  overall: { count: number; avg: number };
  byService: Record<string, { count: number; avg: number }>;
  items: PublicReviewItem[];
  sessionsDelivered: number;
  trainerCount: number;
}

/** Public review aggregates (trust surface) — used by ReviewsSection / ServiceRating / RealStats. */
export async function getPublicReviews(featuredOnly = false): Promise<PublicReviews> {
  return httpGet<PublicReviews>(`/api/reviews${featuredOnly ? "?featuredOnly=true" : ""}`);
}

/* ------------------------------------------------------------------ */
/* Admin: products / customers / events CRUD (owner)                  */
/* ------------------------------------------------------------------ */

export interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  pricePaise: number;
  mrpPaise: number;
  emoji?: string | null;
  imageUrl?: string | null;
  stock: number;
  tint?: string | null;
  blurb?: string | null;
  active: boolean;
}

export interface AdminEventRow {
  id: string;
  slug: string | null;
  name: string;
  type: string;
  feePaise: number;
  date: string;
  deadline: string;
  venue: string;
  maxParticipants: number;
  imageUrl?: string | null;
  description?: string | null;
  categories?: string[] | null;
  highlights?: string[] | null;
  baseRegistrations?: number | null;
  active: boolean | null;
}

export async function listAdminProducts(): Promise<AdminProductRow[]> {
  if (dataMode() === "demo") {
    const { PRODUCTS } = await import("@/lib/data");
    return PRODUCTS.map((p) => ({
      id: p.id,
      slug: p.id,
      name: p.name,
      category: p.category,
      pricePaise: Math.round(p.price * 100),
      mrpPaise: Math.round(p.mrp * 100),
      emoji: p.emoji,
      stock: p.stock,
      tint: p.tint ?? null,
      blurb: p.blurb ?? null,
      active: true,
    }));
  }
  return httpGet<AdminProductRow[]>("/api/admin/products");
}

export async function createProduct(input: { name: string; category: string; pricePaise: number; mrpPaise: number; emoji?: string; imageUrl?: string; stock?: number; blurb?: string }): Promise<AdminProductRow> {
  if (dataMode() === "demo") {
    const now = Date.now();
    return {
      id: `prod-${now}`,
      slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: input.name,
      category: input.category,
      pricePaise: input.pricePaise,
      mrpPaise: input.mrpPaise,
      emoji: input.emoji ?? "",
      imageUrl: input.imageUrl ?? null,
      stock: input.stock ?? 0,
      blurb: input.blurb ?? null,
      active: true,
    };
  }
  return httpPost<AdminProductRow>("/api/admin/products", input);
}

export async function updateProductStock(id: string, stock: number): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  return httpPatch<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, { stock });
}

export async function updateProduct(
  id: string,
  patch: Partial<{ name: string; category: string; pricePaise: number; mrpPaise: number; emoji: string; imageUrl: string | null; stock: number; blurb: string | null; active: boolean }>,
): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  return httpPatch<{ ok: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, patch);
}

/** Public store catalog (active products). */
export async function getPublicProducts(): Promise<AdminProductRow[]> {
  if (dataMode() === "demo") {
    const { PRODUCTS } = await import("@/lib/data");
    return PRODUCTS.map((p) => ({
      id: p.id,
      slug: p.id,
      name: p.name,
      category: p.category,
      pricePaise: Math.round(p.price * 100),
      mrpPaise: Math.round(p.mrp * 100),
      emoji: p.emoji,
      imageUrl: undefined,
      stock: p.stock,
      tint: p.tint ?? null,
      blurb: p.blurb ?? null,
      active: true,
    }));
  }
  return httpGet<AdminProductRow[]>("/api/products");
}

/* ------------------------------------------------------------------ */
/* Admin: services / prices CRUD (owner)                              */
/* ------------------------------------------------------------------ */

export interface AdminServiceRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  emoji: string;
  pricePaise: number;
  durationMin: number;
  modes: string[];
  imageUrl: string;
  description: string;
  includes: string[];
  benefits: string[];
  checklist: string[];
  badge?: string | null;
  category: string;
  isOffer: boolean;
  active: boolean;
}

/** All services including inactive — admin only. */
export async function listAdminServices(): Promise<AdminServiceRow[]> {
  if (dataMode() === "demo") {
    const { SERVICES } = await import("@/lib/data");
    return SERVICES.map((s) => ({
      id: s.id,
      slug: s.id,
      name: s.name,
      tagline: s.tagline,
      emoji: s.emoji,
      pricePaise: Math.round(s.price * 100),
      durationMin: s.duration,
      modes: s.modes,
      imageUrl: s.image,
      description: s.description,
      includes: s.includes,
      benefits: s.benefits,
      checklist: s.checklist,
      badge: s.badge ?? null,
      category: s.category,
      isOffer: s.isOffer ?? false,
      active: true,
    }));
  }
  return httpGet<AdminServiceRow[]>("/api/admin/services");
}

export async function createService(input: {
  slug: string;
  name: string;
  tagline: string;
  emoji: string;
  pricePaise: number;
  durationMin: number;
  modes: string[];
  imageUrl: string;
  description: string;
  includes: string[];
  benefits: string[];
  checklist: string[];
  badge?: string | null;
  category?: string;
  isOffer?: boolean;
  active?: boolean;
}): Promise<AdminServiceRow> {
  if (dataMode() === "demo") {
    return {
      id: `svc-${Date.now()}`,
      slug: input.slug,
      name: input.name,
      tagline: input.tagline,
      emoji: input.emoji,
      pricePaise: input.pricePaise,
      durationMin: input.durationMin,
      modes: input.modes,
      imageUrl: input.imageUrl,
      description: input.description,
      includes: input.includes,
      benefits: input.benefits,
      checklist: input.checklist,
      badge: input.badge ?? null,
      category: input.category ?? "Therapy",
      isOffer: input.isOffer ?? false,
      active: input.active ?? true,
    };
  }
  return httpPost<AdminServiceRow>("/api/admin/services", input);
}

export async function updateService(
  id: string,
  patch: Partial<{
    name: string;
    tagline: string;
    emoji: string;
    pricePaise: number;
    durationMin: number;
    modes: string[];
    imageUrl: string;
    description: string;
    includes: string[];
    benefits: string[];
    checklist: string[];
    badge: string | null;
    category: string;
    isOffer: boolean;
    active: boolean;
  }>,
): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  return httpPatch<{ ok: boolean }>(`/api/admin/services/${encodeURIComponent(id)}`, patch);
}

export async function toggleServiceActive(id: string, active: boolean): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  await httpPatch(`/api/admin/services/${encodeURIComponent(id)}`, { active });
  return { ok: true };
}

export async function toggleServiceOffer(id: string, isOffer: boolean): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  await httpPatch(`/api/admin/services/${encodeURIComponent(id)}`, { isOffer });
  return { ok: true };
}

/** Public active service catalog — no auth, used by the public site. */
export async function getPublicServices(): Promise<AdminServiceRow[]> {
  if (dataMode() === "demo") {
    const { SERVICES } = await import("@/lib/data");
    return SERVICES.map((s) => ({
      id: s.id,
      slug: s.id,
      name: s.name,
      tagline: s.tagline,
      emoji: s.emoji,
      pricePaise: Math.round(s.price * 100),
      durationMin: s.duration,
      modes: s.modes,
      imageUrl: s.image,
      description: s.description,
      includes: s.includes,
      benefits: s.benefits,
      checklist: s.checklist,
      badge: s.badge ?? null,
      category: s.category,
      isOffer: s.isOffer ?? false,
      active: true,
    }));
  }
  return httpGet<AdminServiceRow[]>("/api/services");
}

export interface PublicPromo {
  id: string;
  title: string;
  subtitle?: string;
  style: string;
  couponCode?: string;
  discountLabel?: string;
  linkHref: string;
}

export interface PublicPromos {
  enabled: boolean;
  promos: PublicPromo[];
}

/** Public promo broadcast surface (popups). Empty when owner has broadcast off. */
export async function getPublicPromos(): Promise<PublicPromos> {
  if (dataMode() !== "http") return { enabled: false, promos: [] };
  return httpGet<PublicPromos>("/api/promos");
}

/** Owner toggles the promo broadcast (offers/coupons popups for visitors). */
export async function setPromoBroadcast(enabled: boolean): Promise<void> {
  if (dataMode() === "demo") return;
  await httpPost("/api/admin/settings", { key: "promo_broadcast", value: { enabled } });
}

export async function createCustomer(input: { name: string; phone: string; area?: string; address?: string }): Promise<{ ok: boolean }> {
  if (dataMode() === "demo") return { ok: true };
  return httpPost<{ ok: boolean }>("/api/admin/customers", input);
}

export async function listAdminEvents(): Promise<AdminEventRow[]> {
  if (dataMode() === "demo") {
    const { EVENTS } = await import("@/lib/data");
    return EVENTS.map((e) => ({
      id: e.id,
      slug: e.id,
      name: e.name,
      type: e.type,
      feePaise: Math.round(e.fee * 100),
      date: e.date,
      deadline: e.deadline,
      venue: e.venue,
      maxParticipants: e.max,
      imageUrl: e.image ?? null,
      description: e.description ?? null,
      categories: e.categories ?? null,
      highlights: e.highlights ?? null,
      baseRegistrations: e.base ?? 0,
      active: true,
    }));
  }
  return httpGet<AdminEventRow[]>("/api/admin/events");
}

export async function createEvent(input: {
  name: string;
  type: string;
  feePaise: number;
  date: string;
  deadline: string;
  venue: string;
  maxParticipants: number;
  imageUrl?: string;
  description?: string;
  categories?: string[];
  highlights?: string[];
}): Promise<AdminEventRow> {
  if (dataMode() === "demo") {
    return {
      id: `ev-${Date.now()}`,
      slug: input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: input.name,
      type: input.type,
      feePaise: input.feePaise,
      date: input.date,
      deadline: input.deadline,
      venue: input.venue,
      maxParticipants: input.maxParticipants,
      imageUrl: input.imageUrl ?? null,
      description: input.description ?? null,
      categories: input.categories ?? null,
      highlights: input.highlights ?? null,
      active: true,
    };
  }
  return httpPost<AdminEventRow>("/api/admin/events", input);
}

export async function searchCustomers(q: string): Promise<SearchCustomerResult[]> {

  if (dataMode() === "demo") {

    const { searchCustomers: demoSearchCustomers } = await import("@/lib/store");

    return demoSearchCustomers(q).map((c) => ({ id: c.id, name: c.name, phone: c.phone, area: c.area ?? "" }));

  }

  return httpGet<SearchCustomerResult[]>("/api/search?type=customer&q=" + encodeURIComponent(q));

}



export async function searchTrainers(q: string): Promise<SearchTrainerResult[]> {

  if (dataMode() === "demo") {

    const { searchTrainers: demoSearchTrainers } = await import("@/lib/store");

    return demoSearchTrainers(q).map((t) => ({ id: t.id, name: t.name, role: t.role, area: t.area, specialties: t.specialties }));

  }

  return httpGet<SearchTrainerResult[]>("/api/search?type=trainer&q=" + encodeURIComponent(q));

}

export async function markPaid(bookingId: string, method: "cash" | "upi"): Promise<void> {

  if (dataMode() === "demo") {

    const { markPaid: demoMarkPaid } = await import("@/lib/store");

    return demoMarkPaid(bookingId, method);

  }

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/pay", { method });

}



export async function updateComplaint(

  id: string,

  patch: { status?: Complaint["status"]; assignee?: string; resolution?: string },

): Promise<void> {

  if (dataMode() === "demo") {

    const { updateComplaint: demoUpdateComplaint } = await import("@/lib/store");

    return demoUpdateComplaint(id, patch);

  }

  return httpPatch("/api/complaints/" + encodeURIComponent(id), patch);

}



export async function toggleTrainerOff(trainerId: string): Promise<void> {

  if (dataMode() === "demo") {

    const { toggleTrainerOff: demoToggleTrainerOff } = await import("@/lib/store");

    return demoToggleTrainerOff(trainerId);

  }

  return httpPost("/api/admin/trainers/" + encodeURIComponent(trainerId) + "/toggle-off");

}



export async function setActiveTrainer(trainerId: string): Promise<void> {

  if (dataMode() === "demo") {

    const { setActiveTrainer: demoSetActiveTrainer } = await import("@/lib/store");

    return demoSetActiveTrainer(trainerId);

  }

  return httpPost("/api/admin/trainers/" + encodeURIComponent(trainerId) + "/active");

}



export async function addGalleryItem(item: { src: string; caption?: string }): Promise<void> {

  if (dataMode() === "demo") {

    const { addGalleryItem: demoAddGalleryItem } = await import("@/lib/store");

    demoAddGalleryItem(item);

    return;

  }

  return httpPost("/api/gallery", item);

}



export async function removeGalleryItem(id: string): Promise<void> {

  if (dataMode() === "demo") {

    const { removeGalleryItem: demoRemoveGalleryItem } = await import("@/lib/store");

    demoRemoveGalleryItem(id);

    return;

  }

  return httpDelete("/api/gallery/" + encodeURIComponent(id));

}



export async function applyAsTrainer(input: {

  name: string; email: string; phone: string; password?: string; role: string;

  specialties: string[]; services: string[]; exp: number; languages: string[];

  areas: string[]; bio: string; gender: "m" | "f"; photo?: string; refCode?: string;

  /** Mandatory Partner Agreement consent (must be true to apply). */
  acceptedTrainerAgreement?: boolean;

}): Promise<void> {

  if (dataMode() === "demo") {

    if (input.acceptedTrainerAgreement !== true) {
      throw new Error("Please accept the Trainer Partner Agreement to apply");
    }
    const { acceptedTrainerAgreement: _accepted, ...rest } = input;
    void _accepted;

    const { applyAsTrainer: demoApplyAsTrainer } = await import("@/lib/store");
    const { TRAINER_AGREEMENT_VERSION } = await import("@/lib/legal");

    demoApplyAsTrainer({
      ...rest,
      password: input.password ?? "",
      agreementVersion: TRAINER_AGREEMENT_VERSION,
      agreementAcceptedAt: Date.now(),
    });

    return;

  }

  return httpPost("/api/trainers/apply", input);

}



export async function decideTrainer(id: string, status: "approved" | "rejected", notice?: string): Promise<void> {

  if (dataMode() === "demo") {

    const { decideTrainer: demoDecideTrainer } = await import("@/lib/store");

    demoDecideTrainer(id, status, notice);

    return;

  }

  return httpPost("/api/admin/trainers/" + encodeURIComponent(id) + "/decide", { status, notice });

}



export async function updateTrainerProfile(id: string, patch: {

  name?: string; role?: string; specialties?: string[]; services?: string[];

  exp?: number; languages?: string[]; areas?: string[]; bio?: string; photo?: string;

  phone?: string; listed?: boolean; workingHours?: string; payoutUpi?: string; offDuty?: boolean;

  commissionPct?: number; credentials?: string[];

}): Promise<void> {

  if (dataMode() === "demo") {

    const { updateTrainerProfile: demoUpdateTrainerProfile } = await import("@/lib/store");

    demoUpdateTrainerProfile(id, patch);

    return;

  }

  return httpPatch("/api/admin/trainers/" + encodeURIComponent(id), patch);

}



export async function removeCustomer(customerId: string): Promise<void> {

  if (dataMode() === "demo") {

    const { removeCustomer: demoRemoveCustomer } = await import("@/lib/store");

    return demoRemoveCustomer(customerId);

  }

  return httpDelete("/api/admin/customers/" + encodeURIComponent(customerId));

}



export async function updateCustomer(customerId: string, patch: { notes?: string; address?: string; area?: string }): Promise<void> {

  if (dataMode() === "demo") {

    const { updateCustomer: demoUpdateCustomer } = await import("@/lib/store");

    return demoUpdateCustomer(customerId, patch);

  }

  return httpPatch("/api/admin/customers/" + encodeURIComponent(customerId), patch);

}



/* ---------- Marketing: offers, posts, coupons ---------- */



export interface OfferInput {

  title: string; subtitle?: string; style?: "bar" | "hero" | "card";

  imageUrl?: string; couponCode?: string; discountPct?: number; discountFlatPaise?: number;

  linkHref?: string; startsAt?: string; endsAt?: string; active?: boolean; sortOrder?: number;

}

export interface PostInput {

  title: string; tag?: string; excerpt?: string; body?: string; imageUrl?: string; published?: boolean;

}

export interface CouponInput { code: string; discountPct: number; maxUses?: number; }

export interface BulkCouponInput { prefix: string; count: number; discountPct: number; maxUses?: number; }



const DEMO_MKT_KEY = "jk-demo-marketing-v1";



interface DemoOffer { id: string; title: string; style?: string; active?: boolean; [k: string]: unknown; }

interface DemoPost { id: string; title: string; published?: boolean; publishedAt?: string | null; [k: string]: unknown; }

interface DemoCoupon { code: string; discountPct: number; active?: boolean; usedCount?: number; [k: string]: unknown; }

interface DemoMktStore { offers: DemoOffer[]; posts: DemoPost[]; coupons: DemoCoupon[]; }



function demoMktStore(): DemoMktStore {

  if (typeof window === "undefined") return { offers: [], posts: [], coupons: [] };

  try {

    const raw = window.localStorage.getItem(DEMO_MKT_KEY);

    if (raw) return JSON.parse(raw);

  } catch { /* ignore */ }

  const seed = {

    offers: [

      { id: "O-1", title: "10% off your first booking", subtitle: "Use code JK10 at checkout", style: "bar", couponCode: "JK10", discountPct: 10, discountFlatPaise: 0, linkHref: "/book", active: true, sortOrder: 1, createdAt: Date.now() },

    ],

    posts: [],

    coupons: [{ code: "JK10", discountPct: 10, active: true, usedCount: 0 }],

  };

  try { window.localStorage.setItem(DEMO_MKT_KEY, JSON.stringify(seed)); } catch { /* ignore */ }

  return seed;

}



function writeDemoMkt(next: DemoMktStore) {

  try { window.localStorage.setItem(DEMO_MKT_KEY, JSON.stringify(next)); } catch { /* ignore */ }

}



export async function getPublicOffers(): Promise<{ id: string; title: string; subtitle?: string; style: string; imageUrl?: string; couponCode?: string; discountPct: number; discountFlatPaise: number; linkHref: string }[]> {

  if (dataMode() === "demo") {

    return (demoMktStore().offers as DemoOffer[])

      .filter((o) => o.active)

      .map((o) => ({

        id: String(o.id),

        title: String(o.title),

        subtitle: o.subtitle as string | undefined,

        style: String(o.style ?? "bar"),

        imageUrl: o.imageUrl as string | undefined,

        couponCode: o.couponCode as string | undefined,

        discountPct: Number(o.discountPct ?? 0),

        discountFlatPaise: Number(o.discountFlatPaise ?? 0),

        linkHref: String(o.linkHref ?? "/book"),

      }));

  }

  return httpGet("/api/offers");

}



export async function getPublicPosts(): Promise<{ id: string; title: string; tag?: string; excerpt?: string; body?: string; imageUrl?: string; publishedAt?: string }[]> {

  if (dataMode() === "demo") {

    return (demoMktStore().posts as DemoPost[])

      .filter((p) => p.published)

      .map((p) => ({

        id: String(p.id),

        title: String(p.title),

        tag: p.tag as string | undefined,

        excerpt: p.excerpt as string | undefined,

        body: p.body as string | undefined,

        imageUrl: p.imageUrl as string | undefined,

        publishedAt: p.publishedAt ?? undefined,

      }));

  }

  return httpGet("/api/posts");

}



export async function listAdminOffers(): Promise<unknown[]> {

  if (dataMode() === "demo") return demoMktStore().offers;

  return httpGet("/api/admin/offers");

}



export async function createOffer(input: OfferInput): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.offers.unshift({ id: "O-" + Date.now(), ...input, createdAt: Date.now() });

    writeDemoMkt(s);

    return;

  }

  return httpPost("/api/admin/offers", input);

}



export async function updateOffer(id: string, patch: Partial<OfferInput>): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.offers = s.offers.map((o: DemoOffer) => (o.id === id ? { ...o, ...patch } : o));

    writeDemoMkt(s);

    return;

  }

  return httpPatch("/api/admin/offers/" + encodeURIComponent(id), patch);

}



export async function deleteOffer(id: string): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.offers = s.offers.filter((o: DemoOffer) => o.id !== id);

    writeDemoMkt(s);

    return;

  }

  return httpDelete("/api/admin/offers/" + encodeURIComponent(id));

}



export async function listAdminPosts(): Promise<unknown[]> {

  if (dataMode() === "demo") return demoMktStore().posts;

  return httpGet("/api/admin/posts");

}



export async function createPost(input: PostInput): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.posts.unshift({ id: "P-" + Date.now(), ...input, createdAt: Date.now(), publishedAt: input.published ? new Date().toISOString() : null });

    writeDemoMkt(s);

    return;

  }

  return httpPost("/api/admin/posts", input);

}



export async function updatePost(id: string, patch: Partial<PostInput>): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.posts = s.posts.map((p: DemoPost) => (p.id === id ? { ...p, ...patch, publishedAt: patch.published ? new Date().toISOString() : p.publishedAt } : p));

    writeDemoMkt(s);

    return;

  }

  return httpPatch("/api/admin/posts/" + encodeURIComponent(id), patch);

}



export async function deletePost(id: string): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.posts = s.posts.filter((p: DemoPost) => p.id !== id);

    writeDemoMkt(s);

    return;

  }

  return httpDelete("/api/admin/posts/" + encodeURIComponent(id));

}



export async function listCoupons(): Promise<unknown[]> {

  if (dataMode() === "demo") return demoMktStore().coupons;

  return httpGet("/api/admin/coupons");

}



export async function createCoupon(input: CouponInput): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.coupons.unshift({ ...input, code: input.code.toUpperCase(), active: true, usedCount: 0 });

    writeDemoMkt(s);

    return;

  }

  return httpPost("/api/admin/coupons", input);

}



export async function bulkCreateCoupons(input: BulkCouponInput): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    for (let i = 0; i < input.count; i++) {

      const code = input.prefix.toUpperCase() + Math.random().toString(36).slice(2, 7).toUpperCase();

      s.coupons.unshift({ code, discountPct: input.discountPct, active: true, usedCount: 0 });

    }

    writeDemoMkt(s);

    return;

  }

  return httpPost("/api/admin/coupons", input);

}



export async function toggleCoupon(code: string, active: boolean): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.coupons = s.coupons.map((c: DemoCoupon) => (c.code === code ? { ...c, active } : c));

    writeDemoMkt(s);

    return;

  }

  return httpPatch("/api/admin/coupons/" + encodeURIComponent(code), { active });

}



export async function deleteCoupon(code: string): Promise<void> {

  if (dataMode() === "demo") {

    const s = demoMktStore();

    s.coupons = s.coupons.filter((c: DemoCoupon) => c.code !== code);

    writeDemoMkt(s);

    return;

  }

  return httpDelete("/api/admin/coupons/" + encodeURIComponent(code));

}



/* ---------- QR sessions ---------- */



/** Trainer scans the customer's QR → verified arrival + auto-start. */

export async function scanBookingStart(bookingId: string, token: string): Promise<void> {

  if (dataMode() === "demo") {

    const { startService: demoStartService } = await import("@/lib/store");

    demoStartService(bookingId);

    return;

  }

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/scan", { token: token.trim() });

}



/** Trainer marks a plan step complete during a live session. */

export async function completePlanStep(bookingId: string, index: number, title?: string): Promise<void> {

  if (dataMode() === "demo") return;

  return httpPost("/api/bookings/" + encodeURIComponent(bookingId) + "/step", { index, title });

}



/** Owner sets the per-customer command lines (visual plan). */

export async function updateBookingPlan(bookingId: string, steps: { title: string; detail?: string }[]): Promise<void> {

  if (dataMode() === "demo") return;

  return httpPost("/api/admin/bookings/" + encodeURIComponent(bookingId) + "/plan", { steps });

}