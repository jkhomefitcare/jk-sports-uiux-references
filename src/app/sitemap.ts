import type { MetadataRoute } from "next";
import { EVENTS, SERVICES, SERVICE_AREAS } from "@/lib/data";
import { BLOG_POSTS, BLOG_CATEGORIES } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let serviceIds = SERVICES.map((s) => s.id);
  try {
    const { listCatalogServices } = await import("@/db/repo");
    const dbCatalog = await listCatalogServices();
    if (dbCatalog.length) serviceIds = dbCatalog.map((s) => s.id);
  } catch {
    /* static fallback */
  }
  const entry = (path: string, priority: number, lastModified?: string) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly" as const,
    priority,
    ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
  });

  return [
    entry("/", 1.0),
    entry("/services", 1.0),
    ...serviceIds.map((id) => entry(`/services/${id}`, 0.9)),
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
    entry("/blog", 0.8),
    entry("/faq", 0.8),
    ...BLOG_POSTS.filter((p) => !p.noindex).map((p) =>
      entry(`/blog/post/${p.slug}`, 0.7, p.updatedDate ?? p.publishedDate)
    ),
    ...Object.keys(BLOG_CATEGORIES).map((cat) => entry(`/blog/category/${cat}`, 0.6)),
    ...SERVICE_AREAS.map((a) => entry(`/areas/${a.slug}`, 0.6)),
  ];
}
