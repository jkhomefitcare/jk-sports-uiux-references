/**
 * JK Home Fitcare — Next.js Metadata Configuration
 * 
 * Place this at app/layout.metadata.ts (Next.js 15+) or merge into
 * your root layout.tsx generateMetadata export.
 */

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s | JK Home Fitcare',
    default: 'Home Physiotherapy & Sports Massage in Rourkela — JK Home Fitcare',
  },
  description:
    'Verified physiotherapy, sports massage, personal training, and recovery at home, hospital, and JK Centre in Rourkela, Odisha. ID-verified professionals, transparent pricing, OTP-secured visits. Book today.',
  keywords: [
    'physiotherapy Rourkela',
    'home physiotherapy Rourkela',
    'sports massage Rourkela',
    'personal training Rourkela',
    'home visit physiotherapy Odisha',
    'JK Home Fitcare',
    'verified physiotherapist Rourkela',
    'post-op rehab Rourkela',
  ],
  authors: [{ name: 'JK Home Fitcare', url: 'https://www.jkhomefitcare.in' }],
  creator: 'JK Home Fitcare',
  publisher: 'JK Home Fitcare',
  robots: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
  openGraph: {
    title: 'JK Home Fitcare — Verified Home Physiotherapy in Rourkela',
    description:
      'Verified physiotherapy, sports massage, personal training, and recovery at home, hospital, and JK Centre in Rourkela, Odisha. ID-verified professionals, transparent pricing, OTP-secured visits.',
    url: 'https://www.jkhomefitcare.in',
    siteName: 'JK Home Fitcare',
    locale: 'en_IN',
    type: 'website',
    images: [
      {
        url: 'https://www.jkhomefitcare.in/images/og-home.jpg',
        width: 1200,
        height: 630,
        alt: 'JK Home Fitcare — verified physiotherapy and sports massage in Rourkela',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JK Home Fitcare — Verified Home Physiotherapy in Rourkela',
    description:
      'Verified physiotherapy, sports massage, personal training, and recovery at home, hospital, and JK Centre in Rourkela, Odisha.',
    images: ['https://www.jkhomefitcare.in/images/og-home.jpg'],
  },
  alternates: {
    canonical: 'https://www.jkhomefitcare.in',
  },
};

/**
 * Per-page metadata examples — add these to each page's generateMetadata:
 * 
 * Homepage:
 *   title: 'Home Physiotherapy & Sports Massage in Rourkela | JK Home Fitcare'
 *   description: 'Verified physiotherapy, sports massage, and personal training at home in Rourkela, Odisha. ID-verified professionals, transparent pricing.'
 * 
 * Sports Massage:
 *   title: 'Sports Massage in Rourkela — ₹1,200 | JK Home Fitcare'
 *   description: 'Deep tissue sports massage in Rourkela. 60 min, ₹1,200. Home and JK Centre. ID-verified therapist. Book online.'
 * 
 * Physiotherapy:
 *   title: 'Physiotherapy at Home in Rourkela — ₹900 | JK Home Fitcare'
 *   description: 'Home physiotherapy in Rourkela. Evidence-based pain relief, post-op rehab. 45 min, ₹900. ID-verified physiotherapist.'
 * 
 * Book:
 *   title: 'Book a Session — Physiotherapy & Massage in Rourkela | JK Home Fitcare'
 *   description: 'Book physiotherapy, sports massage, or personal training in Rourkela. OTP-secured visits, transparent pricing. No account needed.'
 */
