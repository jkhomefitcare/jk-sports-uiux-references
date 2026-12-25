import { getActiveOffers } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/offers — public: active offers (within dates) */
export async function GET() {
  try {
    const offers = await getActiveOffers();
    return ok(offers);
  } catch (e) {
    return unpackError(e);
  }
}

