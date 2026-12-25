import { deletePost, updatePost } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const postPatchSchema = z.object({
  title: z.string().min(1).max(160).optional(),
  tag: z.string().max(60).nullable().optional(),
  excerpt: z.string().max(400).nullable().optional(),
  body: z.string().max(20000).nullable().optional(),
  imageUrl: z.string().max(2000).nullable().optional(),
  published: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

/* PATCH /api/admin/posts/[id] — update post (incl. publish toggle) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = postPatchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid update");
  try {
    const post = await updatePost(id, parsed.data as never);
    if (!post) return err("not_found", "Post not found", 404);
    return ok(post);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/posts/[id] — delete a post */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    await deletePost(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
