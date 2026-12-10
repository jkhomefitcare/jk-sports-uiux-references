import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Toaster } from "@/components/ui";
import { PHProvider } from "./providers";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.jkhomefitcare.in";

export const metadata: Metadata = {
  title: "JK Home Fitcare — Rourkela | Massage, Physio, Sports Training",
  description: "Verified sports massage, physiotherapy and personal training at home, hospital or JK Centre in Rourkela.",
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "JK Home Fitcare — Rourkela | Massage, Physio, Sports Training",
    description: "Verified sports massage, physiotherapy and personal training at home, hospital or JK Centre in Rourkela.",
    url: SITE_URL,
    siteName: "JK Home Fitcare",
    type: "website",
    images: [{ url: "/carewell-home-physiotherapy-session.webp" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "JK Home Fitcare — Rourkela | Massage, Physio, Sports Training",
    description: "Verified sports massage, physiotherapy and personal training at home, hospital or JK Centre in Rourkela.",
    images: ["/carewell-home-physiotherapy-session.webp"],
  },
  icons: { icon: "/favicon.svg" },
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
                  telephone: "+919876543200",
                  email: "hello@jksportswellness.in",
                  image: `${SITE_URL}/carewell-home-physiotherapy-session.webp`,
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: "Plot 42, Sector 5",
                    addressLocality: "Rourkela",
                    addressRegion: "Odisha",
                    postalCode: "769002",
                    addressCountry: "IN",
                  },
                  openingHours: "Mo-Su 07:00-20:00",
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
