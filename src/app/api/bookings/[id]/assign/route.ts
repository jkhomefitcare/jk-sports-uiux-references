import { assignTrainer, getBookingByNoOrId } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const assignBodySchema = z.object({ trainerId: z.string().min(1) });

/* POST /api/bookings/:id/assign — owner assigns trainer */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  const parsed = assignBodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Trainer id required");
  try {
    await assignTrainer(id, parsed.data.trainerId);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
