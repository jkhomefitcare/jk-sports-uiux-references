"use client";

import { useEffect } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { resolveRole } from "@/lib/roles";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * Auth callback page — handles Supabase OAuth redirects (Google) and email
 * confirmation links. The browser client uses the PKCE flow: it detects the
 * `code` in the URL, exchanges it for a session and fires `SIGNED_IN`, so we
 * just wait for that (or an existing session) and redirect by role.
 */
export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    let done = false;
    const go = (role?: string) => {
      if (done) return;
      done = true;
      const dest = role === "owner" ? "/admin" : role === "trainer" ? "/trainer" : "/dashboard";
      router.replace(dest);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        go(resolveRole({ email: session.user.email, role: session.user.user_metadata?.role }));
      }
    });

    // Session may already exist (or be set right after code exchange).
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        go(resolveRole({ email: data.session.user.email, role: data.session.user.user_metadata?.role }));
      }
    });

    // Welcome toast for email-confirmation signups.
    try {
      if (new URLSearchParams(window.location.search).get("type") === "signup") {
        toast("Email confirmed! Welcome to JK Sports & Wellness.");
      }
    } catch {
      /* ignore */
    }

    // Fallback: if nothing happened (e.g. direct visit to this page), go home.
    const t = setTimeout(() => go(), 8000);
    return () => {
      subscription.unsubscribe();
      clearTimeout(t);
    };
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center font-body-md text-body-md text-on-surface-variant">
      <span className="material-symbols-outlined mr-2 animate-pulse">hourglass_empty</span> Finishing sign-in…
    </div>
  );
}
