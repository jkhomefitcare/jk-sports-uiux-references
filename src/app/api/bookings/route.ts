import { createBooking, getBookingDto } from "@/db/repo";
import { db } from "@/db/index";
import { bookings as bookingsTable } from "@/db/schema";
import { createBookingSchema } from "@/lib/validation";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings — create a booking (public) */
export async function POST(request: Request) {
  if (!rateLimit(`bookings:${clientIp(request)}`)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const body = await readJson(request);
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  }
  try {
    const input = parsed.data;
    const booking = await createBooking({ ...input, coupon: input.coupon ?? undefined });
    return ok({ booking, razorpayOrderId: input.payOnline ? `rzp_order_${booking.bookingNo}` : undefined }, 201);
  } catch (e) {
    return unpackError(e);
  }
}

/* GET /api/bookings?phone= — bookings for a phone (public) */
export async function GET(request: Request) {
  const phone = new URL(request.url).searchParams.get("phone") ?? "";
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) {
    return err("validation_error", "Enter a valid 10-digit mobile number");
  }
  const rows = await db.select().from(bookingsTable);
  const matches = rows.filter((b) => b.customerPhone.replace(/\D/g, "").slice(-10) === digits);
  const list = await Promise.all(matches.map((b) => getBookingDto(b.bookingNo)));
  return ok(list.filter(Boolean));
}
