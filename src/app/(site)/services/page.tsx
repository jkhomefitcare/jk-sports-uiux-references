import ServicesClient from "./ServicesClient";
import { listServices } from "@/db/repo";
import { type AdminServiceRow } from "@/lib/api/operations";
import { SITE_URL } from "@/lib/site";

export const metadata = {
  title: "Services & Pricing — Massage, Physiotherapy & Training in Rourkela | JK Home Fitcare",
  description:
    "Transparent prices for all JK Home Fitcare services in Rourkela — yoga, massage, physiotherapy, rehab and wellness programmes. Book a verified therapist at home, our JK Centre, or the hospital. No hidden fees.",
  alternates: { canonical: `${SITE_URL}/services` },
};

export const revalidate = 3600; // ISR: rebuild at most once per hour

export default async function ServicesPage() {
  // Query the database directly on the server so the initial HTML already
  // contains services and prices. No loading spinner, better SEO, and price
  // changes from the admin panel go live on the next ISR rebuild (max 1 hour)
  // or immediately on demand via revalidateTag.
  let services: AdminServiceRow[] = [];
  try {
    const rows = await listServices();
    services = rows.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      tagline: s.tagline,
      emoji: s.emoji,
      pricePaise: s.pricePaise,
      durationMin: s.durationMin,
      modes: s.modes as string[],
      imageUrl: s.imageUrl,
      description: s.description,
      includes: s.includes,
      benefits: s.benefits,
      checklist: s.checklist,
      badge: s.badge ?? null,
      category: s.category,
      isOffer: s.isOffer ?? false,
      active: s.active,
    }));
  } catch {
    services = [];
  }
  return <ServicesClient initialServices={services} />;
}
