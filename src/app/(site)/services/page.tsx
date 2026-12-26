import ServicesClient from "./ServicesClient";
import { getPublicServices, type AdminServiceRow } from "@/lib/api/operations";
import { SITE_URL } from "@/lib/site";

export const metadata = {
  title: "Services & Pricing — Massage, Physiotherapy & Training in Rourkela | JK Home Fitcare",
  description:
    "Transparent prices for all JK Home Fitcare services in Rourkela — yoga, massage, physiotherapy, rehab and wellness programmes. Book a verified therapist at home, our JK Centre, or the hospital. No hidden fees.",
  alternates: { canonical: `${SITE_URL}/services` },
};

export const revalidate = 3600; // ISR: rebuild at most once per hour

export default async function ServicesPage() {
  // Fetch on the server so the initial HTML already contains services and prices.
  // No loading spinner, better SEO, and price changes from the admin panel go live
  // on the next ISR rebuild (max 1 hour) or immediately on demand via revalidateTag.
  let services: AdminServiceRow[] = [];
  try {
    services = await getPublicServices();
  } catch {
    services = [];
  }
  return <ServicesClient initialServices={services} />;
}
