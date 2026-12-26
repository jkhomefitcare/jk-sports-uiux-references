import { getBookingByNoOrId, markFollowUpDone, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/follow-up/done — mark follow-up complete (owner) */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== b.trainerId) return err("forbidden", "Only the assigned trainer can complete the follow-up", 403);
  }
  try {
    const okResult = await markFollowUpDone(id);
    if (!okResult) return err("bad_status_transition", "Could not mark follow-up done", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
