import { getBookingByNoOrId, listTrainers, recordCollection, trainerAppByClerkUser, verifyCollection } from "@/db/repo";
import { err, ok, readJson, apiSession, unpackError } from "@/lib/api-server";
import { markPaidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/pay — on-site collection flow:
 *  - assigned trainer records cash/UPI collected → pending_owner_verification
 *  - owner verifies the collection (UTR checked) → paid */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role === "customer") return err("forbidden", "Forbidden", 403);
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  const parsed = markPaidSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Method must be cash or upi");
  try {
    if (session.role === "owner") {
      await verifyCollection(id, parsed.data.method);
      return ok({ ok: true, paymentStatus: "paid" });
    }
    // Trainer: must be the assigned trainer for this booking.
    const trainers = await listTrainers();
    const assignedCode = trainers.find((t) => t.id === booking.trainerId)?.code;
    const app = await trainerAppByClerkUser(session.userId);
    if (!app?.code || app.code !== assignedCode) {
      return err("forbidden", "Only the assigned trainer can record collection for this booking", 403);
    }
    await recordCollection(id, parsed.data.method);
    return ok({ ok: true, paymentStatus: "pending_owner_verification" });
  } catch (e) {
    return unpackError(e);
  }
}
