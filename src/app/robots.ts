import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in"
).replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/trainer",
        "/sign-in",
        "/sign-up",
        "/auth",
        "/review",
        "/dashboard",
        "/my-bookings",
        "/ui-demo",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
