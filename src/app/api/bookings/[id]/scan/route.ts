import { resolveTrainerRowForClerk, startSessionFromScan } from "@/db/repo";
import { err, ok, readJson, unpackError, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const scanSchema = z.object({ token: z.string().min(8) });

/* POST /api/bookings/[id]/scan — trainer scans customer QR → verifies + starts session.
 * A trainer may only start their own assigned booking (owner exempt). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = scanSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "A valid QR token is required");

  let trainerUuid: string | null = null;
  if (gate.session!.role === "trainer") {
    const row = await resolveTrainerRowForClerk(gate.session!.userId, gate.session!.email);
    if (!row) return err("forbidden", "Trainer profile not found", 403);
    trainerUuid = row.id;
  }

  try {
    const result = await startSessionFromScan(id, parsed.data.token, { trainerUuid });
    if (!result.ok) {
      if (result.reason === "forbidden") return err("forbidden", "This booking is assigned to another trainer", 403);
      if (result.reason === "not_found") return err("not_found", "Booking not found", 404);
      if (result.reason === "wrong_token") return err("validation_error", "QR token does not match this booking");
      return err("bad_status_transition", "This booking cannot be started from a scan right now");
    }
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
