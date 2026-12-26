import { setServiceActive, updateService } from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { revalidateCatalog } from "@/lib/catalog-revalidate";
import { SERVICE_CATEGORIES } from "@/lib/data";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  tagline: z.string().min(2).max(200).optional(),
  emoji: z.string().max(16).optional(),
  pricePaise: z.coerce.number().int().min(0).optional(),
  durationMin: z.coerce.number().int().min(5).max(480).optional(),
  modes: z.array(z.enum(["home", "centre", "hospital"])).min(1).optional(),
  imageUrl: z.string().max(800).nullable().optional(),
  description: z.string().min(10).optional(),
  includes: z.array(z.string()).min(1).optional(),
  benefits: z.array(z.string()).min(1).optional(),
  checklist: z.array(z.string()).min(1).optional(),
  badge: z.string().max(40).nullable().optional(),
  category: z.enum(SERVICE_CATEGORIES as [string, ...string[]]).optional(),
  isOffer: z.boolean().optional(),
  active: z.boolean().optional(),
});

export const dynamic = "force-dynamic";

/* PATCH /api/admin/services/:id — update a service (owner) */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = updateSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid service update");
  try {
    const row = await updateService((await params).id, parsed.data);
    revalidateCatalog();
    return ok(row);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/services/:id — soft-delete a service (set active=false) (owner) */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const row = await setServiceActive((await params).id, false);
    revalidateCatalog();
    return ok(row);
  } catch (e) {
    return unpackError(e);
  }
}
