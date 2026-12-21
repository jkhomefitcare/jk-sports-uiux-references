import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Toaster } from "@/components/ui";
import { PHProvider } from "./providers";

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  // No title template: pages in this codebase supply full titles already
  // ending in "| JK Home Fitcare" — a template would duplicate the brand.
  title: "Physiotherapy at Home in Rourkela | Massage, Physio, Sports Training",
  description:
    "Verified sports massage, physiotherapy, and personal training at home, hospital, or JK Centre in Rourkela, Odisha. ID-verified professionals, transparent pricing, OTP-secured visits.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "Physiotherapy at Home in Rourkela | Massage, Physio, Sports Training",
    description:
      "Verified sports massage, physiotherapy, and personal training at home, hospital, or JK Centre in Rourkela, Odisha. ID-verified professionals, transparent pricing, OTP-secured visits.",
    url: SITE_URL,
    siteName: "JK Home Fitcare",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/carewell-home-physiotherapy-session.webp`,
        width: 1200,
        height: 630,
        alt: "JK Home Fitcare — verified physiotherapy and sports massage in Rourkela",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Physiotherapy at Home in Rourkela | Massage, Physio, Sports Training",
    description:
      "Verified sports massage, physiotherapy, and personal training at home, hospital, or JK Centre in Rourkela, Odisha.",
    images: [`${SITE_URL}/carewell-home-physiotherapy-session.webp`],
  },
  icons: { icon: "/favicon.svg" },
  alternates: { canonical: `${SITE_URL}/` },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://images.pexels.com" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Material Symbols is a third-party icon font loaded via <link> — not available through next/font/google. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-xl">
          Skip to main content
        </a>
        <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up">
          <PHProvider>
              <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "LocalBusiness",
                    name: "JK Home Fitcare",
                    url: SITE_URL,
                    telephone: "+91 97764 14450",
                    email: "hello@jkhomefitcare.in",
                    image: `${SITE_URL}/carewell-home-physiotherapy-session.webp`,
                    address: {
                      "@type": "PostalAddress",
                      streetAddress: "Gopabandhu Palli, near Electry Office",
                      addressLocality: "Rourkela",
                      addressRegion: "Odisha",
                      postalCode: "769001",
                      addressCountry: "IN",
                    },
                    geo: {
                      "@type": "GeoCoordinates",
                      latitude: 22.2312786,
                      longitude: 84.866736,
                    },
                    openingHours: "Mo-Su 09:00-21:00",
                    priceRange: "₹499-₹4,999",
                  }),
                }}
              />
            {children}
            <Toaster />
            <Analytics />
            <SpeedInsights />
          </PHProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
