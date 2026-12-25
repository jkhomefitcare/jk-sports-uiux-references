import { getBookingByNoOrId, markArrived, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, readJson, requireApiStaff, rateLimit, clientIp, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const arrivedBodySchema = z.object({ otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits") });

/* POST /api/bookings/:id/arrived — trainer OTP check-in */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  if (!await rateLimit(`arrived:${clientIp(request)}`, 10)) return err("rate_limited", "Too many attempts — try again in a minute", 429);
  const parsed = arrivedBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "OTP must be 4 digits");
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== booking.trainerId) {
      return err("forbidden", "Only the assigned trainer can check in this session", 403);
    }
  }
  try {
    const okFlag = await markArrived(id, parsed.data.otp);
    if (!okFlag) return err("wrong_otp", "Wrong OTP — ask the customer again");
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
