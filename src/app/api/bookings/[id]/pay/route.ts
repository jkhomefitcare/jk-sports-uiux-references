import { getBookingByNoOrId, markPaid } from "@/db/repo";
import { err, ok, readJson, requireOwner, unpackError } from "@/lib/api-server";
import { markPaidSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/bookings/:id/pay — owner marks payment collected */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireOwner())) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  if (!(await getBookingByNoOrId(id))) return err("not_found", "Booking not found", 404);
  const parsed = markPaidSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Method must be cash or upi");
  try {
    await markPaid(id, parsed.data.method);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
