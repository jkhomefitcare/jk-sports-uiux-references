import { getBookingByNoOrId, submitReview } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { submitReviewSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/reviews — customer reviews a completed/departed booking */
export async function POST(request: Request) {
  const parsed = submitReviewSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  const { bookingId, ...review } = parsed.data;
  const b = await getBookingByNoOrId(bookingId);
  if (!b) return err("not_found", "Booking not found", 404);
  if (!["completed", "departed"].includes(b.status ?? "")) return err("bad_status_transition", "Reviews open after the service is completed");
  try {
    await submitReview(bookingId, review);
    return ok({ ok: true }, 201);
  } catch (e) {
    if (e instanceof Error && e.message === "already_reviewed") return err("conflict", "This booking already has a review", 409);
    return unpackError(e);
  }
}
