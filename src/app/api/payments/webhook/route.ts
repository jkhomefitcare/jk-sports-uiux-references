import { createHmac, timingSafeEqual } from "crypto";
import { settleOnlinePayment } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { track } from "@/lib/posthog-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

/* POST /api/payments/webhook — Razorpay webhook for server-side payment confirmation.
   Razorpay sends events here when a payment is captured/failed. We verify the
   Razorpay-Secret header (HMAC-SHA256 of the body with the webhook secret) and
   settle the booking based on the payment.entity.order_id.
*/
const bodySchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string(),
        order_id: z.string(),
        amount: z.number(),
        status: z.string(),
      }),
    }),
  }),
});

const WEBHOOK_LIMIT = 60; // per minute — Razorpay may retry

export async function POST(request: Request) {
  if (!await await rateLimit(`pay-webhook:${clientIp(request)}`, WEBHOOK_LIMIT)) {
    return err("rate_limited", "Too many webhook requests", 429);
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return err("not_implemented", "Razorpay webhook secret not configured", 501);
  }

  // Read raw body for signature verification.
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const sigBuf = Buffer.from(signature, "hex");
  if (expectedBuf.length !== sigBuf.length || !timingSafeEqual(expectedBuf, sigBuf)) {
    return err("unauthorized", "Invalid webhook signature", 401);
  }

  const parsed = bodySchema.safeParse(JSON.parse(rawBody));
  if (!parsed.success) return err("validation_error", "Invalid webhook payload");

  const { event, payload } = parsed.data;
  const payment = payload.payment.entity;

  // Only act on successful payments.
  if (event !== "payment.captured" || payment.status !== "captured") {
    return ok({ ok: true, skipped: true, reason: `event ${event} not actionable` });
  }

  const orderId = payment.order_id;
  const amountPaise = payment.amount;
  const paymentId = payment.id;

  try {
    const booking = await settleOnlinePayment(orderId, paymentId, {
      expectedAmountPaise: amountPaise,
    });
    track("payment_succeeded_webhook", booking.customerPhone, {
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


