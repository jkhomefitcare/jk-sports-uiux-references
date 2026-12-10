import ServicesClient from "./ServicesClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata = {
  title: "Services — Massage, Physiotherapy & Training in Rourkela | JK Home Fitcare",
  description: "Book verified sports massage, physiotherapy, personal training, rehab programmes, steam & sauna at home, hospital or JK Centre in Rourkela. Transparent prices, no hidden fees.",
  alternates: { canonical: `${SITE_URL}/services` },
};

export default function ServicesPage() {
  return <ServicesClient />;
}
