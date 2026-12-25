import { computeSessionQuality, getBookingByNoOrId } from "@/db/repo";
import { err, ok, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/bookings/:id/quality — session quality score (owner/trainer/customer) */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  try {
    const quality = await computeSessionQuality(id);
    if (!quality) return err("not_found", "Could not compute quality", 404);
    return ok(quality);
  } catch (e) {
    return unpackError(e);
  }
}
