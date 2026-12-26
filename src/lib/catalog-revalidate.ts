import { revalidatePath } from "next/cache";

/**
 * Refresh every public surface that renders the service catalogue after an
 * admin edit. Pages keep their hourly ISR as a safety net, but edits should
 * be visible immediately — including service detail pages, pricing.md and
 * the sitemap, which the old per-route helper missed.
 */
export function revalidateCatalog() {
  try {
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/services/[slug]", "page");
    revalidatePath("/book");
    revalidatePath("/pricing.md");
    revalidatePath("/sitemap.xml");
  } catch {
    /* ISR hourly fallback still applies */
  }
}
