import { checkInRegistration } from "@/db/repo";
import { err, ok, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/events/registrations/:id/checkin — owner toggles check-in */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    const okFlag = await checkInRegistration(id);
    if (!okFlag) return err("not_found", "Registration not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
