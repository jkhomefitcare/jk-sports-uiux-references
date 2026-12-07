import { db } from "@/db/index";
import { eq } from "drizzle-orm";
import { trainerApplications as trainerApplicationsTable } from "@/db/schema";
import { decideTrainerApplication } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUserRole, getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/decide — owner approves/rejects an application.
 *
 * On approval:
 *   1. Sets trainerApplications.status = "approved"
 *   2. Promotes the application to a trainers row
 *   3. Sets the Supabase Auth user's user_metadata.role = "trainer"
 *
 * On rejection:
 *   1. Sets trainerApplications.status = "rejected" with notice
 *   2. Removes any promoted trainers row
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return err("unauthorized", "Owner login required", 401);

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

    // When approved, link the Supabase user and set their role to "trainer"
    if (status === "approved") {
      const [app] = await db
        .select({ email: trainerApplicationsTable.email, name: trainerApplicationsTable.name })
        .from(trainerApplicationsTable)
        .where(eq(trainerApplicationsTable.code, id))
        .limit(1);
      if (app?.email) {
        try {
          const supabase = await getServerSupabase();
          // Find the Supabase auth user by email
          const { data: { users } } = await supabase.auth.admin.listUsers();
          const targetUser = users?.find((u) => u.email === app.email);
          if (targetUser) {
            await supabase.auth.admin.updateUserById(targetUser.id, {
              user_metadata: { role: "trainer", full_name: app.name ?? null },
            });
          }
        } catch {
          // Supabase role update failed — application is still approved in our DB.
          // The owner can manually set the role in the Supabase Dashboard.
        }
      }
    }

    return ok({ ok: true, status });
  } catch (e) {
    return unpackError(e);
  }
}
