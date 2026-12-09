import { PostHog } from "posthog-node";

const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.POSTHOG_PROJECT_API_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

export const posthog = apiKey ? new PostHog(apiKey, { host }) : null;

/** Fire a server-side event. No-op when PostHog isn't configured. */
export function track(event: string, distinctId: string, properties: Record<string, unknown> = {}) {
  if (!posthog) return;
  try {
    posthog.capture({ distinctId, event, properties });
  } catch {
    // Analytics must never break business logic.
  }
}

/** Identify a known user (e.g. after login) on the server side. */
export function identifyUser(distinctId: string, properties: Record<string, unknown> = {}) {
  if (!posthog) return;
  try {
    posthog.identify({ distinctId, properties });
  } catch {
    // no-op
  }
}
