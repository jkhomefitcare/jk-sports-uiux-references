import { decideTrainerApplication } from "@/db/repo";
import { err, ok, readJson, requireOwner, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/decide — owner approves/rejects an application */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireOwner())) return err("unauthorized", "Owner login required", 401);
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
    return ok({ ok: true, status });
  } catch (e) {
    return unpackError(e);
  }
}
