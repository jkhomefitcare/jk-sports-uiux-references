"use client";

import { usePathname } from "next/navigation";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import { useEffect } from "react";
import type { ReactNode } from "react";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

export function PHProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!POSTHOG_KEY) return;
    if (posthog.__loaded) return;

    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => initPostHog(), { timeout: 3000 })
      : setTimeout(() => initPostHog(), 100);

    return () => {
      if (isIdleSupported && typeof handle === "number") {
        cancelIdleCallback(handle);
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      }
    };
  }, []);

  const initPostHog = () => {
    if (!POSTHOG_KEY) return;
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      // Only create person profiles for users we explicitly identify (e.g. after auth).
      person_profiles: "identified_only",
      // We capture pageviews manually below (the App Router doesn't reload the page
      // on navigation), so disable the SDK's one-time automatic pageview.
      capture_pageview: false,
    });
  };

  // Autocapture covers clicks, but route changes in the App Router are not
  // reflected automatically — send a pageview manually on navigation.
  useEffect(() => {
    if (!POSTHOG_KEY || !posthog.__loaded) return;
    posthog.capture("$pageview", { path: pathname });
  }, [pathname]);

  return <PostHogProvider client={posthog}>{children}</PostHogProvider>;
}
