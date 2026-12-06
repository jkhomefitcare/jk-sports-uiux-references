import { err, ok, readJson } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/payments/order — demo Razorpay order stub.
   Real deployment: call Razorpay Orders API server-side (docs/07). */
export async function POST(request: Request) {
  const body = (await readJson(request)) as { bookingNo?: string; amountPaise?: number } | null;
  if (!body?.bookingNo || typeof body.amountPaise !== "number") {
    return err("validation_error", "bookingNo and amountPaise required");
  }
  return ok({
    razorpayOrderId: `rzp_order_${body.bookingNo}`,
    keyId: "rzp_test_demo",
    amountPaise: body.amountPaise,
    currency: "INR",
    prefill: { name: "", contact: "" },
  });
}
