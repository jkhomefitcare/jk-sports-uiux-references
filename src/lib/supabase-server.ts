/**
 * Supabase server-only client (Server Components, API routes, middleware-adjacent).
 * Uses cookies() from next/headers — never import this from a Client Component.
 */

import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { resolveRole } from "@/lib/roles";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function getServerSupabase() {
  if (!url || !anon) throw new Error("Supabase env vars missing");
  const cookieStore = await cookies();
  return createServerClient(url, anon, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        cookieStore.set({ name, value, ...options });
      },
      remove(name: string, options: CookieOptions) {
        cookieStore.set({ name, value: "", ...options });
      },
    },
  });
}

/** Get the current Supabase Auth user (server-side). */
export async function getCurrentUser() {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/** Get the current user's role (metadata-based, with admin-email fallback). */
export async function getCurrentUserRole(): Promise<"owner" | "trainer" | "customer" | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return resolveRole({ email: user.email, role: user.user_metadata?.role });
}
