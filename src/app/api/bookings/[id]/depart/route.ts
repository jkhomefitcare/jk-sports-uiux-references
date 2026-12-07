import { getBookingByNoOrId, markDeparted } from "@/db/repo";
import { err, ok, requireApiStaff, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/depart — trainer marks departure */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiStaff())) return err("unauthorized", "Login required", 401);
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  try {
    await markDeparted(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
