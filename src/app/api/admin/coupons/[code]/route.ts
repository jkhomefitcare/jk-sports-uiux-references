import { deleteCoupon, toggleCoupon } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* PATCH /api/admin/coupons/[code] — toggle coupon active state */
export async function PATCH(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { code } = await params;
  const body = (await readJson(request)) as { active?: boolean } | null;
  const active = body?.active !== false;
  try {
    const coupon = await toggleCoupon(code.toUpperCase(), active);
    if (!coupon) return err("not_found", "Coupon not found", 404);
    return ok(coupon);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/coupons/[code] — delete a coupon */
export async function DELETE(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { code } = await params;
  try {
    await deleteCoupon(code.toUpperCase());
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
