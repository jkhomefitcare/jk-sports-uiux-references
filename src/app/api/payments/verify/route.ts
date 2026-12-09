import { createHmac, timingSafeEqual } from "crypto";
import { settleOnlinePayment } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { z } from "zod";
import { after } from "next/server";
import { flushPostHogLogs, logToPostHog } from "@/lib/posthog-logger";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
});

/* POST /api/payments/verify — verify the Razorpay signature and settle the booking.
   Signature = HMAC-SHA256(secret, order_id + "|" + payment_id). */
export async function POST(request: Request) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return err("not_implemented", "Online payment verification is not configured.", 501);
  }

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid payment payload");

  const { orderId, paymentId, signature } = parsed.data;
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");

  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    logToPostHog("warn", "payment_signature_verification_failed", { route: "/api/payments/verify" });
    after(() => flushPostHogLogs());
    return err("unauthorized", "Payment signature verification failed", 400);
  }

  try {
    const booking = await settleOnlinePayment(orderId, paymentId);
    logToPostHog("info", "online_payment_settled", { route: "/api/payments/verify", booking_no: booking.bookingNo });
    after(() => flushPostHogLogs());
    // Idempotency: if the order was already settled (replayed webhook/client), report success without duplicating.
    return ok({ ok: true, bookingNo: booking.bookingNo });
  } catch (e) {
    return unpackError(e);
  }
}
