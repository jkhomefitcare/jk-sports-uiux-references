import { updateBookingPlan } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const planSchema = z.object({
  steps: z.array(z.object({ title: z.string().min(1).max(160), detail: z.string().max(500).optional() })).max(50),
});

export const dynamic = "force-dynamic";

/* POST /api/admin/bookings/[id]/plan — owner sets per-customer session command lines */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = planSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid plan");
  try {
    const okResult = await updateBookingPlan(id, parsed.data.steps);
    if (!okResult) return err("not_found", "Booking not found", 404);
    return ok({ ok: true, steps: parsed.data.steps });
  } catch (e) {
    return unpackError(e);
  }
}
