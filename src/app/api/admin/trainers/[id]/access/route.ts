import { clerkClient } from "@clerk/nextjs/server";
import { db } from "@/db/index";
import { eq, sql } from "drizzle-orm";
import {
  trainerApplications as trainerApplicationsTable,
  trainers as trainersTable,
} from "@/db/schema";
import { logAdminAction } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUser, getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const ACTIONS = ["trainer-on", "trainer-off", "admin-grant", "admin-revoke", "suspend", "unsuspend"] as const;
type Action = (typeof ACTIONS)[number];

/* POST /api/admin/trainers/[id]/access — owner-only panel-access toggles.
 * Actions act on the trainer's linked Clerk login:
 *   trainer-on/off → publicMetadata.role = "trainer" / "customer"
 *   admin-grant/revoke → publicMetadata.role = "owner" / "customer"
 *   suspend/unsuspend → Clerk ban/unban (full login lockout)
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);

  const { id } = await params;
  const body = await readJson(request);
  const action = (body as { action?: unknown })?.action;
  if (typeof action !== "string" || !(ACTIONS as readonly string[]).includes(action)) {
    return err("validation_error", `action must be one of: ${ACTIONS.join(", ")}`);
  }

  try {
    // Resolve the linked Clerk login for this trainer code.
    const [tRow] = await db.select({ clerkUserId: trainersTable.clerkUserId })
      .from(trainersTable).where(sql`${trainersTable.code} = ${id}`).limit(1);
    let clerkUserId = tRow?.clerkUserId ?? null;
    if (!clerkUserId) {
      const [app] = await db.select({ clerkUserId: trainerApplicationsTable.clerkUserId })
        .from(trainerApplicationsTable).where(eq(trainerApplicationsTable.code, id)).limit(1);
      clerkUserId = app?.clerkUserId ?? null;
    }
    if (!clerkUserId) {
      return err("validation_error", "No login linked to this trainer yet — they must sign up with their application email first (linking is automatic on first trainer-app visit).");
    }

    // Self-lockout guard: never revoke/suspend your own admin access.
    const me = await getCurrentUser();
    if (me && me.id === clerkUserId && action !== "trainer-on" && action !== "unsuspend") {
      return err("validation_error", "You can't remove your own access.");
    }

    const clerk = await clerkClient();
    switch (action as Action) {
      case "trainer-on":
        await clerk.users.updateUserMetadata(clerkUserId, { publicMetadata: { role: "trainer" } });
        break;
      case "trainer-off":
      case "admin-revoke":
        await clerk.users.updateUserMetadata(clerkUserId, { publicMetadata: { role: "customer" } });
        break;
      case "admin-grant":
        await clerk.users.updateUserMetadata(clerkUserId, { publicMetadata: { role: "owner" } });
        break;
      case "suspend":
        await clerk.users.banUser(clerkUserId);
        break;
      case "unsuspend":
        await clerk.users.unbanUser(clerkUserId);
        break;
    }
    await logAdminAction({
      actorClerkId: me?.id ?? null,
      actorEmail: me?.email ?? null,
      action: `trainer.access.${action}`,
      target: id,
      detail: clerkUserId,
    });
    return ok({ ok: true, action });
  } catch (e) {
    return unpackError(e);
  }
}
