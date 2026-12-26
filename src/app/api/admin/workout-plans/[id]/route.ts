import { z } from "zod";
import {
  applyPlanTemplateToBooking,
  deleteWorkoutPlanTemplate,
  getWorkoutPlanTemplate,
  updateWorkoutPlanTemplate,
  upsertWorkoutPlanItems,
} from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  dayCount: z.coerce.number().int().min(1).max(30).optional(),
  isActive: z.boolean().optional(),
  coverImageUrl: z.string().trim().max(600).optional().nullable(),
  sourcePdfUrl: z.string().trim().max(600).optional().nullable(),
});

/* GET /api/admin/workout-plans/:id — template + items (owner) */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const { id } = await params;
    const dto = await getWorkoutPlanTemplate(id);
    if (!dto) return err("not_found", "Template not found", 404);
    return ok(dto);
  } catch (e) {
    return unpackError(e);
  }
}

/* PATCH /api/admin/workout-plans/:id — update template (owner) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = patchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid update");
  try {
    const row = await updateWorkoutPlanTemplate(id, parsed.data);
    revalidatePath("/admin/workouts");
    revalidatePath("/admin/bookings");
    return ok(row);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/workout-plans/:id — delete template (owner) */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    await deleteWorkoutPlanTemplate(id);
    revalidatePath("/admin/workouts");
    revalidatePath("/admin/bookings");
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/workout-plans/:id/items — replace template items (owner) */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = z.array(
    z.object({
      name: z.string().trim().min(1).max(100),
      category: z.string().trim().max(40).optional(),
      subcategory: z.string().trim().max(40).optional(),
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
  ).safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid items");
  try {
    const out = await upsertWorkoutPlanItems(id, parsed.data);
    revalidatePath("/admin/workouts");
    revalidatePath("/admin/bookings");
    return ok(out, 201);
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/workout-plans/:id/apply — apply template to a booking (owner) */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const body = z.object({ bookingId: z.string().uuid() }).safeParse(await readJson(request));
  if (!body.success) return err("validation_error", "bookingId is required");
  try {
    const result = await applyPlanTemplateToBooking(body.data.bookingId, id);
    revalidatePath("/admin/workouts");
    revalidatePath("/admin/bookings");
    revalidatePath(`/admin/bookings/${body.data.bookingId}`);
    return ok(result);
  } catch (e) {
    return unpackError(e);
  }
}
