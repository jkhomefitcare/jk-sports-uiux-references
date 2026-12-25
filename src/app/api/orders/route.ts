import { createOrder } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { placeOrderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/orders — place a store order (public) */
export async function POST(request: Request) {
  if (!await await await rateLimit(`orders:${clientIp(request)}`)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const parsed = placeOrderSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  try {
    const { name, phone, items, paymentMethod } = parsed.data;
    const order = await createOrder({ name, phone, items, payment: paymentMethod });
    return ok(order, 201);
  } catch (e) {
    return unpackError(e);
  }
}

