import { err, ok, readJson, rateLimit, clientIp } from "@/lib/api-server";
import { loginSchema } from "@/lib/validation";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/* POST /api/auth/login — sign in with Supabase Auth */
export async function POST(request: Request) {
  if (!rateLimit(`login:${clientIp(request)}`, 20)) return err("rate_limited", "Too many attempts — try again in a minute", 429);
  const parsed = loginSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Email and password required (min 8 chars)");

  const supabase = await getServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return err("unauthorized", error.message, 401);
  return ok({ ok: true });
}
