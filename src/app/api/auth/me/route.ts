import { currentUser } from "@/lib/api-server";
import { err, ok } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/auth/me */
export async function GET() {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Not logged in", 401);
  return ok(user);
}
