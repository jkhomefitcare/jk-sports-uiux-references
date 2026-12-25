import ServicesClient from "./ServicesClient";

import { SITE_URL } from "@/lib/site";

export const metadata = {
  title: "Services & Pricing — Massage, Physiotherapy & Training in Rourkela | JK Home Fitcare",
  description:
    "Transparent prices for all JK Home Fitcare services in Rourkela — yoga, massage, physiotherapy, rehab and wellness programmes. Book a verified therapist at home, JK Centre or hospital. No hidden fees.",
  alternates: { canonical: `${SITE_URL}/services` },
};

export const revalidate = 3600; // ISR: rebuild at most once per hour

export default function ServicesPage() {
  return <ServicesClient />;
}
