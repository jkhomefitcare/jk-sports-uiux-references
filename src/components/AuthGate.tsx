"use client";

import Link from "next/link";
import { clearSession, getSession, SessionUser } from "@/lib/auth";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "./ui";

export function useSession(): SessionUser | null {
  const [s] = useState(() => getSession());
  return s;
}export function AuthGate({ requiredRole, children }: { requiredRole: "owner" | "trainer"; children: React.ReactNode }) {
  // session === undefined → still checking (server + first client render match)
  const [session, setSession] = useState<SessionUser | null | undefined>(undefined);
  const router = useRouter();

  useEffect(() => {
    setSession(getSession());
  }, []);

  if (session === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="flex items-center gap-2 font-body-md text-body-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px] animate-pulse">hourglass_empty</span>
          Checking…
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="card w-full max-w-sm p-8 text-center">
          <p className="text-4xl">🔒</p>
          <h1 className="font-display mt-3 text-2xl font-semibold text-ink">Sign in required</h1>
          <p className="mt-2 text-sm text-ink-secondary/80">
            {requiredRole === "owner" ? "The Owner CRM" : "The Trainer App"} is protected.
          </p>
          <Link href={`/login?next=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname : "/")}`} className="btn btn-primary mt-6 w-full">
            Go to sign in
          </Link>
        </div>
      </div>
    );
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
            onClick={() => {
              clearSession();
              toast("Signed out");
              router.push("/login");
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
  const router = useRouter();
  return (
    <button
      className={className}
      onClick={() => {
        clearSession();
        toast("Signed out");
        router.push("/login");
      }}
    >
      {children ?? "Sign out"}
    </button>
  );
}
