import { declineTrainerInterest } from "@/db/repo";
import { err, ok, readJson, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  note: z.string().max(300).optional(),
});

/* POST /api/admin/bookings/:id/interest/:trainerId/decline — owner declines
 * one trainer's interest without assigning anyone. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; trainerId: string }> },
) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id, trainerId } = await params;
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid decline payload");
  try {
    await declineTrainerInterest(id, trainerId, gate.session!.email);
    return ok({ ok: true, declined: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "not_found") return err("not_found", "Interest not found", 404);
    console.error("[admin/bookings/[id]/interest/decline] failed", e);
    return err("internal_error", "Could not decline interest");
  }
}
