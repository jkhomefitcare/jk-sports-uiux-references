"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import posthog from "posthog-js";
import { destinationForRole, resolveRole, roleFromPublicMetadata } from "@/lib/roles";

/**
 * Role-landing page after sign-in/sign-up (manual or Google).
 * Waits for Clerk to finish loading the user, identifies them in
 * PostHog (restoring the login analytics the old /api/auth/login had),
 * then sends them to /admin (owner), /trainer (trainer) or
 * /dashboard (customer).
 */
export default function AuthLand() {
  const router = useRouter();
  const { user, isLoaded } = useUser();

  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    const email = user.primaryEmailAddress?.emailAddress ?? null;
    const role = resolveRole({
      email,
      role: roleFromPublicMetadata(user.publicMetadata),
    });

    try {
      posthog.identify(user.id, { email: email ?? undefined, role });
      posthog.capture(role === "owner" ? "admin_login" : role === "trainer" ? "trainer_login" : "user_login", {
        email: email ?? undefined,
        role,
      });
    } catch {
      // Analytics must never block landing.
    }

    router.replace(destinationForRole(role));
  }, [isLoaded, user, router]);

  // Fallback if Clerk takes unusually long to load.
  useEffect(() => {
    const t = setTimeout(() => router.replace("/dashboard"), 8000);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center font-body-md text-body-md text-on-surface-variant">
      <span className="material-symbols-outlined mr-2 animate-pulse">hourglass_empty</span> Finishing sign-in…
    </div>
  );
}
