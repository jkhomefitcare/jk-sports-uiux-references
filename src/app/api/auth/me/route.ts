import { err, ok } from "@/lib/api-server";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/* GET /api/auth/me — returns the current Supabase Auth user + role */
export async function GET() {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return err("unauthorized", "Not logged in", 401);

  const role = (data.user.user_metadata?.role as "owner" | "trainer" | "customer" | undefined) ?? "customer";
  return ok({
    role,
    name: data.user.user_metadata?.full_name ?? null,
    email: data.user.email ?? null,
    imageUrl: data.user.user_metadata?.avatar_url ?? undefined,
    userId: data.user.id,
  });
}
