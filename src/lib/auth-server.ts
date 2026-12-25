/**
 * Clerk server-side auth helpers (Server Components, API routes).
 * Never import this from a Client Component — use Clerk hooks there.
 *
 * Supabase is database/storage only in this app; all identity (email +
 * password, Google OAuth) is handled by Clerk.
 */

import { currentUser } from "@clerk/nextjs/server";
import { resolveRole, roleFromPublicMetadata, type AppRole } from "@/lib/roles";

export type AppUser = {
  /** Clerk user ID (`user_…`). */
  id: string;
  email: string | null;
  name: string;
  fullName: string | null;
  imageUrl: string | null;
  phone: string | null;
  role: AppRole;
  publicMetadata: Record<string, unknown>;
};

/** Get the current Clerk user (server-side). Returns null when signed out. */
export async function getCurrentUser(): Promise<AppUser | null> {
  const user = await currentUser();
  if (!user) return null;

  const email =
    user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null;
  const fullName =
    user.fullName ??
    ([user.firstName, user.lastName].filter(Boolean).join(" ") || null);
  const publicMetadata = (user.publicMetadata ?? {}) as Record<string, unknown>;
  // Display-only fallback: imported Supabase users may carry `phone` in
  // unsafeMetadata. Never use metadata from unsafeMetadata for authorization.
  const unsafeMetadata = (user.unsafeMetadata ?? {}) as Record<string, unknown>;
  const phoneFromMetadata = [publicMetadata.phone, unsafeMetadata.phone].find(
    (v): v is string => typeof v === "string" && v.length > 0,
  );

  return {
    id: user.id,
    email,
    name: fullName ?? email?.split("@")[0] ?? "there",
    fullName,
    imageUrl: user.imageUrl ?? null,
    phone: user.primaryPhoneNumber?.phoneNumber ?? phoneFromMetadata ?? null,
    role: resolveRole({ email, role: roleFromPublicMetadata(publicMetadata) }),
    publicMetadata,
  };
}

/** Get the current user's role (Clerk publicMetadata, with admin-email fallback). */
export async function getCurrentUserRole(): Promise<AppRole | null> {
  const user = await getCurrentUser();
  return user ? user.role : null;
}
