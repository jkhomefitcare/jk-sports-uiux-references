import { ok } from "@/lib/api-server";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/* POST /api/auth/logout — sign out of Supabase Auth */
export async function POST() {
  const supabase = await getServerSupabase();
  await supabase.auth.signOut();
  return ok({ ok: true });
}
