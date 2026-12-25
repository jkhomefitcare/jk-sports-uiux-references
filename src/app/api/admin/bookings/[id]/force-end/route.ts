import { forceEndSession, getBookingByNoOrId, logAdminAction } from "@/db/repo";
import { err, ok, readJson, unpackError, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const forceEndBodySchema = z.object({ reason: z.string().trim().min(3, "Reason is required").max(500) });

/* POST /api/admin/bookings/:id/force-end — owner ends a stuck/live session.
 * Always payout-held: pay is released only via payout-hold after review. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = forceEndBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  try {
    const done = await forceEndSession(id, parsed.data.reason);
    if (!done) return err("bad_status_transition", "Only a live or completed session can be force-ended", 400);
    await logAdminAction({
      actorClerkId: gate.session!.userId,
      actorEmail: gate.session!.email ?? null,
      action: "session.force_ended",
      target: booking.bookingNo,
      detail: parsed.data.reason,
    });
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
