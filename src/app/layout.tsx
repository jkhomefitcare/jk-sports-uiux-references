import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Bricolage_Grotesque, Inter, Poppins } from "next/font/google";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Defer } from "@/components/Defer";
import { Toaster } from "@/components/ui";
import { PHProvider } from "./providers";
import { MaterialSymbolsLink } from "@/components/MaterialSymbolsLink";

import { SITE_URL } from "@/lib/site";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
  variable: "--font-inter",
});

const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
  variable: "--font-bricolage",
  weight: ["400", "500", "600", "700", "800"],
});

// Self-hosted Google Fonts (Inter, Poppins, Bricolage Grotesque) via
// next/font/google — fonts are downloaded at build time and served with
// the app, removing the render-blocking Google CSS fetch. Material Symbols
// below loads non-blocking so it never delays first paint.

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0d5c4b",
};

export const metadata: Metadata = {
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
        // Real LCP asset (preloaded by <Image priority> on the landing page).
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
  other: {
    "font-family": `var(--font-inter), var(--font-poppins), system-ui, sans-serif`,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${poppins.variable} ${bricolage.variable}`}>
      <head>
        {/* Self-hosted fonts via next/font/google (Inter, Poppins, Bricolage Grotesque).
            Material Symbols below loads non-blocking so it never blocks first paint. */}
        <MaterialSymbolsLink />
        <script
          // Defer Google Tag Manager until after the critical render — it is
          // not needed for first paint or interactivity of the public site.
          defer
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-TRT9F2DX"
        />
      </head>
      <body className="antialiased font-[var(--font-inter)] font-[var(--font-bricolage)]">
        {/* Google Tag Manager (noscript fallback) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-TRT9F2DX"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
            title="googletagmanager"
          />
        </noscript>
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
            <Defer>
              <Analytics />
              <SpeedInsights />
            </Defer>
          </PHProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
