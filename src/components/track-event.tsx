"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

/** Fire-and-forget PostHog event on mount (no-ops without a key). */
export function TrackEvent({ event, properties }: { event: string; properties?: Record<string, unknown> }) {
  useEffect(() => {
    try {
      if (process.env.NEXT_PUBLIC_POSTHOG_KEY) posthog.capture(event, properties);
    } catch {
      // analytics must never break the page
    }
    // mount-only by design
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
