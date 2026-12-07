import { bulkCreateCoupons, createCoupon, listCoupons } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";

const couponSchema = z.object({
  code: z.string().min(3).max(40),
  discountPct: z.coerce.number().min(0).max(100),
  maxUses: z.coerce.number().int().min(1).optional(),
});

const bulkSchema = z.object({
  prefix: z.string().min(1).max(12),
  count: z.coerce.number().int().min(1).max(200),
  discountPct: z.coerce.number().min(0).max(100),
  maxUses: z.coerce.number().int().min(1).optional(),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/coupons — all coupons */
export async function GET() {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  try {
    return ok(await listCoupons());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/coupons — create one coupon, or bulk-generate with {prefix,count} */
export async function POST(request: Request) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const body = await readJson(request);
  if (body && typeof body === "object" && "prefix" in body) {
    const parsed = bulkSchema.safeParse(body);
    if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid bulk request");
    try {
      const coupons = await bulkCreateCoupons(parsed.data.prefix, parsed.data.count, parsed.data.discountPct, parsed.data.maxUses);
      return ok({ coupons }, 201);
    } catch (e) {
      return unpackError(e);
    }
  }
  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid coupon");
  try {
    const coupon = await createCoupon(parsed.data);
    return ok(coupon, 201);
  } catch (e) {
    return unpackError(e);
  }
}
