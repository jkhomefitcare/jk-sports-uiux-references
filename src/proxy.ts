import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import type { NextFetchEvent, NextRequest } from "next/server";

/**
 * Clerk session for the whole app (Next.js 16: proxy.ts, formerly middleware.ts).
 *
 * This is an early redirect for signed-out users only — it is NOT the security
 * boundary. Role enforcement lives where the resource runs:
 * - UI pages: <AuthGate> in the admin/trainer layouts + dashboard server page
 * - API routes: requireApiRole / getCurrentUserRole checks (lib/api-server)
 *
 * Resilience: when Clerk keys are missing or invalid (e.g. this repo deployed
 * without CLERK_SECRET_KEY), clerkMiddleware can throw and 500 every matched
 * request — the "content is not loading" report. The handlers below degrade
 * to pass-through instead, so the public site keeps rendering; protected
 * areas then simply treat the visitor as signed out.
 */
const clerkHandler = (() => {
  try {
    return clerkMiddleware(async (auth, req) => {
      const { userId } = await auth();
      const path = req.nextUrl.pathname;

      // Segment-aware prefix checks: "/api/trainers/apply" is PUBLIC (guest
      // trainer applications) and must not be caught by the "/api/trainer"
      // staff prefix — a plain startsWith("/api/trainer") matches "trainers".
      const inSegment = (seg: string) => path === seg || path.startsWith(`${seg}/`);
      const protectedUi = inSegment("/admin") || inSegment("/trainer") || inSegment("/dashboard");
      const protectedApi =
        inSegment("/api/admin") || inSegment("/api/trainer") || inSegment("/api/customer");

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
    }, (req) => {
      // Pin session-token origins (Clerk production hardening): only the
      // production domain, local dev, and this deployment's own Vercel
      // preview host may present tokens — prevents subdomain cookie leaking.
      const host = req.headers.get("host") ?? "";
      const authorizedParties = [
        "https://www.jkhomefitcare.in",
        "www.jkhomefitcare.in",
        "http://localhost:3000",
        "localhost:3000",
      ];
      if (host.endsWith(".vercel.app")) authorizedParties.push(`https://${host}`, host);
      return { authorizedParties };
    });
  } catch (err) {
    console.error("[proxy] clerkMiddleware failed to initialize", err);
    return null;
  }
})();

export default async function proxy(req: NextRequest, event: NextFetchEvent) {
  if (!clerkHandler) return NextResponse.next();
  try {
    return await clerkHandler(req, event);
  } catch (err) {
    console.error("[proxy] Clerk auth failed; continuing as signed out", err);
    return NextResponse.next();
  }
}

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
