import { getBookingDto } from "@/db/repo";
import { err, ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/bookings/:id — public lookup by booking number (sanitized: no address/notes/report/visitToken) */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const dto = await getBookingDto(id, { includeSensitive: false });
    if (!dto) return err("not_found", "Booking not found", 404);
    return ok(dto);
  } catch (e) {
    return unpackError(e);
  }
}
