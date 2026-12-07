/**
 * Shared role resolution — used on both the server (src/proxy.ts) and the
 * client (AuthGate, SiteNav, sign-in redirects) so login behavior is
 * consistent everywhere.
 *
 * The admin email list is authoritative: an account signed in with one of
 * these emails is always treated as the owner, regardless of the role stored
 * in Supabase user_metadata. Any other account falls back to its metadata
 * role ("customer" when unset).
 */

export const ADMIN_EMAILS = ["jkhomefitcare@gmail.com"];

export type AppRole = "owner" | "trainer" | "customer";

export function resolveRole(user: { email?: string | null; role?: string | null }): AppRole {
  const email = user.email?.trim().toLowerCase();
  if (email && ADMIN_EMAILS.includes(email)) return "owner";
  if (user.role === "owner" || user.role === "trainer") return user.role;
  return "customer";
}
