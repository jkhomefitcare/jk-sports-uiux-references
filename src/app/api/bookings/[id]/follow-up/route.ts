import { getBookingByNoOrId, scheduleFollowUp, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, requireRoleGate, readJson, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/follow-up — schedule a follow-up (owner/trainer) */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== b.trainerId) return err("forbidden", "Only the assigned trainer can schedule a follow-up", 403);
  }
  if (!["completed", "departed"].includes(b.status ?? "")) {
    return err("bad_status_transition", "Follow-up can only be scheduled after the session is completed", 400);
  }
  const body = await readJson(_request);
  const followUpAt = (body as { followUpAt?: string })?.followUpAt;
  if (!followUpAt) return err("validation_error", "followUpAt is required", 400);
  try {
    const okResult = await scheduleFollowUp(id, new Date(followUpAt));
    if (!okResult) return err("bad_status_transition", "Could not schedule follow-up", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
