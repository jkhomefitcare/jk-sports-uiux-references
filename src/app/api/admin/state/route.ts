import { buildAdminState } from "@/db/repo";
import { err, ok, requireApiRole } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/state — full operational state (owner only) */
export async function GET() {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  try {
    return ok(await buildAdminState());
  } catch {
    return err("internal_error", "Failed to load admin state");
  }
}
