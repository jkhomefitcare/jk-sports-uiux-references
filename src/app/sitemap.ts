import type { MetadataRoute } from "next";
import { EVENTS, SERVICES } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // No lastModified: we don't track real per-page update dates, and an
  // inaccurate date (e.g. the build date for every URL) is ignored by
  // crawlers anyway. Omit rather than mislead.
  const entry = (path: string, priority: number) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly" as const,
    priority,
  });

  return [
    entry("/", 1.0),
    entry("/services", 1.0),
    ...SERVICES.map((s) => entry(`/services/${s.id}`, 0.9)),
    entry("/events", 0.8),
    ...EVENTS.map((e) => entry(`/events/${e.id}`, 0.9)),
    entry("/store", 0.7),
    entry("/about", 0.7),
    entry("/care-team", 0.6),
    entry("/contact", 0.7),
    entry("/book", 0.8),
    entry("/gallery", 0.6),
    entry("/join", 0.6),
    entry("/terms", 0.5),
    entry("/privacy", 0.5),
  ];
}
