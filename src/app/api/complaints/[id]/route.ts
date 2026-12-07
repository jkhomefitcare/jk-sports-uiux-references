import { updateComplaint } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { updateComplaintSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* PATCH /api/complaints/:id — owner updates status/assignee/resolution */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const parsed = updateComplaintSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid complaint update");
  try {
    const okFlag = await updateComplaint(id, parsed.data);
    if (!okFlag) return err("not_found", "Complaint not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
