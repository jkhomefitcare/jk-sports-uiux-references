import type { Metadata } from "next";
import ContactClient from "./ContactClient";

import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Contact — JK Home Fitcare, Rourkela",
  description: "Contact JK Home Fitcare: WhatsApp, call +91 97764 14450 or message us. Home physiotherapy, massage and training across Rourkela, Odisha.",
  alternates: { canonical: `${SITE_URL}/contact` },
};

export default function ContactPage() {
  return <ContactClient />;
}
