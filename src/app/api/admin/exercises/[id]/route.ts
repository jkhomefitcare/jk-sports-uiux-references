import { z } from "zod";
import { updateExercise } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  subcategory: z.string().trim().max(40).nullable().optional(),
  targetAreas: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  cues: z.string().trim().max(500).nullable().optional(),
  commonErrors: z.array(z.string().trim().min(1).max(60)).max(12).optional(),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  mediaUrl: z.string().trim().max(600).nullable().optional(),
  active: z.boolean().optional(),
});

/* PATCH /api/admin/exercises/:id — owner edits a library exercise */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const parsed = patchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid exercise");
  try {
    const row = await updateExercise(id, parsed.data);
    return ok(row);
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") return err("not_found", "Exercise not found", 404);
    return unpackError(e);
  }
}

/* DELETE /api/admin/exercises/:id — owner deactivates (soft delete) */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    const row = await updateExercise(id, { active: false });
    return ok(row);
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") return err("not_found", "Exercise not found", 404);
    return unpackError(e);
  }
}
