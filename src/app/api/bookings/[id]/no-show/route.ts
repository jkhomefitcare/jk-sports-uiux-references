import { getBookingByNoOrId, markNoShow, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, requireRoleGate, readJson, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/no-show — mark a booking as a no-show (owner/trainer) */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== b.trainerId) return err("forbidden", "Only the assigned trainer can mark a no-show", 403);
  }
  const body = await readJson(_request);
  const reason = (body as { reason?: string })?.reason ?? "No-show";
  try {
    const okResult = await markNoShow(id, reason);
    if (!okResult) return err("bad_status_transition", "Could not mark no-show", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
