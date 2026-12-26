import { cancelBookingByCustomer, getBookingByNoOrId } from "@/db/repo";
import { apiSession, err, ok, readJson, unpackError } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  reason: z.string().max(300).optional(),
});

function mapCancelError(e: unknown) {
  const msg = e instanceof Error ? e.message : "";
  if (msg === "trainer_assigned") {
    return err("conflict", "A trainer has been assigned — please contact JK Admin to cancel.", 409);
  }
  if (msg === "cancel_window_closed") {
    return err("conflict", "Free cancellation is no longer available (24h after booking or trainer assigned) — please contact JK Admin.", 409);
  }
  if (msg === "not_found") return err("not_found", "Booking not found", 404);
  console.error("[bookings/[id]/customer-cancel] failed", e);
  return err("internal_error", "Could not cancel booking");
}

/* POST /api/bookings/:id/customer-cancel — customer free-cancel within
 * 24h of booking and before any trainer is assigned. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[bookings/[id]/customer-cancel] Clerk session lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid cancel payload");
  try {
    await cancelBookingByCustomer(id, { reason: parsed.data.reason });
    return ok({ ok: true, cancelled: true });
  } catch (e) {
    return mapCancelError(e);
  }
}
