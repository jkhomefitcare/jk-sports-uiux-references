import { z } from "zod";
import { createExercise, listExercises } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

const exerciseSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().trim().min(1).max(40),
  subcategory: z.string().trim().max(40).optional(),
  targetAreas: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  description: z.string().trim().max(500).optional(),
  cues: z.string().trim().max(500).optional(),
  commonErrors: z.array(z.string().trim().min(1).max(60)).max(12).optional().default([]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional().default("beginner"),
  mediaUrl: z.string().trim().max(600).optional(),
});

/* GET /api/admin/exercises — owner exercise library (all, incl. inactive) */
export async function GET(request: Request) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  try {
    const category = new URL(request.url).searchParams.get("category") ?? undefined;
    return ok(await listExercises({ category }));
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/exercises — owner creates a library exercise */
export async function POST(request: Request) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const parsed = exerciseSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid exercise");
  try {
    const row = await createExercise(parsed.data);
    return ok(row, 201);
  } catch (e) {
    return unpackError(e);
  }
}

