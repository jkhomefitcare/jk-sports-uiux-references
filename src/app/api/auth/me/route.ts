import { err, ok } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* GET /api/auth/me — returns the current Clerk user + role */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return err("unauthorized", "Not logged in", 401);

  return ok({
    role: user.role,
    name: user.fullName,
    email: user.email,
    imageUrl: user.imageUrl ?? undefined,
    userId: user.id,
  });
}

