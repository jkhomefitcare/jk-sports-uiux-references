import ServicesClient from "./ServicesClient";

import { SITE_URL } from "@/lib/site";

export const metadata = {
  title: "Services — Massage, Physiotherapy & Training in Rourkela | JK Home Fitcare",
  description: "Book verified sports massage, physiotherapy, personal training, rehab programmes, steam & sauna at home, hospital or JK Centre in Rourkela. Transparent prices, no hidden fees.",
  alternates: { canonical: `${SITE_URL}/services` },
};

export const revalidate = 3600; // ISR: rebuild at most once per hour

export default function ServicesPage() {
  return <ServicesClient />;
}
