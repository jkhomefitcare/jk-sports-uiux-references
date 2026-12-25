import { confirmCustomerReceipt, getBookingByNoOrId } from "@/db/repo";
import { apiSession, err, ok, unpackError } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/confirm-receipt — customer confirms they received everything */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "customer" && session.role !== "owner") {
    return err("forbidden", "Customer login required", 403);
  }
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  // Authorize: the booking's own customer (phone match), or owner.
  if (session.role === "customer") {
    const me = await getCurrentUser().catch(() => null);
    if (!me?.phone || b.customerPhone.replace(/\D/g, "").slice(-10) !== me.phone.replace(/\D/g, "").slice(-10)) {
      return err("forbidden", "This booking belongs to a different customer", 403);
    }
  }
  try {
    const okResult = await confirmCustomerReceipt(id);
    if (!okResult) return err("bad_status_transition", "Receipt can only be confirmed after the session is completed", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
