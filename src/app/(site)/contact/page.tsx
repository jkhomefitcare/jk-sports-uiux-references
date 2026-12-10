import type { Metadata } from "next";
import ContactClient from "./ContactClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "Contact — JK Home Fitcare, Rourkela",
  description: "Contact JK Home Fitcare: WhatsApp, call +91 98765 43200 or message us. Home physiotherapy, massage and training across Rourkela, Odisha.",
  alternates: { canonical: `${SITE_URL}/contact` },
};

export default function ContactPage() {
  return <ContactClient />;
}
