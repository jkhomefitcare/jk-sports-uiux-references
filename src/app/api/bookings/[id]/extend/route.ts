import { z } from "zod";
import { extendBookingSession, getBookingByNoOrId, resolveTrainerRowForClerk } from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

const extendSchema = z.object({
  extraMinutes: z.union([z.literal(15), z.literal(30)], { message: "Extension must be 15 or 30 minutes" }),
});

/* POST /api/bookings/:id/extend — trainer logs a customer-requested in-app
 * session extension at pro-rata pricing (Agreement Clause 4: no unrecorded
 * overtime / off-app cash). Owner may also extend on the customer's behalf. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const b = await getBookingByNoOrId(id);
  if (!b) return err("not_found", "Booking not found", 404);
  if (!["arrived", "in_service"].includes(b.status ?? "")) {
    return err("bad_status_transition", "Extensions can only be logged while the session is active", 400);
  }
  // Authorize: assigned trainer or owner.
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row || row.id !== b.trainerId) return err("forbidden", "Only the assigned trainer can extend this session", 403);
  }
  const parsed = extendSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid extension");
  try {
    const result = await extendBookingSession(id, parsed.data.extraMinutes);
    if (!result.ok) {
      if (result.reason === "not_found") return err("not_found", "Booking not found", 404);
      if (result.reason === "validation_error") return err("validation_error", "Extension must be 15 or 30 minutes");
      return err("bad_status_transition", "Extensions can only be logged while the session is active", 400);
    }
    return ok({ ok: true, durationMin: result.durationMin, pricePaise: result.pricePaise, extensionPaise: result.extensionPaise });
  } catch (e) {
    return unpackError(e);
  }
}
