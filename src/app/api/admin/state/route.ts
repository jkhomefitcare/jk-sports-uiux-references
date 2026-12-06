import { buildAdminState } from "@/db/repo";
import { err, ok, currentUser } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/state — full operational state (owner or trainer surfaces) */
export async function GET() {
  if (!(await currentUser())) return err("unauthorized", "Login required", 401);
  try {
    return ok(await buildAdminState());
  } catch {
    return err("internal_error", "Failed to load admin state");
  }
}
