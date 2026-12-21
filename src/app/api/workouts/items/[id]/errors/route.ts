import { z } from "zod";
import { addWorkoutError, getWorkoutItemContext, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err, ok, readJson, trainerAgreementBlocked } from "@/lib/api-server";

export const dynamic = "force-dynamic";

const errorSchema = z.object({
  tags: z.array(z.string().trim().min(1).max(60)).min(1).max(12),
  severity: z.enum(["minor", "moderate", "major"]),
  notes: z.string().trim().max(500).optional(),
});

/* POST /api/workouts/items/:id/errors — assigned trainer/owner logs form errors. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[workout errors] Clerk lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role === "customer") return err("forbidden", "Trainer login required", 403);
  if (await trainerAgreementBlocked(session)) return err("agreement_required", "Please accept the current Trainer Partner Agreement to continue", 403);

  const { id } = await params;
  const parsed = errorSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid error observation");

  try {
    const ctx = await getWorkoutItemContext(id);
    if (!ctx?.booking) return err("not_found", "Workout item not found", 404);
    let trainerUuid: string | null = ctx.booking.trainerId ?? null;
    if (session.role === "trainer") {
      const row = await resolveTrainerRowForClerk(session.userId, session.email);
      if (!row || row.id !== ctx.booking.trainerId) return err("forbidden", "Only the assigned trainer can mark errors", 403);
      trainerUuid = row.id;
    }
    const row = await addWorkoutError(id, trainerUuid, parsed.data);
    return ok(row, 201);
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") return err("not_found", "Workout item not found", 404);
    console.error("[workout errors] failed", e);
    return err("internal_error", "Could not save error observation");
  }
}
