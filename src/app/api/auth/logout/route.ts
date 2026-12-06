import { ok, withoutSession } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/auth/logout — clears the session cookie */
export async function POST() {
  return withoutSession(ok({ ok: true }));
}
