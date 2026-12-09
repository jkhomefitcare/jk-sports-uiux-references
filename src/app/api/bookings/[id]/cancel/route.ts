import { cancelBooking, getBookingByNoOrId } from "@/db/repo";
import { err, ok, requireApiRole, unpackError } from "@/lib/api-server";
import { track } from "@/lib/posthog-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/cancel — owner cancel */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  try {
    await cancelBooking(id);
    track("booking_cancelled", booking.customerPhone, {
      bookingNo: booking.bookingNo,
      serviceId: booking.serviceId,
      pricePaise: booking.pricePaise,
    });
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
