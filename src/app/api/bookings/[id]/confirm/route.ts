import { confirmBooking, getBookingByNoOrId } from "@/db/repo";
import { err, ok, requireApiRole, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/confirm — owner confirm */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  try {
    await confirmBooking(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
