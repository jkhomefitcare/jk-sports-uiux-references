import { listPublicProducts } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/products — public active product catalog */
export async function GET() {
  try {
    return ok(await listPublicProducts());
  } catch (e) {
    return unpackError(e);
  }
}

