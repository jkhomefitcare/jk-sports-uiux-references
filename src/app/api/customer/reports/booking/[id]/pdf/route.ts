import { renderToBuffer } from "@react-pdf/renderer";
import { getBookingByNoOrId, getBookingDto, getWorkoutForBooking, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";
import { BookingReportDocument } from "@/lib/workout-pdf";

export const dynamic = "force-dynamic";

const last10 = (s?: string | null) => (s ?? "").replace(/\D/g, "").slice(-10);

/* GET /api/customer/reports/booking/:id/pdf — session report PDF.
 * Access: owner, the booking's customer (linked phone), or its assigned trainer. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[report pdf] Clerk lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);

  const { id } = await params;
  try {
    const booking = await getBookingByNoOrId(id);
    if (!booking) return err("not_found", "Booking not found", 404);

    if (session.role === "customer") {
      const me = await getCurrentUser().catch(() => null);
      if (!me?.phone || last10(me.phone) !== last10(booking.customerPhone)) {
        return err("forbidden", "This report belongs to a different customer", 403);
      }
    } else if (session.role === "trainer") {
      const row = await resolveTrainerRowForClerk(session.userId, session.email);
      if (!row || row.id !== booking.trainerId) return err("forbidden", "Only the assigned trainer can download this report", 403);
    }

    const [workout, dto] = await Promise.all([getWorkoutForBooking(booking.bookingNo), getBookingDto(booking.bookingNo)]);
    if (!workout) return err("not_found", "No workout recorded for this booking yet", 404);
    if (!dto) return err("not_found", "Booking not found", 404);

    const buffer = await renderToBuffer(BookingReportDocument({
      booking: {
        id: booking.bookingNo,
        customerName: booking.customerName,
        date: booking.date,
        time: booking.time.slice(0, 5),
        serviceId: dto.serviceId,
        status: String(booking.status ?? ""),
        report: dto.report,
      },
      workout,
    }));
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="JK-Report-${booking.bookingNo}.pdf"`,
      },
    });
  } catch (e) {
    console.error("[report pdf] failed", e);
    return err("internal_error", "Failed to generate report");
  }
}
