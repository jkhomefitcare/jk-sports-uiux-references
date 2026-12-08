import { registerEvent } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { registerEventSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/events/register — public event registration */
export async function POST(request: Request) {
  if (!rateLimit(`event-register:${clientIp(request)}`)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const parsed = registerEventSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  try {
    const { eventId, name, phone, category } = parsed.data;
    const registration = await registerEvent({ eventId, name, phone, category });
    return ok({ registration, razorpayOrderId: `rzp_reg_${registration.regNo}` }, 201);
  } catch (e) {
    return unpackError(e);
  }
}
