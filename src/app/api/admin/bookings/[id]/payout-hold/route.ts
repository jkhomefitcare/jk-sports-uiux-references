import { getBookingByNoOrId, logAdminAction, setSessionPayoutHold } from "@/db/repo";
import { err, ok, readJson, unpackError, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const payoutHoldBodySchema = z.object({
  hold: z.boolean(),
  reason: z.string().trim().max(500).optional(),
});

/* POST /api/admin/bookings/:id/payout-hold — owner holds/releases payout
 * for a departed session (e.g. after reviewing a short/disputed session). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = payoutHoldBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "hold (boolean) is required");
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  try {
    const done = await setSessionPayoutHold(id, parsed.data.hold, parsed.data.reason);
    if (!done) return err("not_found", "Booking not found", 404);
    await logAdminAction({
      actorClerkId: gate.session!.userId,
      actorEmail: gate.session!.email ?? null,
      action: parsed.data.hold ? "session.payout_held" : "session.payout_hold_released",
      target: booking.bookingNo,
      detail: parsed.data.reason ?? "",
    });
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
