import { z } from "zod";
import {
  createWorkoutPlanTemplate,
  deleteWorkoutPlanTemplate,
  getWorkoutPlanTemplate,
  listWorkoutPlanTemplates,
  upsertWorkoutPlanItems,
  updateWorkoutPlanTemplate,
} from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const templateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.string().trim().min(1).max(40).default("General"),
  description: z.string().trim().max(500).optional(),
  dayCount: z.coerce.number().int().min(1).max(30).default(1),
  isActive: z.boolean().default(true),
  coverImageUrl: z.string().trim().max(600).optional().nullable(),
  sourcePdfUrl: z.string().trim().max(600).optional().nullable(),
});

const itemsSchema = z.array(
  z.object({
    name: z.string().trim().min(1).max(100),
    category: z.string().trim().max(40).optional(),
    subcategory: z.string().trim().max(40).optional().nullable(),
    exerciseId: z.string().uuid().optional().nullable(),
    sets: z.coerce.number().int().min(0).max(100).optional().nullable(),
    reps: z.coerce.number().int().min(0).max(1000).optional().nullable(),
    durationSec: z.coerce.number().int().min(0).max(86400).optional().nullable(),
    restSec: z.coerce.number().int().min(0).max(3600).optional().nullable(),
    cues: z.string().trim().max(500).optional().nullable(),
    targetAreas: z.array(z.string().trim().max(40)).max(12).optional().default([]),
    mediaUrl: z.string().trim().max(600).optional().nullable(),
    dayOfWeek: z.coerce.number().int().min(1).max(7).optional().nullable(),
    isWarmup: z.boolean().default(false),
    isCoolDown: z.boolean().default(false),
  }),
);

/* GET /api/admin/workout-plans — list active templates (owner) */
export async function GET(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const includeInactive = new URL(request.url).searchParams.get("include_inactive") === "true";
    return ok(await listWorkoutPlanTemplates(includeInactive));
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/workout-plans — create a template (owner) */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = templateSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid template");
  try {
    const row = await createWorkoutPlanTemplate(parsed.data);
    revalidatePath("/admin/workouts");
    revalidatePath("/admin/bookings");
    return ok(row, 201);
  } catch (e) {
    return unpackError(e);
  }
}
