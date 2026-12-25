import { buildAdminState } from "@/db/repo";
import { err, ok, requireApiRole ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/state — full operational state (owner only) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok(await buildAdminState());
  } catch {
    return err("internal_error", "Failed to load admin state");
  }
}

