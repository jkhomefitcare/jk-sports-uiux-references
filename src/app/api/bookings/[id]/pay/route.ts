import { getBookingByNoOrId, listTrainers, markPaid, trainerAppBySupabaseUser } from "@/db/repo";
import { err, ok, readJson, apiSession, unpackError } from "@/lib/api-server";
import { markPaidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/pay — owner (or the assigned trainer) records payment collected */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await apiSession();
  if (!session) return err("unauthorized", "Login required", 401);
  const { id } = await params;
  const booking = await getBookingByNoOrId(id);
  if (!booking) return err("not_found", "Booking not found", 404);
  // Owner may record payment; the assigned trainer may record the payment they collected.
  const isOwner = session.role === "owner";
  const trainers = await listTrainers();
  const assignedCode = trainers.find((t) => t.id === booking.trainerId)?.code;
  let isAssignedTrainer = false;
  if (session.role === "trainer") {
    const app = await trainerAppBySupabaseUser(session.userId);
    isAssignedTrainer = !!app?.code && app.code === assignedCode;
  }
  if (!isOwner && !isAssignedTrainer) return err("unauthorized", "Not authorized to record payment for this booking", 403);
  const parsed = markPaidSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Method must be cash or upi");
  try {
    await markPaid(id, parsed.data.method);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
