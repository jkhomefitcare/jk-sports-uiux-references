import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  isFeatured: z.boolean().optional(),
  displayName: z.string().trim().max(100).optional().nullable(),
});

/* GET /api/admin/reviews — all reviews for moderation (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const { listAdminReviews } = await import("@/db/repo");
    const reviews = await listAdminReviews();
    return ok(reviews);
  } catch (e) {
    return unpackError(e);
  }
}

/* PATCH /api/admin/reviews/:id — feature/unfeature a review or set display name (owner) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = patchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid update");
  try {
    const { updateReview } = await import("@/db/repo");
    await updateReview(id, parsed.data);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/reviews/:id — delete a review (owner) */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    const { deleteReview } = await import("@/db/repo");
    await deleteReview(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
