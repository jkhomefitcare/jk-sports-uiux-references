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

    if (role === "customer") {
      // Post-approval sign-up: an approved trainer who signed up AFTER approval
      // still has Clerk role "customer" (decide-time upgrade found no login).
      // Probe the trainer-state endpoint — it upgrades the role server-side
      // when an approved application matches this email — then reload the
      // Clerk user so the fresh role is honored before redirecting.
      let cancelled = false;
      (async () => {
        try {
          const r = await fetch("/api/trainer/state");
          if (!cancelled && r.ok) {
            await user.reload().catch(() => {});
            if (!cancelled) router.replace("/trainer");
            return;
          }
        } catch {
          // Fall through to the customer landing below.
        }
        if (!cancelled) router.replace(destinationForRole(role));
      })();
      return () => { cancelled = true; };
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
