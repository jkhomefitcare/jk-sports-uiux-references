import { clerkClient } from "@clerk/nextjs/server";
import { buildTrainerState, logAdminAction, resolveTrainerRowForClerk } from "@/db/repo";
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
  if (session.role === "customer") {
    // Post-approval sign-up: the owner approved their application before they
    // had a Clerk login, so their role was never upgraded. If an approved
    // trainer profile matches this email, upgrade the role and proceed.
    try {
      const approved = await resolveTrainerRowForClerk(session.userId, session.email);
      if (!approved?.code) return err("forbidden", "Forbidden", 403);
      const clerk = await clerkClient();
      await clerk.users.updateUserMetadata(session.userId, { publicMetadata: { role: "trainer" } });
      await logAdminAction({
        actorClerkId: session.userId,
        actorEmail: session.email,
        action: "trainer.role.self_heal",
        target: approved.code,
        detail: "Role upgraded on first trainer-app visit (post-approval sign-up)",
      });
    } catch (e) {
      console.error("[trainer/state] role self-heal failed", e);
      return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
    }
  }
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

