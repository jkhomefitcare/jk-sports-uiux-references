import { createHmac, timingSafeEqual } from "crypto";
import { settleOnlinePayment } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { track } from "@/lib/posthog-server";
import { z } from "zod";

const PAY_VERIFY_FAIL_LIMIT = 5; // per IP per minute — failed signature attempts

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
});

const PAY_VERIFY_LIMIT = 20; // per IP per minute

/* POST /api/payments/verify — verify the Razorpay signature and settle the booking.
   Signature = HMAC-SHA256(secret, order_id + "|" + payment_id). */
export async function POST(request: Request) {
  // Rate limit: prevent signature brute-force and Razorpay API abuse.
  if (!await await await rateLimit(`pay-verify:${clientIp(request)}`, PAY_VERIFY_LIMIT)) {
    return err("rate_limited", "Too many payment verification requests — try again in a minute", 429);
  }

  // Strip BOM (\uFEFF) that can be injected by some env-var tools.
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.replace(/^\uFEFF/, '');
  if (!keySecret) {
    return err("not_implemented", "Online payment verification is not configured.", 501);
  }

  // Additional rate limit on failed signature attempts (separate bucket so
  // legitimate retries after a typo aren't blocked by a brute-force attempt).
  const failKey = `pay-verify-fail:${clientIp(request)}`;

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid payment payload");

  const { orderId, paymentId, signature } = parsed.data;
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signature, "hex");

  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    if (!await await await rateLimit(failKey, PAY_VERIFY_FAIL_LIMIT)) {
      track("payment_verify_brute_force", clientIp(request), { orderId });
      return err("rate_limited", "Too many failed verification attempts — try again in a minute", 429);
    }
    track("payment_verify_failed", clientIp(request), { orderId });
    return err("unauthorized", "Payment signature verification failed", 400);
  }

  try {
    const booking = await settleOnlinePayment(orderId, paymentId, {
      expectedAmountPaise: undefined, // caller (Razorpay webhook / client) may not know amount; verified via signature
    });
    track("payment_succeeded", booking.customerPhone, {
      bookingNo: booking.bookingNo,
      orderId,
      paymentId,
      method: "online",
      amountPaise: booking.pricePaise - (booking.discountPaise ?? 0),
    });
    return ok({ ok: true, bookingNo: booking.bookingNo });
  } catch (e) {
    return unpackError(e);
  }
}

