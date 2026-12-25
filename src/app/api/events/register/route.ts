import { getEventByIdOrSlug, registerEvent } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { registerEventSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/events/register — public event registration */
export async function POST(request: Request) {
  if (!await await await rateLimit(`event-register:${clientIp(request)}`)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const parsed = registerEventSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  try {
    const { eventId, name, phone, category } = parsed.data;

    const ev = await getEventByIdOrSlug(eventId);
    if (!ev) return err("not_found", "Event not found", 404);

    const rawAmountPaise = ev.feePaise;
    if (rawAmountPaise < 100) {
      return err("validation_error", "Minimum order amount is ₹1.00 (100 paise)", 400);
    }
    const amountPaise = Math.max(100, rawAmountPaise);

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    let razorpayOrderId: string | undefined;
    let gatewayKeyId: string | undefined;

    if (keyId && keySecret) {
      const res = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: `evt_${ev.id.slice(0, 20)}`,
          notes: { eventId: ev.id, name, phone },
        }),
      });
      const data = (await res.json()) as { id?: string; error?: { description?: string } };
      if (!res.ok || !data.id) {
        return err("internal_error", `Payment gateway error: ${data.error?.description ?? "could not create order"}`, 502);
      }
      razorpayOrderId = data.id;
      gatewayKeyId = keyId;
    }

    const registration = await registerEvent({
      eventId,
      name,
      phone,
      category,
      payOnline: Boolean(razorpayOrderId),
      razorpayOrderId,
    });

    return ok({
      registration,
      razorpayOrderId,
      keyId: gatewayKeyId,
      amountPaise,
      currency: "INR",
    }, 201);
  } catch (e) {
    return unpackError(e);
  }
}

