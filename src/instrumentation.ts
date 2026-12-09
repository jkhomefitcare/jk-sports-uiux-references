import type { Instrumentation } from "next";

export function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    void import("./lib/posthog-server").then((m) => m.getPostHogServer());
    // Fire-and-forget: never hold up boot on log delivery
    void import("./lib/posthog-logger")
      .then((m) =>
        m.logToPostHog("info", "server_started", {
          node_env: process.env.NODE_ENV ?? "unknown",
        })
      )
      .catch(() => {});
  }
}

// Next.js calls this when a Server Component, Route Handler, or Server Action throws.
export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  try {
    const { getPostHogServer } = await import("./lib/posthog-server");
    const posthog = getPostHogServer();
    if (!posthog) return;

    // Link the error to the browser's PostHog user when the cookie is available
    let distinctId: string | undefined;
    const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
    const cookieHeader = request.headers["cookie"];
    const cookie = Array.isArray(cookieHeader)
      ? cookieHeader.join(";")
      : cookieHeader;
    if (token && cookie) {
      const match = cookie.match(
        new RegExp(`ph_${token}_posthog=([^;]+)`)
      );
      if (match) {
        try {
          distinctId = JSON.parse(decodeURIComponent(match[1])).distinct_id;
        } catch {
          // ignore malformed cookie
        }
      }
    }

    await posthog.captureExceptionImmediate(err, {
      distinctId,
      properties: {
        request_path: request.path,
        request_method: request.method,
        route_path: context.routePath,
        route_type: context.routeType,
        router_kind: context.routerKind,
      },
    });
  } catch {
    // Error reporting must never break the app
  }
};
