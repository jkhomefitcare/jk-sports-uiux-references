"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { resolveRole } from "@/lib/roles";
import { toast } from "./ui";

type Role = "owner" | "trainer" | "customer";

/**
 * Role-based access gate using Supabase Auth.
 *
 * - Unauthenticated → shows "Sign in required" with a link to /sign-in
 * - Wrong role → shows "Wrong role" with a "Switch account" button
 * - requiredRole === "customer" → any signed-in user passes (this is the
 *   default role when user_metadata.role is absent)
 * - Correct role → renders children
 *
 * Role is read from Supabase user_metadata.role.
 */
export function AuthGate({ requiredRole, children }: { requiredRole: Role; children: ReactNode }) {
  const [session, setSession] = useState<{ user: any; role: Role | "customer" | null } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      const role = resolveRole({ email: user?.email, role: user?.user_metadata?.role });
      setSession({ user, role });
      setLoaded(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      const role = resolveRole({ email: user?.email, role: user?.user_metadata?.role });
      setSession({ user, role });
      setLoaded(true);

      if (event === "SIGNED_OUT") {
        router.push("/sign-in");
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, router]);

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-2 font-body-md text-body-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px] animate-pulse">hourglass_empty</span>
          Checking…
        </div>
      </div>
    );
  }

  if (!session?.user) {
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

  if (session.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-sm p-8 text-center">
          <p className="text-4xl">🛡️</p>
          <h1 className="font-display mt-3 text-2xl font-semibold text-ink">Wrong role</h1>
          <p className="mt-2 text-sm text-ink-secondary/80">
            You&apos;re signed in as {session.role}. This area is for {requiredRole}s.
          </p>
          <button
            className="btn btn-ghost mt-6 w-full"
            onClick={async () => {
              await supabase.auth.signOut();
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
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  const router = useRouter();
  return (
    <button
      className={className}
      onClick={async () => {
        await supabase.auth.signOut();
        toast("Signed out");
        router.push("/sign-in");
      }}
    >
      {children ?? "Sign out"}
    </button>
  );
}

/**
 * Hook to get the current Supabase user's role.
 */
export function useSupabaseRole(): Role | null {
  const [role, setRole] = useState<Role | "customer" | null>(null);
  const [loaded, setLoaded] = useState(false);
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      const r = resolveRole({ email: user?.email, role: user?.user_metadata?.role });
      setRole(r);
      setLoaded(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      const r = resolveRole({ email: user?.email, role: user?.user_metadata?.role });
      setRole(r);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  return loaded ? role : null;
}
