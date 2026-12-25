import { getBookingByNoOrId, reportSessionDispute } from "@/db/repo";
import { apiSession, err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const disputeBodySchema = z.object({ reason: z.string().trim().min(3, "Describe the problem").max(500) });

/* POST /api/bookings/:id/dispute — the booking's own customer (or owner)
 * flags a live/recent session: trainer left early, session cut short, etc.
 * This never ends the session by itself; it holds payout for owner review. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "customer" && session.role !== "owner") {
    return err("forbidden", "Customer login required", 403);
  }
  const parsed = disputeBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");

  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (session.role === "customer") {
    const me = await getCurrentUser().catch(() => null);
    if (!me?.phone || b.customerPhone.replace(/\D/g, "").slice(-10) !== me.phone.replace(/\D/g, "").slice(-10)) {
      return err("forbidden", "This booking belongs to a different customer", 403);
    }
  }
  try {
    const done = await reportSessionDispute(id, parsed.data.reason);
    if (!done) return err("bad_status_transition", "A concern can only be raised while the session is active or just completed", 400);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
