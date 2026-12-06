import { loginUser, loginUserFromDb, withSession } from "@/lib/api-server";
import { err, ok, readJson } from "@/lib/api-server";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/auth/login — sets a signed session cookie */
export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Email and password required (min 8 chars)");
  // Try Supabase-approved trainers first, then demo rules.
  const dbUser = await loginUserFromDb(parsed.data.email, parsed.data.password);
  const user = dbUser ?? loginUser(parsed.data.email, parsed.data.password);
  if (!user) return err("unauthorized", "Invalid credentials", 401);
  return withSession(ok(user), user);
}
