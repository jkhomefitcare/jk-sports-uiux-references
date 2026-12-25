import { listPublicTrainers } from "@/db/repo";
import { ok, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/trainers — public, listed trainer profiles for the Care Team page
 * and booking surfaces. Phone numbers are stripped (public surface). */
export async function GET() {
  try {
    const rows = await listPublicTrainers();
    return ok(rows.map(({ phone: _phone, ...rest }) => rest));
  } catch (e) {
    return unpackError(e);
  }
}

