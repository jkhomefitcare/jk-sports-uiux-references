import { completeService } from "@/db/repo";
import { err, ok, readJson, currentUser, unpackError } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const completeBodySchema = z.object({
  checklist: z.array(z.string()).min(1, "Select at least one delivered service"),
  notes: z.string().max(1000).optional(),
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
  collected: z.enum(["cash", "upi"]).optional(),
});

/* POST /api/bookings/:id/complete — trainer completes with OTP + report */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await currentUser())) return err("unauthorized", "Login required", 401);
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
