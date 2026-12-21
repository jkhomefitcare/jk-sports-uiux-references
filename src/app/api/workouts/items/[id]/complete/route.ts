import { completeWorkoutItem, getWorkoutItemContext, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err, ok, readJson, trainerAgreementBlocked } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const last10 = (s?: string | null) => (s ?? "").replace(/\D/g, "").slice(-10);

/* POST /api/workouts/items/:id/complete {as:"trainer"|"customer"} — dual verification.
 * Trainer: assigned trainer or owner. Customer: booking phone matches signed-in phone, or owner. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[workout complete] Clerk lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);

  const { id } = await params;
  const body = await readJson(request);
  const as = (body as { as?: unknown })?.as;
  if (as !== "trainer" && as !== "customer") return err("validation_error", "as must be trainer or customer");

  try {
    const ctx = await getWorkoutItemContext(id);
    if (!ctx?.booking) return err("not_found", "Workout item not found", 404);

    if (as === "trainer") {
      if (session.role === "customer") return err("forbidden", "Trainer login required", 403);
      if (session.role === "trainer") {
        if (await trainerAgreementBlocked(session)) return err("agreement_required", "Please accept the current Trainer Partner Agreement to continue", 403);
        const row = await resolveTrainerRowForClerk(session.userId, session.email);
        if (!row || row.id !== ctx.booking.trainerId) return err("forbidden", "Only the assigned trainer can verify this exercise", 403);
      }
    } else {
      if (session.role === "trainer") return err("forbidden", "Customer login required", 403);
      if (session.role === "customer") {
        const me = await getCurrentUser().catch(() => null);
        if (!me?.phone || last10(me.phone) !== last10(ctx.booking.customerPhone)) {
          return err("forbidden", "This workout belongs to a different customer", 403);
        }
      }
    }

    const label = as === "trainer" ? session.email ?? session.userId : session.email ?? session.userId;
    const row = await completeWorkoutItem(id, as, label);
    return ok({ ok: true, id: row.id, trainerDoneAt: row.trainerDoneAt, customerDoneAt: row.customerDoneAt });
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") return err("not_found", "Workout item not found", 404);
    console.error("[workout complete] failed", e);
    return err("internal_error", "Could not save completion");
  }
}
