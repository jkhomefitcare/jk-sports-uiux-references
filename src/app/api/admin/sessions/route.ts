import { getLiveSessions } from "@/db/repo";
import { err, ok, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/sessions — live in-service sessions (elapsed + step progress) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok({ sessions: await getLiveSessions() });
  } catch (e) {
    return unpackError(e);
  }
}

