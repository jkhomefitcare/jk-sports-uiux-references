import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/**
 * Clerk session for the whole app (Next.js 16: proxy.ts, formerly middleware.ts).
 *
 * This is an early redirect for signed-out users only — it is NOT the security
 * boundary. Role enforcement lives where the resource runs:
 * - UI pages: <AuthGate> in the admin/trainer layouts + dashboard server page
 * - API routes: requireApiRole / getCurrentUserRole checks (lib/api-server)
 */
export default clerkMiddleware(async (auth, req) => {
  const { userId } = await auth();
  const path = req.nextUrl.pathname;

  const protectedUi =
    path.startsWith("/admin") || path.startsWith("/trainer") || path.startsWith("/dashboard");
  const protectedApi = path.startsWith("/api/admin") || path.startsWith("/api/trainer");

  if (!userId && protectedApi) {
    return NextResponse.json(
      { error: { code: "unauthorized", message: "Login required" } },
      { status: 401 },
    );
  }
  if (!userId && protectedUi) {
    const url = req.nextUrl.clone();
    url.pathname = "/sign-in";
    return NextResponse.redirect(url);
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals, metadata files (sitemap/robots must stay
    // reachable by crawlers without Clerk), and all static files,
    // unless found in search params
    "/((?!_next|sitemap\\.xml|robots\\.txt|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
    // Always run for Clerk-specific frontend API routes
    "/__clerk/(.*)",
  ],
};
