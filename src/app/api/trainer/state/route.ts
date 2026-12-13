import { buildTrainerState, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err, ok } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/trainer/state — scoped bundle for the trainer app (own profile +
 * own bookings only). Replaces the owner-only /api/admin/state for signed-in
 * trainers, so trainer identity comes from the Clerk session, not a default. */
export async function GET() {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[trainer/state] Clerk session lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role === "customer") return err("forbidden", "Forbidden", 403);
  try {
    const row = await resolveTrainerRowForClerk(session.userId, session.email);
    if (!row?.code) {
      return err("not_found", "No trainer profile is linked to this account yet. If you just signed up, ask the owner to approve/link your application.", 404);
    }
    const state = await buildTrainerState(row.code);
    if (!state) return err("not_found", "Trainer profile not found", 404);
    return ok(state);
  } catch (e) {
    console.error("[trainer/state] failed", e);
    return err("internal_error", "Failed to load trainer data");
  }
}
