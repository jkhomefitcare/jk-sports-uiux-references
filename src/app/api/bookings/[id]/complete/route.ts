import { completeService, getBookingByNoOrId, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const completeBodySchema = z.object({
  checklist: z.array(z.string()).min(1, "Select at least one delivered service"),
  notes: z.string().max(1000).optional(),
  // The END otp shown on the customer's live booking screen (distinct
  // from the arrival OTP, single-use, minted when the session started).
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
  collected: z.enum(["cash", "upi"]).optional(),
  photos: z.array(z.string().url().max(600)).max(6).optional(),
  geo: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .nullable()
    .optional(),
});

/* POST /api/bookings/:id/complete — assigned trainer (or owner) ends the
 * session with the customer's end OTP + report. See repo.completeService
 * for the status/OOTP/duration/checklist enforcement. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  if (!await rateLimit(`complete:${id}:${clientIp(request)}`, 10)) return err("rate_limited", "Too many attempts — try again in a minute", 429);
  const parsed = completeBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");

  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);

  let trainerUuid: string | null = null;
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== booking.trainerId) {
      return err("forbidden", "Only the assigned trainer can end this session", 403);
    }
    trainerUuid = row.id;
  }

  try {
    const okFlag = await completeService(id, parsed.data, {
      trainerUuid,
      endedBy: gate.session!.role === "owner" ? "owner" : "trainer",
    });
    if (!okFlag) {
      return err("wrong_otp", "Wrong or expired end OTP — or the session is not in progress. Ask the customer for the code on their live booking screen", 400);
    }
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
