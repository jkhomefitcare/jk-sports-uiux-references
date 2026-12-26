import { createBooking, getBookingDto, storeRazorpayOrder } from "@/db/repo";
import { db } from "@/db/index";
import { bookings as bookingsTable } from "@/db/schema";
import { eq } from "drizzle-orm";
import { track } from "@/lib/posthog-server";
import { createBookingSchema } from "@/lib/validation";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/lib/legal";
import { err, ok, readJson, rateLimit, clientIp, requestAuditMeta, unpackError } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

/* GET lookups are unauthenticated — share a stricter per-IP budget. */
const LOOKUP_LIMIT = 30;

/** Mint a real Razorpay order for a booking. Returns null when gateway isn't configured. */
async function mintRazorpayOrder(bookingNo: string, amountPaise: number): Promise<string | null> {
  // Strip BOM (\uFEFF) that can be injected by some env-var tools; it would
  // otherwise corrupt the Basic auth header sent to Razorpay.
  const keyId = process.env.RAZORPAY_KEY_ID?.replace(/^\uFEFF/, '');
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.replace(/^\uFEFF/, '');
  if (!keyId || !keySecret) return null;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: bookingNo.slice(0, 40), notes: { bookingNo } }),
  });
  const data = (await res.json()) as { id?: string };
  if (!res.ok || !data.id) return null;
  await storeRazorpayOrder(bookingNo, data.id);
  return data.id;
}

export const dynamic = "force-dynamic";

/* POST /api/bookings — create a booking (public) */
export async function POST(request: Request) {
  if (!await await rateLimit(`bookings:${clientIp(request)}`)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const body = await readJson(request);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    const input = parsed.data;
    const audit = requestAuditMeta(request);
    const me = await getCurrentUser().catch(() => null);
    const booking = await createBooking({
      ...input,
      coupon: input.coupon ?? undefined,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      termsIp: audit.ip,
      termsUserAgent: audit.userAgent,
      actor: me ? { id: me.id, email: me.email, role: me.role } : null,
    });
    track("booking_created", booking.customerPhone, {
      bookingNo: booking.bookingNo,
      serviceId: booking.serviceId,
      pricePaise: booking.pricePaise,
      discountPaise: booking.discountPaise ?? 0,
      payOnline: input.payOnline,
      source: booking.source ?? "website",
    });
    let razorpayOrderId: string | null = null;
    if (input.payOnline) {
      const rawAmountPaise = booking.pricePaise - (booking.discountPaise ?? 0);
      if (rawAmountPaise >= 100) {
        const amountPaise = Math.max(100, rawAmountPaise);
        razorpayOrderId = await mintRazorpayOrder(booking.bookingNo, amountPaise);
      }
      if (!razorpayOrderId) {
        // Gateway not configured (or below Razorpay's ₹1 minimum) — fall back
        // to pay-at-visit so the client cleanly records unpaid_due_at_visit.
        await db.update(bookingsTable).set({ paymentMethod: "none" }).where(eq(bookingsTable.id, booking.id));
      }
    }
    // Return the sanitized DTO — never the raw DB row (otp_hash, visit_token,
    // terms_ip, … must not leak). OTPs reach the customer only via their
    // authenticated booking view / WhatsApp confirmation.
    const dto = await getBookingDto(booking.bookingNo, { includeSensitive: false });
    if (!dto) return err("internal_error", "Something went wrong. Please try again.", 500);
    return ok({ booking: dto, razorpayOrderId, keyId: process.env.RAZORPAY_KEY_ID?.replace(/^\uFEFF/, '') ?? null }, 201);
  } catch (e) {
    console.error("[bookings POST] error:", e);
    return unpackError(e);
  }
}

/* GET /api/bookings?phone= — bookings for a phone (public, sanitized DTO only) */
export async function GET(request: Request) {
  if (!rateLimit(`bookings-lookup:${clientIp(request)}`, LOOKUP_LIMIT)) {
    return err("rate_limited", "Too many requests — try again in a minute", 429);
  }
  const phone = new URL(request.url).searchParams.get("phone") ?? "";
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) {
    return err("validation_error", "Enter a valid 10-digit mobile number");
  }
  try {
    /* Fall back to in-memory filtering until the customer_phone_digits
     * migration is applied to Supabase. */
    const rows = await db.select().from(bookingsTable);
    const matches = rows.filter((b) => b.customerPhone.replace(/\D/g, "").slice(-10) === digits);
    // Unauthenticated lookup stays sanitized. A signed-in session whose
    // linked phone matches gets the owner DTO (address, visit QR for
    // upcoming bookings); scanning still requires a trainer session.
    const me = await getCurrentUser().catch(() => null);
    const authed = Boolean(me?.phone && me.phone.replace(/\D/g, "").slice(-10) === digits);
    const list = await Promise.all(matches.map(async (b) => {
      const dto = await getBookingDto(b.bookingNo, { includeSensitive: authed });
      if (!dto) return null;
      if (authed && ["new", "confirmed", "assigned", "arrived", "in_service"].includes(b.status ?? "")) {
        return { ...dto, visitToken: b.visitToken ?? undefined };
      }
      return dto;
    }));
    return ok(list.filter(Boolean));
  } catch (e) {
    console.error("[bookings GET] error:", e);
    return unpackError(e);
  }
}


