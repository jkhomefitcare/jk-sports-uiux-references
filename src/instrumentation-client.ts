import posthog from "posthog-js";
import { createBrowserClient } from "@supabase/ssr";
import { resolveRole } from "@/lib/roles";

// Leave missing tokens unset and leave the client uninitialized rather than passing an empty or placeholder key.
const rawToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const token = rawToken?.trim();

if (token) {
  posthog.init(token, {
    api_host: "/ingest",
    ui_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.includes("eu.")
      ? "https://eu.posthog.com"
      : "https://us.posthog.com", // The PostHog app for your region
    // Include the defaults option as required by PostHog
    defaults: "2026-08-30",
    // Enables capturing unhandled exceptions via Error Tracking
    capture_exceptions: true,
    // Turn on debug in development mode
    debug: process.env.NODE_ENV === "development",
  });

  // Tie the signed-in Supabase user to PostHog once, app-wide. The Supabase user id
  // (a stable uuid) is the distinct id; email, name and role are person properties.
  // INITIAL_SESSION covers page loads for an already signed-in user, SIGNED_IN covers
  // a fresh login, SIGNED_OUT resets so the next visitor starts anonymous.
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseAnonKey) {
    createBrowserClient(supabaseUrl, supabaseAnonKey).auth.onAuthStateChange((event, session) => {
      const user = session?.user;
      if (user?.id && (event === "INITIAL_SESSION" || event === "SIGNED_IN")) {
        // Skip when already identified as this user (token refresh, tab re-focus).
        if (posthog.get_distinct_id() === user.id) return;
        posthog.identify(user.id, {
          email: user.email,
          name: user.user_metadata?.full_name,
          role: resolveRole({ email: user.email, role: user.user_metadata?.role }),
        });
      } else if (event === "SIGNED_OUT") {
        posthog.reset();
      }
    });
  }
} else if (process.env.NODE_ENV === "development") {
  console.error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured"
  );
}
