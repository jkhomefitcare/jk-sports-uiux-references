/**
 * Shared role resolution — used on the server (proxy, API routes) and the
 * client (AuthGate, SiteNav, sign-in redirects) so login behavior is
 * consistent everywhere.
 *
 * Auth provider is Clerk. The authoritative role lives in the user's Clerk
 * `publicMetadata.role` ("owner" | "trainer" | "customer") — it can only be
 * set via the Clerk Backend API / Dashboard, never by the user. Do NOT trust
 * `unsafeMetadata.role`: imported Supabase users land there, and users can
 * edit their own unsafe metadata.
 *
 * The admin email list is authoritative: an account signed in with one of
 * these emails is always treated as the owner, regardless of stored role.
 * Any other account falls back to its public-metadata role ("customer"
 * when unset).
 */

export const ADMIN_EMAILS = ["jkhomefitcare@gmail.com"];

export type AppRole = "owner" | "trainer" | "customer";

export function resolveRole(user: { email?: string | null; role?: string | null }): AppRole {
  const email = user.email?.trim().toLowerCase();
  if (email && ADMIN_EMAILS.includes(email)) return "owner";
  if (user.role === "owner" || user.role === "trainer") return user.role;
  return "customer";
}

/** Read `role` from a Clerk publicMetadata object (unknown-shaped input). */
export function roleFromPublicMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== "object") return null;
  const role = (metadata as { role?: unknown }).role;
  return typeof role === "string" ? role : null;
}

/** Landing page for a signed-in user, by role. */
export function destinationForRole(role: AppRole): string {
  return role === "owner" ? "/admin" : role === "trainer" ? "/trainer" : "/dashboard";
}
