import { getBookingByNoOrId, markDeparted, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, unpackError, requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/depart — trainer marks departure.
 * Only valid after an OTP-verified completion (status completed);
 * the assigned-trainer check mirrors /complete. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);

  let trainerUuid: string | null = null;
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== booking.trainerId) {
      return err("forbidden", "Only the assigned trainer can depart this session", 403);
    }
    trainerUuid = row.id;
  }

  try {
    const done = await markDeparted(id, { trainerUuid });
    if (!done) return err("bad_status_transition", "Departure is only possible after the session is completed with the end OTP", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
