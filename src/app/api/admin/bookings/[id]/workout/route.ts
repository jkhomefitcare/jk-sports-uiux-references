import { z } from "zod";
import { getBookingByNoOrId, getWorkoutForBooking, upsertBookingWorkout, pushActivity } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUserRole } from "@/lib/auth-server";
import { whatsappLink } from "@/lib/utils";

export const dynamic = "force-dynamic";

const itemSchema = z.object({
  exerciseId: z.string().uuid().optional(),
  name: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  subcategory: z.string().trim().max(40).optional(),
  sets: z.coerce.number().int().min(0).max(100).nullable().optional(),
  reps: z.coerce.number().int().min(0).max(500).nullable().optional(),
  durationSec: z.coerce.number().int().min(0).max(7200).nullable().optional(),
  restSec: z.coerce.number().int().min(0).max(3600).nullable().optional(),
  cues: z.string().trim().max(500).nullable().optional(),
  mediaUrl: z.string().trim().max(600).nullable().optional(),
  targetAreas: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
}).refine((v) => Boolean(v.exerciseId || v.name?.trim()), { message: "Each item needs an exercise" });

const upsertSchema = z.object({
  title: z.string().trim().max(80).optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  items: z.array(itemSchema).min(1).max(40),
});

async function ownerGate() {
  const role = await getCurrentUserRole();
  if (role === "owner") return null;
  return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
}

/* GET /api/admin/bookings/:id/workout — booking workout (owner) */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await ownerGate();
  if (denied) return denied;
  const { id } = await params;
  try {
    const workout = await getWorkoutForBooking(id);
    if (!workout) return err("not_found", "Booking not found", 404);
    return ok(workout);
  } catch (e) {
    return unpackError(e);
  }
}

/* PUT /api/admin/bookings/:id/workout — build/replace the booking routine (owner) */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await ownerGate();
  if (denied) return denied;
  const { id } = await params;
  const parsed = upsertSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid workout");
  try {
    const booking = await getBookingByNoOrId(id);
    if (!booking) return err("not_found", "Booking not found", 404);
    const workout = await upsertBookingWorkout(id, parsed.data);
    await pushActivity(`${booking.customerName} · workout routine assigned · ${parsed.data.items.length} exercises`, "assign");

    // Prepare a WhatsApp notification so the customer knows their tasks are assigned.
    const waMessage = `Hi ${booking.customerName}, your training tasks for ${booking.date} have been assigned by your trainer. Please check your dashboard and confirm each item after the session.`;
    const waUrl = booking.customerPhone ? whatsappLink(booking.customerPhone, waMessage) : null;

    return ok({ ...workout, whatsapp: { message: waMessage, url: waUrl } });
  } catch (e) {
    if (e instanceof Error && e.message === "not_found") return err("not_found", "Booking not found", 404);
    if (e instanceof Error && e.message === "workout_locked") {
      return err("conflict", "This workout has started — edits are locked", 409);
    }
    if (e instanceof Error && e.message.startsWith("validation:")) {
      return err("validation_error", e.message.slice("validation: ".length));
    }
    return unpackError(e);
  }
}
