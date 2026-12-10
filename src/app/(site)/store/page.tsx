import type { Metadata } from "next";
import StoreClient from "./StoreClient";
import { PRODUCTS } from "@/lib/data";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "Store — Physio-Curated Wellness & Recovery Gear | JK Home Fitcare",
  description:
    "Shop physiotherapist-selected mobility tools, orthopedic supports and home rehab essentials in Rourkela. Same-day delivery before 2 PM, free studio pickup, and clinician-guided sizing.",
  alternates: { canonical: `${SITE_URL}/store` },
};

const itemListSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: PRODUCTS.map((p, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: {
      "@type": "Product",
      name: p.name,
      category: p.category,
      description: p.blurb,
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: p.price,
        availability: "https://schema.org/InStock",
        url: `${SITE_URL}/store`,
      },
    },
  })),
};

export default function StorePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
      <StoreClient />
    </>
  );
}
