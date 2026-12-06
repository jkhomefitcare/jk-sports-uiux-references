import { getBookingByNoOrId, markDeparted } from "@/db/repo";
import { err, ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/depart — trainer marks departure */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  try {
    await markDeparted(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
