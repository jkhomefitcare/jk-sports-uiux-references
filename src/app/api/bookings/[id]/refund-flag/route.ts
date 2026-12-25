import { getBookingByNoOrId, markRefundFlag } from "@/db/repo";
import { err, ok, requireRoleGate, readJson, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/refund-flag — set/clear refund flag (owner) */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  const body = await readJson(_request);
  const flag = (body as { flag?: boolean })?.flag ?? true;
  try {
    const okResult = await markRefundFlag(id, Boolean(flag));
    if (!okResult) return err("bad_status_transition", "Could not update refund flag", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
