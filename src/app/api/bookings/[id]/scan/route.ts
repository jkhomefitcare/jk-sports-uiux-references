import { startSessionFromScan } from "@/db/repo";
import { err, ok, readJson, requireApiStaff, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const scanSchema = z.object({ token: z.string().min(8) });

export const dynamic = "force-dynamic";

/* POST /api/bookings/[id]/scan — trainer scans customer QR → verifies + starts session */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("staff");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = scanSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "A valid QR token is required");
  try {
    const result = await startSessionFromScan(id, parsed.data.token);
    if (!result.ok) {
      if (result.reason === "not_found") return err("not_found", "Booking not found", 404);
      if (result.reason === "wrong_token") return err("validation_error", "QR token does not match this booking");
      return err("bad_status_transition", "This booking cannot be started from a scan right now");
    }
    return ok({ ok: true, booking: result.booking });
  } catch (e) {
    return unpackError(e);
  }
}
