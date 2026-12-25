import { clerkClient } from "@clerk/nextjs/server";
import { db } from "@/db/index";
import { eq } from "drizzle-orm";
import {
  trainerApplications as trainerApplicationsTable,
  trainers as trainersTable,
} from "@/db/schema";
import { decideTrainerApplication, logAdminAction } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUser, getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/decide — owner approves/rejects an application.
 *
 * On approval:
 *   1. Sets trainerApplications.status = "approved"
 *   2. Promotes the application to a trainers row (linked to the Clerk user)
 *   3. Sets the Clerk user's publicMetadata.role = "trainer" (Backend API,
 *      server-only — users cannot edit their own public metadata)
 *
 * On rejection:
 *   1. Sets trainerApplications.status = "rejected" with notice
 *   2. Removes any promoted trainers row
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);

  const { id } = await params;
  const body = await readJson(request);
  const status = (body as { status?: unknown })?.status;
  const notice = (body as { notice?: unknown })?.notice;
  if (status !== "approved" && status !== "rejected") {
    return err("validation_error", "status must be 'approved' or 'rejected'");
  }
  try {
    const done = await decideTrainerApplication(id, status, typeof notice === "string" ? notice : undefined);
    if (!done) return err("not_found", "Application not found", 404);

    // When approved, link the Clerk user and set their role to "trainer"
    let agreementDetail: string | null = null;
    if (status === "approved") {
      const [app] = await db
        .select({
          email: trainerApplicationsTable.email,
          agreementVersion: trainerApplicationsTable.agreementVersion,
          agreementAcceptedAt: trainerApplicationsTable.agreementAcceptedAt,
          agreementAcceptedIp: trainerApplicationsTable.agreementAcceptedIp,
        })
        .from(trainerApplicationsTable)
        .where(eq(trainerApplicationsTable.code, id))
        .limit(1);
      if (app?.agreementVersion) {
        agreementDetail = `Agreement ${app.agreementVersion} accepted ${app.agreementAcceptedAt ? app.agreementAcceptedAt.toISOString() : ""}${app.agreementAcceptedIp ? ` · IP ${app.agreementAcceptedIp}` : ""}`.trim();
      }
      if (app?.email) {
        try {
          const clerk = await clerkClient();
          // Find the Clerk user by email
          const { data: users } = await clerk.users.getUserList({
            emailAddress: [app.email],
          });
          const targetUser = users?.[0];
          if (targetUser) {
            await clerk.users.updateUserMetadata(targetUser.id, {
              publicMetadata: { role: "trainer" },
            });
            await db
              .update(trainersTable)
              .set({ clerkUserId: targetUser.id })
              .where(eq(trainersTable.code, id));
          }
        } catch {
          // Clerk role update failed — application is still approved in our DB.
          // The owner can manually set publicMetadata.role = "trainer" in the
          // Clerk Dashboard for this email.
        }
      }
    }

    const me = await getCurrentUser().catch(() => null);
    await logAdminAction({
      actorClerkId: me?.id ?? null,
      actorEmail: me?.email ?? null,
      action: `trainer.application.${status}`,
      target: id,
      detail: [typeof notice === "string" ? notice : null, agreementDetail].filter(Boolean).join(" · ") || null,
    });
    return ok({ ok: true, status });
  } catch (e) {
    return unpackError(e);
  }
}
