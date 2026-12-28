import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Proxy to the region in NEXT_PUBLIC_POSTHOG_HOST: us.i.posthog.com or eu.i.posthog.com
const apiHost = new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").hostname;
const assetHost = apiHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384, 512],
    remotePatterns: [
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  experimental: {
    // Security agent upgrade: 16.4.2 → 16.4.6
    agentUpgrade: "security",
    optimizePackageImports: ["framer-motion", "lucide-react", "@tabler/icons-react", "date-fns"],
  },
  async headers() {
    return [
      {
        source: "/:path*.(js|css|png|jpg|jpeg|webp|avif|svg|woff|woff2|ttf|eot|ico)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/exercises/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/carewell-home-physiotherapy-session.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      // Sensitive API surfaces must never be stored (owner/trainer bundles,
      // booking lookups). lib/api-server ok()/err() also set no-store; these
      // rules cover responses produced outside those helpers.
      {
        source: "/api/admin/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/trainer/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/bookings/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/customer/:path*",
        headers: [
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // CSP — Lighthouse audit fix:
          // • Added https://*.clerk.accounts.dev to script-src/connect-src/frame-src:
          //   Clerk serves its browser JS (clerk.browser.js / ui.browser.js) from
          //   *.clerk.accounts.dev for dev/test publishable keys — the old policy only
          //   allowed *.clerk.com, so sign-in JS was blocked and auth-gated content
          //   never loaded.
          // • Added 'unsafe-inline' to script-src: GTM fires inline tag scripts and
          //   the Clerk bootstrap needs an inline escape hatch. (Per-request nonces
          //   require middleware plumbing — a future hardening step.)
          // • Added Sentry ingest + GA endpoints to connect-src (client error
          //   reporting was silently failing).
          // • Added https://clerk-telemetry.com (documented Clerk requirement).
          // • Added https://checkout.razorpay.com to script-src: Razorpay
          //   checkout.js is loaded from that origin (it was only present in
          //   frame-src, so the inline checkout was blocked by CSP).
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.vercel.app https://*.posthog.com https://*.clerk.com https://*.clerk.accounts.dev https://checkout.razorpay.com https://www.google.com https://www.gstatic.com https://www.googletagmanager.com https://challenges.cloudflare.com https://static.cloudflareinsights.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "img-src 'self' data: https:",
              "font-src 'self' https://fonts.gstatic.com https://fonts.googleapis.com",
              "connect-src 'self' https://api.razorpay.com https://*.posthog.com https://api.clerk.com https://*.clerk.com https://*.clerk.accounts.dev https://clerk-telemetry.com https://*.supabase.co https://us.i.posthog.com https://eu.i.posthog.com https://*.ingest.sentry.io https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://challenges.cloudflare.com https://static.cloudflareinsights.com",
              "frame-src 'self' https://*.clerk.com https://*.clerk.accounts.dev https://*.razorpay.com https://www.googletagmanager.com",
              "base-uri 'self'",
              "form-action 'self'",
            ].join("; ") + ";",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `https://${assetHost}/static/:path*`,
      },
      {
        source: "/ingest/array/:path*",
        destination: `https://${assetHost}/array/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `https://${apiHost}/:path*`,
      },
    ];
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
};

export default withSentryConfig(nextConfig, {
  org: "jkhomefitcare",
  project: "jk-sports-wellness",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // Auth token for source map upload (never commit; set in CI/Vercel)
  authToken: process.env.SENTRY_AUTH_TOKEN,

  // Upload a larger set of source maps for prettier stack traces
  widenClientFileUpload: true,
});
