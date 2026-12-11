import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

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
