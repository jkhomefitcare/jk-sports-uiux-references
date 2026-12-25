'use client';

/**
 * JK Home Fitcare — JSON-LD Schema Markup Component
 * 
 * Drop this into your Next.js layout or page to emit LocalBusiness,
 * Organization, Service, FAQPage, Person, and WebSite schema.
 * 
 * Usage in a Next.js page:
 *   import { SchemaMarkup } from '@/components/SEO/SchemaMarkup';
 *   export default function Page() {
 *     return (
 *       <>
 *         <SchemaMarkup type="homepage" />
 *         page content goes here
 *       </>
 *     );
 *   }
 */

import { useEffect } from 'react';

type SchemaType = 'homepage' | 'service' | 'faq' | 'careTeam' | 'about';

interface SchemaMarkupProps {
  type?: SchemaType;
  serviceName?: string;
  serviceDescription?: string;
  price?: number;
  duration?: string;
  serviceArea?: string[];
}

const NAP = {
  name: 'JK Home Fitcare',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Plot 42, Sector 5',
    addressLocality: 'Rourkela',
    addressRegion: 'Odisha',
    postalCode: '769002',
    addressCountry: 'IN',
  },
  phone: '+919876543200',
  email: 'hello@jkhomefitcare.in',
  url: 'https://www.jkhomefitcare.in',
  priceRange: '₹600–₹3,499',
  openingHours: [
    'Mo-Su 07:00-20:00',
  ],
  sameAs: [
    'https://wa.me/919876543200',
  ],
};

export function SchemaMarkup({
  type = 'homepage',
  serviceName,
  serviceDescription,
  price,
  duration,
  serviceArea,
}: SchemaMarkupProps) {
  useEffect(() => {
    // Remove any previously injected script to avoid duplicates on client-side navigation
    const existing = document.getElementById('jk-schema-json-ld');
    if (existing) existing.remove();

    const schemas: Record<string, any> = {};

    // --- Organization (always) ---
    schemas['Organization'] = {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: NAP.name,
      url: NAP.url,
      logo: `${NAP.url}/logo.png`,
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: NAP.phone,
        contactType: 'customer service',
        availableLanguage: ['English', 'Hindi', 'Odia'],
        contactOption: 'tollfree',
      },
      sameAs: NAP.sameAs,
      address: NAP.address,
    };

    // --- WebSite ---
    schemas['WebSite'] = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: NAP.name,
      url: NAP.url,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${NAP.url}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    };

    // --- LocalBusiness (homepage) ---
    if (type === 'homepage') {
      schemas['LocalBusiness'] = {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        '@id': `${NAP.url}#localbusiness`,
        name: NAP.name,
        description:
          'Home physiotherapy, sports massage, personal training, and recovery services at home, hospital, and JK Centre in Rourkela, Odisha. ID-verified professionals, transparent pricing, OTP-secured visits.',
        url: NAP.url,
        telephone: NAP.phone,
        email: NAP.email,
        address: NAP.address,
        priceRange: NAP.priceRange,
        openingHours: NAP.openingHours,
        image: `${NAP.url}/images/hero-physiotherapy.jpg`,
        sameAs: NAP.sameAs,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Services',
          itemListElement: [
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Sports Massage',
                description: 'Deep tissue release for faster muscle recovery and mobility.',
                price: '1200',
                priceCurrency: 'INR',
                duration: 'PT60M',
              },
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Physiotherapy',
                description: 'Evidence-based pain relief, post-op rehab, and joint care.',
                price: '900',
                priceCurrency: 'INR',
                duration: 'PT45M',
              },
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Personal Training',
                description: '1-on-1 sustainable conditioning tailored to your energy and goals.',
                price: '1000',
                priceCurrency: 'INR',
                duration: 'PT60M',
              },
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Strength Coaching',
                description: 'Progressive overload and posture-first strength programming.',
                price: '1100',
                priceCurrency: 'INR',
                duration: 'PT60M',
              },
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Injury-Prevention Workshop',
                description: 'Movement screening and joint resilience for runners & teams.',
                price: '600',
                priceCurrency: 'INR',
                duration: 'PT90M',
              },
            },
            {
              '@type': 'Offer',
              itemOffered: {
                '@type': 'Service',
                name: 'Post-Session Recovery',
                description: 'Assisted stretching, cupping, and guided breathwork at home.',
                price: '850',
                priceCurrency: 'INR',
                duration: 'PT45M',
              },
            },
          ],
        },
        areaServed: {
          '@type': 'City',
          name: 'Rourkela',
          address: NAP.address,
        },
        serviceArea: ['Sector 5', 'Civil Township', 'Chhend', 'Koelnagar', 'Udit Nagar', 'Rourkela'],
      };
    }

    // --- Service (individual service page) ---
    if (type === 'service' && serviceName) {
      schemas['Service'] = {
        '@context': 'https://schema.org',
        '@type': 'Service',
        serviceType: serviceName,
        provider: {
          '@type': 'LocalBusiness',
          '@id': `${NAP.url}#localbusiness`,
        },
        name: serviceName,
        description: serviceDescription || '',
        price: price ? String(price) : undefined,
        priceCurrency: 'INR',
        duration: duration ? `PT${duration}` : undefined,
        areaServed: {
          '@type': 'City',
          name: 'Rourkela',
        },
        serviceArea: serviceArea || ['Rourkela', 'Odisha'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: serviceName,
          itemListElement: [
            {
              '@type': 'Offer',
              price: price ? String(price) : '0',
              priceCurrency: 'INR',
              availability: 'https://schema.org/InStock',
            },
          ],
        },
      };
    }

    // --- FAQPage ---
    if (type === 'faq') {
      schemas['FAQPage'] = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'How does booking work?',
            acceptedAnswer: {
              '@type': 'Answer',
              text:
                'Choose a service, pick a date & time, enter your address. Our team confirms on WhatsApp, assigns a verified trainer, and you get an arrival OTP.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I choose my therapist?',
            acceptedAnswer: {
              '@type': 'Answer',
              text:
                'Yes. You can set a preference (male / female / no preference). The owner confirms and assigns the best-matched trainer for your area and service.',
            },
          },
          {
            '@type': 'Question',
            name: 'How do I pay?',
            acceptedAnswer: {
              '@type': 'Answer',
              text:
                'Pay after the session by cash or UPI, or pay online securely in advance with Razorpay. Prices are fully transparent — no hidden fees.',
            },
          },
          {
            '@type': 'Question',
            name: 'Is the trainer verified?',
            acceptedAnswer: {
              '@type': 'Answer',
              text:
                'Yes. Every trainer is ID-verified and you share a one-time OTP at arrival and completion so the visit is logged accurately.',
            },
          },
        ],
      };
    }

    // --- Person (care team member) ---
    if (type === 'careTeam') {
      schemas['Person'] = [
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Dr. Anirudh Mohanty',
          jobTitle: 'MPT Sports Physiotherapist',
          worksFor: {
            '@type': 'LocalBusiness',
            '@id': `${NAP.url}#localbusiness`,
          },
          knowsAbout: ['Sports Physiotherapy', 'Post-op Rehab', 'Joint Care'],
          experience: '8 years',
          languages: ['Odia', 'Hindi', 'English'],
          image: `${NAP.url}/images/dr-anirudh-mohanty.jpg`,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Priyanka Patra',
          jobTitle: 'Certified Strength & Mobility Coach',
          worksFor: {
            '@type': 'LocalBusiness',
            '@id': `${NAP.url}#localbusiness`,
          },
          knowsAbout: ['Strength Training', 'Mobility Coaching'],
          experience: '6 years',
          languages: ['Odia', 'Hindi', 'English'],
          image: `${NAP.url}/images/priyanka-patra.jpg`,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: 'Subham Nayak',
          jobTitle: 'Sports Massage & Recovery Specialist',
          worksFor: {
            '@type': 'LocalBusiness',
            '@id': `${NAP.url}#localbusiness`,
          },
          knowsAbout: ['Sports Massage', 'Recovery'],
          experience: '5 years',
          languages: ['Odia', 'Hindi'],
          image: `${NAP.url}/images/subham-nayak.jpg`,
        },
      ];
    }

    // --- About page ---
    if (type === 'about') {
      schemas['AboutPage'] = {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'About JK Home Fitcare',
        url: `${NAP.url}/about`,
        description:
          'JK Home Fitcare brings verified physiotherapy, sports massage, and personal training to your doorstep in Rourkela, Odisha.',
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${NAP.url}#website`,
        },
        about: {
          '@type': 'LocalBusiness',
          '@id': `${NAP.url}#localbusiness`,
        },
      };
    }

    const script = document.createElement('script');
    script.id = 'jk-schema-json-ld';
    script.type = 'application/ld+json';
    script.text = JSON.stringify(Object.values(schemas), null, 2);
    document.head.appendChild(script);
  }, [type, serviceName, serviceDescription, price, duration, serviceArea]);

  return null;
}
