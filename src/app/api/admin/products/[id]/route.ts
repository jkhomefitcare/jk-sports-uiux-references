import { updateProduct } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  category: z.string().min(1).max(40).optional(),
  pricePaise: z.coerce.number().int().min(0).optional(),
  mrpPaise: z.coerce.number().int().min(0).optional(),
  emoji: z.string().max(16).optional(),
  imageUrl: z.string().max(800).nullable().optional(),
  stock: z.coerce.number().int().min(0).optional(),
  blurb: z.string().max(200).nullable().optional(),
  active: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

/* PATCH /api/admin/products/:id — update a product (owner) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = updateSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid product update");
  try {
    const row = await updateProduct((await params).id, parsed.data);
    return ok(row);
  } catch (e) {
    return unpackError(e);
  }
}
