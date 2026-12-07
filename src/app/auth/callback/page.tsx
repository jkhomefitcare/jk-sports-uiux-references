"use client";

import { useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/**
 * Auth callback page — handles Supabase redirects after:
 *   - Email confirmation (signup confirmation link clicked)
 *   - OAuth sign-in (Google)
 *   - Password reset
 *
 * Supabase appends the session tokens to the URL hash fragment.
 * We exchange them for a session, then redirect home.
 */
export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuthCallback = async () => {
      const hash = window.location.hash;
      if (!hash) {
        router.push("/");
        return;
      }

      const params = new URLSearchParams(hash.replace("#", ""));
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      const expiresIn = params.get("expires_in");
      const type = params.get("type"); // "signup" for email confirmation

      if (accessToken && refreshToken) {
        try {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (error) {
            toast("Auth failed: " + error.message);
            router.push("/sign-in");
            return;
          }

          // Clear the hash from the URL so it doesn't linger
          window.history.replaceState({}, document.title, window.location.pathname);

          if (type === "signup") {
            toast("Email confirmed! Welcome to JK Sports & Wellness.");
          }

          const role = (await supabase.auth.getSession()).data.session?.user?.user_metadata?.role;
          const dest = role === "owner" ? "/admin" : role === "trainer" ? "/trainer" : "/dashboard";
          router.push(dest);
        } catch (err: any) {
          toast("Auth error: " + err.message);
          router.push("/sign-in");
        }
      } else {
        router.push("/");
      }
    };

    void handleAuthCallback();
  }, [router]);

  return null;
}
