import { cancelEmergency, getBookingByNoOrId } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { apiSession } from "@/lib/api-server";
import { resolveTrainerRowForClerk } from "@/db/repo";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/cancel-emergency — trainer or customer cancels mid-session */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "trainer" && session.role !== "customer") {
    return err("forbidden", "Only a trainer or customer can cancel a session", 403);
  }

  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (!["arrived", "in_service"].includes(b.status ?? "")) {
    return err("bad_status_transition", "Emergency cancel is only available while the session is active", 400);
  }

  // Authorize: trainer must be assigned; customer must own the booking.
  if (session.role === "trainer") {
    const row = await resolveTrainerRowForClerk(session.userId, session.email);
    if (!row || row.id !== b.trainerId) return err("forbidden", "Only the assigned trainer can cancel this session", 403);
  }
  if (session.role === "customer") {
    const me = await getCurrentUser().catch(() => null);
    if (!me?.phone || b.customerPhone.replace(/\D/g, "").slice(-10) !== me.phone.replace(/\D/g, "").slice(-10)) {
      return err("forbidden", "This booking belongs to a different customer", 403);
    }
  }

  const body = await readJson(request);
  const reason = (body as { reason?: string })?.reason ?? "Emergency cancel";
  const cancelledBy = session.role === "trainer" ? "trainer" : "customer";

  try {
    const okResult = await cancelEmergency(id, reason, cancelledBy);
    if (!okResult) return err("bad_status_transition", "Emergency cancel is only available while the session is active", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
