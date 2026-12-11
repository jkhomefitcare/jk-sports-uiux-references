import type { MetadataRoute } from "next";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in"
).replace(/\/+$/, "");

const SERVICE_SLUGS = [
  "home-massage",
  "sports-massage",
  "physiotherapy",
  "rehab-program",
  "sports-training",
  "strength-conditioning",
  "steam-sauna",
  "hospital-care",
];

const EVENT_IDS = ["e1", "e2", "e3", "e4"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entry = (path: string, priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority,
  });

  return [
    entry("/", 1.0),
    entry("/services", 1.0),
    ...SERVICE_SLUGS.map((slug) => entry(`/services/${slug}`, 0.9)),
    entry("/events", 0.8),
    ...EVENT_IDS.map((id) => entry(`/events/${id}`, 0.9)),
    entry("/store", 0.7),
    entry("/about", 0.7),
    entry("/care-team", 0.6),
    entry("/contact", 0.7),
    entry("/book", 0.8),
    entry("/gallery", 0.6),
    entry("/join", 0.6),
  ];
}
