import { getLiveSessions } from "@/db/repo";
import { err, ok, requireApiRole, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/sessions — live in-service sessions (elapsed + step progress) */
export async function GET() {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  try {
    return ok({ sessions: await getLiveSessions() });
  } catch (e) {
    return unpackError(e);
  }
}
