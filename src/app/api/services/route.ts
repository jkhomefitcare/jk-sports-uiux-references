import { listServices } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/services — public active service catalog */
export async function GET() {
  try {
    return ok(await listServices());
  } catch (e) {
    return unpackError(e);
  }
}
