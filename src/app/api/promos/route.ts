import { listPublicPromos } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/promos — public promo broadcast surface (empty when owner has it off) */
export async function GET() {
  try {
    return ok(await listPublicPromos());
  } catch (e) {
    return unpackError(e);
  }
}

