import { deleteGalleryItem } from "@/db/repo";
import { err, ok, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* DELETE /api/gallery/[id] — owner removes a photo */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    await deleteGalleryItem(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
