import { createProduct, listProducts } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const productSchema = z.object({
  name: z.string().min(2).max(80),
  category: z.string().min(1).max(40),
  pricePaise: z.coerce.number().int().min(0),
  mrpPaise: z.coerce.number().int().min(0),
  emoji: z.string().max(16).optional().default(""),
  imageUrl: z.string().trim().max(600).optional().transform((v) => (v && v.startsWith("https://") ? v : undefined)),
  stock: z.coerce.number().int().min(0).optional().default(0),
  blurb: z.string().max(200).optional(),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/products — full inventory (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok(await listProducts());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/products — add a product (owner) */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = productSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid product");
  try {
    const product = await createProduct(parsed.data);
    return ok(product, 201);
  } catch (e) {
    return unpackError(e);
  }
}

