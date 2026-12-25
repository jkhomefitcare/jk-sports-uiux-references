import { setOrderStatus } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { setOrderStatusSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* PATCH /api/orders/:id — owner updates order status */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  const parsed = setOrderStatusSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid order status");
  try {
    const okFlag = await setOrderStatus(id, parsed.data.status);
    if (!okFlag) return err("not_found", "Order not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
