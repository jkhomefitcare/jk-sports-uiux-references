import { err, ok, readJson } from "@/lib/api-server";
import { verifyPaymentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/payments/verify — demo stub always accepts.
   Real deployment: HMAC-SHA256 signature check + order fetch (docs/07). */
export async function POST(request: Request) {
  const parsed = verifyPaymentSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "orderId, paymentId and signature required");
  return ok({ ok: true });
}
