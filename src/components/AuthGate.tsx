"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { destinationForRole, resolveRole, roleFromPublicMetadata, type AppRole } from "@/lib/roles";
import { toast } from "./ui";

type Role = AppRole;

/**
 * Role-based access gate using Clerk.
 *
 * - Unauthenticated → shows "Sign in required" with a link to /sign-in
 * - Wrong role → shows "Wrong role" with a "Switch account" button
 * - requiredRole === "customer" → any signed-in user passes (this is the
 *   default role when Clerk publicMetadata.role is absent)
 * - Correct role → renders children
 *
 * Role is read from Clerk publicMetadata.role (server-set only), with the
 * admin-email list as owner fallback. This is a UI gate only — API routes
 * re-check the role on the server.
 */
export function AuthGate({ requiredRole, children }: { requiredRole: Role; children: ReactNode }) {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const role: Role = resolveRole({
    email,
    role: roleFromPublicMetadata(user?.publicMetadata),
  });

  // Route guards (UI layer; API routes re-check server-side):
  // signed-out → /sign-in; customer on staff areas → /dashboard;
  // trainer on /admin → /trainer. Owner is a superset and may enter the
  // trainer app for support.
  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      router.replace("/sign-in");
      return;
    }
    if (requiredRole === "customer") return;
    if (role === requiredRole) return;
    if (requiredRole === "trainer" && role === "owner") return;
    router.replace(destinationForRole(role));
  }, [isLoaded, user, role, requiredRole, router]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-2 font-body-md text-body-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px] animate-pulse">hourglass_empty</span>
          Checking…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-sm p-8 text-center">
          <p className="text-4xl">🔒</p>
          <h1 className="font-display mt-3 text-2xl font-semibold text-ink">Sign in required</h1>
          <p className="mt-2 text-sm text-ink-secondary/80">
            {requiredRole === "owner"
              ? "The Owner CRM"
              : requiredRole === "trainer"
                ? "The Trainer App"
                : "Your client dashboard"}{" "}
            is protected.
          </p>
          <Link href="/sign-in" className="btn btn-primary mt-6 w-full">
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  // Customer gate: any signed-in user is allowed.
  if (requiredRole === "customer") {
    return <>{children}</>;
  }

  if (role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-sm p-8 text-center">
          <p className="text-4xl">🛡️</p>
          <h1 className="font-display mt-3 text-2xl font-semibold text-ink">Wrong role</h1>
          <p className="mt-2 text-sm text-ink-secondary/80">
            You&apos;re signed in as {role}. This area is for {requiredRole}s.
          </p>
          <button
            className="btn btn-ghost mt-6 w-full"
            onClick={async () => {
              await signOut();
              toast("Signed out");
              router.push("/sign-in");
            }}
          >
            Switch account
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function LogoutButton({ className = "", children }: { className?: string; children?: ReactNode }) {
  const { signOut } = useClerk();
  const router = useRouter();
  return (
    <button
      className={className}
      onClick={async () => {
        await signOut();
        toast("Signed out");
        router.push("/sign-in");
      }}
    >
      {children ?? "Sign out"}
    </button>
  );
}

/**
 * Hook to get the current Clerk user's role.
 */
export function useUserRole(): Role | null {
  const { user, isLoaded } = useUser();
  if (!isLoaded) return null;
  if (!user) return null;
  return resolveRole({
    email: user.primaryEmailAddress?.emailAddress,
    role: roleFromPublicMetadata(user.publicMetadata),
  });
}
