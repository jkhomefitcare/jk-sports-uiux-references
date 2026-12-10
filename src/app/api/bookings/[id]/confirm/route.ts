import { confirmBooking, getBookingByNoOrId } from "@/db/repo";
import { err, ok, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { track } from "@/lib/posthog-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/confirm — owner confirm */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  try {
    await confirmBooking(id);
    track("booking_confirmed", booking.customerPhone, {
      bookingNo: booking.bookingNo,
      serviceId: booking.serviceId,
      pricePaise: booking.pricePaise,
    });
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
