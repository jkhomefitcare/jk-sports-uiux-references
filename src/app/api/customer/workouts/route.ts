import { getWorkoutsByPhone } from "@/db/repo";
import { err, ok } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* GET /api/customer/workouts — signed-in customer's routines (matched by linked phone). */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return err("unauthorized", "Login required", 401);
  if (!user.phone) return ok([]);
  try {
    const workouts = await getWorkoutsByPhone(user.phone);
    return ok(workouts);
  } catch (e) {
    console.error("[customer workouts] failed", e);
    return err("internal_error", "Failed to load your workouts");
  }
}

