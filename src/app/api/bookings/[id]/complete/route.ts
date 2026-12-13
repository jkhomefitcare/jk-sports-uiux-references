import { completeService } from "@/db/repo";
import { err, ok, readJson, requireApiStaff, rateLimit, clientIp, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const completeBodySchema = z.object({
  checklist: z.array(z.string()).min(1, "Select at least one delivered service"),
  notes: z.string().max(1000).optional(),
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
  collected: z.enum(["cash", "upi"]).optional(),
  photos: z.array(z.string().url().max(600)).max(6).optional(),
});

/* POST /api/bookings/:id/complete — trainer completes with OTP + report */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  if (!rateLimit(`complete:${clientIp(request)}`, 10)) return err("rate_limited", "Too many attempts — try again in a minute", 429);
  const parsed = completeBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  const { id } = await params;
  try {
    const okFlag = await completeService(id, parsed.data);
    if (!okFlag) return err("wrong_otp", "Wrong OTP — ask the customer again");
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
