import { deleteGalleryItem } from "@/db/repo";
import { err, ok, requireApiRole, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* DELETE /api/gallery/[id] — owner removes a photo */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    await deleteGalleryItem(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
