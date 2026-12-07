import { deleteOffer, updateOffer } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";

const offerPatchSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  subtitle: z.string().max(240).nullable().optional(),
  style: z.enum(["bar", "hero", "card"]).optional(),
  imageUrl: z.string().max(2000).nullable().optional(),
  couponCode: z.string().max(40).nullable().optional(),
  discountPct: z.coerce.number().min(0).max(100).optional(),
  discountFlatPaise: z.coerce.number().min(0).optional(),
  linkHref: z.string().max(300).optional(),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.coerce.number().optional(),
});

export const dynamic = "force-dynamic";

/* PATCH /api/admin/offers/[id] — update offer (incl. active switch) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const parsed = offerPatchSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid update");
  try {
    const offer = await updateOffer(id, parsed.data as never);
    if (!offer) return err("not_found", "Offer not found", 404);
    return ok(offer);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/offers/[id] — delete an offer */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    await deleteOffer(id);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
