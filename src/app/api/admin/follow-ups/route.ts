import { getFollowUps } from "@/db/repo";
import { err, ok, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/follow-ups — pending follow-up queue for the admin */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok({ followUps: await getFollowUps() });
  } catch (e) {
    return unpackError(e);
  }
}

