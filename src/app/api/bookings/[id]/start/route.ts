import { getBookingByNoOrId, resolveTrainerRowForClerk, startService } from "@/db/repo";
import { err, ok, unpackError, requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/start — assigned trainer (or owner) starts the
 * session from "arrived". Starting mints the separate end OTP. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== booking.trainerId) {
      return err("forbidden", "Only the assigned trainer can start this session", 403);
    }
  }
  try {
    const started = await startService(id);
    if (!started) return err("bad_status_transition", "Session can only start after arrival check-in", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
