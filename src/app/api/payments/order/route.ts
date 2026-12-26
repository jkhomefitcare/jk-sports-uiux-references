import { getBookingByNoOrId, storeRazorpayOrder } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  bookingNo: z.string().min(1),
});

const PAY_ORDER_LIMIT = 10; // per IP per minute

/* POST /api/payments/order — create a REAL Razorpay order for a booking.
   Requires RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET on the server. */
export async function POST(request: Request) {
  // Rate limit: prevent Razorpay API abuse and order spam.
  if (!await await rateLimit(`pay-order:${clientIp(request)}`, PAY_ORDER_LIMIT)) {
    return err("rate_limited", "Too many payment order requests — try again in a minute", 429);
  }

  // Strip BOM (\uFEFF) that can be injected by some env-var tools; it would
  // otherwise corrupt the Basic auth header sent to Razorpay.
  const keyId = process.env.RAZORPAY_KEY_ID?.replace(/^\uFEFF/, '');
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.replace(/^\uFEFF/, '');

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid request");

  try {
    const b = await getBookingByNoOrId(parsed.data.bookingNo);
    if (!b) return err("not_found", "Booking not found", 404);

    // Gateway not configured: return an explicit null order (with the DB
    // total) so the client cleanly falls back to pay-at-visit.
    const payablePaise = b.pricePaise - (b.discountPaise ?? 0);
    if (!keyId || !keySecret) {
      return ok({ razorpayOrderId: null, keyId: null, amountPaise: payablePaise, currency: "INR", payAtVisit: true });
    }

    // Idempotency: if a Razorpay order already exists for this booking, return it
    // instead of creating a duplicate order on Razorpay's side.
    if (b.paymentRazorpayOrderId) {
      return ok({
        razorpayOrderId: b.paymentRazorpayOrderId,
        keyId,
        amountPaise: b.pricePaise - (b.discountPaise ?? 0),
        currency: "INR",
      }, 200);
    }

    const rawAmountPaise = b.pricePaise - (b.discountPaise ?? 0);
    if (rawAmountPaise < 100) {
      return err("validation_error", "Minimum order amount is ₹1.00 (100 paise)", 400);
    }
    if (rawAmountPaise > 2_00_00_000) { // ₹20 lakh cap
      return err("validation_error", "Order amount too large", 400);
    }
    const amountPaise = Math.max(100, rawAmountPaise);

    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: b.bookingNo.slice(0, 40),
        notes: { bookingNo: b.bookingNo },
      }),
    });

    const data = (await res.json()) as { id?: string };
    if (!res.ok || !data.id) {
      console.error("[payments/order] Razorpay order creation failed", res.status);
      return err("internal_error", "Payment gateway error — pay at the visit (cash / UPI)", 502);
    }

    await storeRazorpayOrder(b.bookingNo, data.id);

    return ok({ razorpayOrderId: data.id, amountPaise, currency: "INR" }, 201);
  } catch (e) {
    return unpackError(e);
  }
}


