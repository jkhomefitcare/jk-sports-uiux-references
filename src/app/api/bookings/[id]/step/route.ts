import { completePlanStep } from "@/db/repo";
import { err, ok, readJson, requireApiStaff, unpackError } from "@/lib/api-server";
import { z } from "zod";

const stepSchema = z.object({ index: z.number().int().min(0), title: z.string().max(120).optional() });

export const dynamic = "force-dynamic";

/* POST /api/bookings/[id]/step — trainer marks a plan step complete during the session */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiStaff())) return err("unauthorized", "Login required", 401);
  const { id } = await params;
  const parsed = stepSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid step payload");
  try {
    const okResult = await completePlanStep(id, parsed.data.index, parsed.data.title);
    if (!okResult) return err("bad_status_transition", "Session is not live");
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
