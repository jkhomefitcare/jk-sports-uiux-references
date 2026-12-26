import { err, ok } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* GET /api/auth/me — returns the current Clerk user + role */
export async function GET() {
  let user;
  try {
    user = await getCurrentUser();
  } catch (e) {
    console.error("[auth/me] Clerk lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!user) return err("unauthorized", "Not logged in", 401);

  return ok({
    role: user.role,
    name: user.fullName,
    email: user.email,
    imageUrl: user.imageUrl ?? undefined,
    userId: user.id,
  });
}
