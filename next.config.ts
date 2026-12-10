import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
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
  },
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
