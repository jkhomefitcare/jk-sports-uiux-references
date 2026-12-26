import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import { SITE_URL } from "@/lib/site";
import { SERVICES } from "@/lib/data";
import { BLOG_POSTS, getBlogPosts } from "@/lib/blog";

interface AreaInfo {
  name: string;
  slug: string;
  description: string;
  services: string[]; // service IDs available in this area
  trainerNote: string;
  priceNote: string;
}

const AREA_DATA: Record<string, AreaInfo> = {
  "sector-5": {
    name: "Sector 5",
    slug: "sector-5",
    description: "Sector 5 is the heart of Rourkela and home to the JK Home Fitcare centre. We provide the widest range of services here, including home visits, hospital care, and in-centre sessions.",
    services: ["home-massage", "sports-massage", "physiotherapy", "rehab-program", "sports-training", "strength-conditioning", "steam-sauna", "hospital-care"],
    trainerNote: "Most of our care team operates from or near Sector 5, making same-day booking often possible.",
    priceNote: "Standard pricing applies. No additional travel charge within Sector 5.",
  },
  "chhend-colony": {
    name: "Chhend Colony",
    slug: "chhend-colony",
    description: "Chhend Colony is a well-established residential area in Rourkela. We provide home physiotherapy, home massage, and personal training services across Chhend Colony.",
    services: ["home-massage", "physiotherapy", "sports-training", "strength-conditioning", "hospital-care"],
    trainerNote: "Verified therapists regularly serve Chhend Colony. Morning and evening slots are usually available.",
    priceNote: "Standard pricing applies. No additional travel charge within Chhend Colony.",
  },
  "bondamunda": {
    name: "Bondamunda",
    slug: "bondamunda",
    description: "Bondamunda is an industrial and residential area in Rourkela. We extend home physiotherapy and home massage services to Bondamunda residents.",
    services: ["physiotherapy", "home-massage", "sports-massage", "hospital-care"],
    trainerNote: "Physiotherapists and massage therapists cover Bondamunda on scheduled visit days.",
    priceNote: "Standard pricing applies. No additional travel charge within Bondamunda.",
  },
  "panposh": {
    name: "Panposh",
    slug: "panposh",
    description: "Panposh is a key locality in Rourkela. We provide home wellness services including massage, physiotherapy, and personal training across Panposh.",
    services: ["home-massage", "physiotherapy", "sports-training"],
    trainerNote: "Therapist Anita Kerketta serves Panposh for massage and elder-care visits.",
    priceNote: "Standard pricing applies. No additional travel charge within Panposh.",
  },
  "koel-nagar": {
    name: "Koel Nagar",
    slug: "koel-nagar",
    description: "Koel Nagar is a residential area in Rourkela. We offer home physiotherapy, massage, and fitness services to Koel Nagar residents.",
    services: ["home-massage", "physiotherapy", "hospital-care"],
    trainerNote: "Therapist Ritu Behera provides elder-care and physiotherapy services in Koel Nagar.",
    priceNote: "Standard pricing applies. No additional travel charge within Koel Nagar.",
  },
  "civil-township": {
    name: "Civil Township",
    slug: "civil-township",
    description: "Civil Township is a central area in Rourkela. We provide the full range of home wellness services including physiotherapy, massage, and personal training.",
    services: ["home-massage", "sports-massage", "physiotherapy", "rehab-program", "sports-training", "strength-conditioning"],
    trainerNote: "Physiotherapist Priya Das serves Civil Township for post-surgery and orthopedic rehab.",
    priceNote: "Standard pricing applies. No additional travel charge within Civil Township.",
  },
  "basanti-colony": {
    name: "Basanti Colony",
    slug: "basanti-colony",
    description: "Basanti Colony is a residential area in Rourkela. We provide home physiotherapy and massage services to Basanti Colony residents.",
    services: ["physiotherapy", "home-massage", "sports-massage"],
    trainerNote: "Physiotherapist Manoj Panda serves Basanti Colony for sports injuries and joint pain.",
    priceNote: "Standard pricing applies. No additional travel charge within Basanti Colony.",
  },
  "vedvyas": {
    name: "Vedvyas",
    slug: "vedvyas",
    description: "Vedvyas is a locality in Rourkela known for the Vedvyas temple area. We provide home physiotherapy and wellness services here.",
    services: ["physiotherapy", "home-massage", "hospital-care"],
    trainerNote: "Weekly visit schedule for Vedvyas - book in advance for preferred time slots.",
    priceNote: "Standard pricing applies. No additional travel charge within Vedvyas.",
  },
  "uditnagar": {
    name: "Udit Nagar",
    slug: "uditnagar",
    description: "Udit Nagar is a residential locality in Rourkela. We offer home physiotherapy, massage, and personal training services across Udit Nagar.",
    services: ["sports-training", "strength-conditioning", "home-massage", "physiotherapy"],
    trainerNote: "Sports trainer Rakesh Nayak serves Udit Nagar for cricket and athletics coaching.",
    priceNote: "Standard pricing applies. No additional travel charge within Udit Nagar.",
  },
  "kalunga": {
    name: "Kalunga",
    slug: "kalunga",
    description: "Kalunga is an industrial township near Rourkela. We provide home physiotherapy and massage services to Kalunga residents.",
    services: ["physiotherapy", "home-massage", "hospital-care"],
    trainerNote: "Scheduled visits for Kalunga - contact us for same-week availability.",
    priceNote: "Standard pricing applies. No additional travel charge within Kalunga.",
  },
  "raghunathpali": {
    name: "Raghunathpali",
    slug: "raghunathpali",
    description: "Raghunathpali is a locality in Rourkela. We provide home physiotherapy and massage services here.",
    services: ["physiotherapy", "home-massage"],
    trainerNote: "Limited slots available - book in advance.",
    priceNote: "Standard pricing applies. No additional travel charge within Raghunathpali.",
  },
};

const ALL_SLUGS = Object.keys(AREA_DATA);

function postsForArea(name: string) {
  return getBlogPosts().filter((p) =>
    (p.locality ?? "").split(",").map((s) => s.trim()).includes(name)
  );
}

export function generateStaticParams() {
  return ALL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const area = AREA_DATA[slug];
  if (!area) return {};

  const areaBlogPosts = postsForArea(area.name);

  return {
    title: `Home Wellness Services in ${area.name}, Rourkela | JK Home Fitcare`,
    description: `Verified physiotherapy, massage, and personal training at home in ${area.name}, Rourkela. ID-verified professionals, transparent pricing, OTP-secured visits.`,
    alternates: { canonical: `${SITE_URL}/areas/${slug}` },
    openGraph: {
      title: `Home Wellness in ${area.name}, Rourkela | JK Home Fitcare`,
      description: area.description,
      url: `${SITE_URL}/areas/${slug}`,
      type: "website",
    },
  };
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = AREA_DATA[slug];

  if (!area) notFound();

  const areaBlogPosts = postsForArea(area.name);

  return (
    <>
      {/* LocalBusiness JSON-LD schema for this service area */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "LocalBusiness",
            name: "JK Home Fitcare",
            url: `${SITE_URL}/areas/${slug}`,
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
            openingHours: "Mo-Su 09:00-21:00",
            priceRange: "₹499-₹4,999",
            areaServed: {
              "@type": "City",
              name: "Rourkela",
            },
            additionalProperty: [
              {
                "@type": "PropertyValue",
                name: "Service Area",
                value: area.name,
              },
              {
                "@type": "PropertyValue",
                name: "Available Services",
                value: area.services.join(", "),
              },
            ],
            sameAs: [
              `${SITE_URL}/areas/${slug}`,
            ],
          }),
        }}
      />
      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-6 lg:py-20 lg:px-8">
      <Reveal enter>
        <header className="mb-12">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">Local Service Area</span>
            <Link href="/services" className="font-label-xs text-label-xs text-primary hover:underline">→ All services</Link>
          </div>
          <h1 className="font-display-xl-mobile text-display-xl-mobile md:font-display-xl md:text-display-xl text-on-surface mb-4">
            Home Wellness Services in {area.name}, Rourkela
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">{area.description}</p>
        </header>
      </Reveal>

      {/* Service availability */}
      <section className="mb-14">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
              Services available in {area.name}
            </h2>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {area.services.map((serviceId) => {
            const svc = SERVICES.find((s) => s.id === serviceId);
            if (!svc) return null;
            const info = {
              name: svc.name,
              price: svc.price,
              duration: serviceId === "rehab-program" ? "4 weeks / 12 sessions" : `${svc.duration} min`,
              desc: svc.tagline,
            };
            return (
              <article key={serviceId} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-sm text-label-sm text-primary">{info.name}</span>
                  <span className="font-price-tabular text-price-tabular text-on-surface">₹{info.price.toLocaleString("en-IN")}</span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{info.desc}</p>
                <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant">{info.duration}</p>
                <Link href={`/book?service=${serviceId}&area=${encodeURIComponent(area.name)}`} className="mt-4 inline-block font-label-sm text-label-sm text-primary hover:underline">
                  Book {info.name} →
                </Link>
              </article>
            );
          })}
        </div>
        <div className="mt-6 p-4 rounded-lg border border-outline-variant bg-surface-container-low">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            <strong>{area.trainerNote}</strong>
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{area.priceNote}</p>
        </div>
      </section>

      {/* Local blog posts */}
      {areaBlogPosts.length > 0 && (
        <section className="mb-14">
          <h2 className="mb-6 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
            Local guides for {area.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {areaBlogPosts.map((p) => (
              <article key={p.id} className="group rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
                <Image
                  src={p.featuredImage}
                  alt={p.title}
                  width={400}
                  height={250}
                  className="h-40 w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                <div className="p-5">
                  <span className="font-label-xs text-label-xs text-primary uppercase tracking-wider">
                    {BLOG_POSTS.find((b) => b.id === p.id)?.category.replace("-", " ").replace(/\b\w/g, (c) => c.toUpperCase()) ?? "Local Guide"}
                  </span>
                  <h3 className="mt-2 font-headline-sm text-headline-sm text-on-surface group-hover:text-primary">{p.title}</h3>
                  <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{p.excerpt}</p>
                  <Link href={`/blog/post/${p.slug}`} className="mt-4 inline-block font-label-sm text-label-sm text-primary hover:underline">
                    Read guide →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Booking CTA */}
      <section className="bg-primary-container rounded-2xl p-8 text-on-primary text-center sm:p-12">
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-4">
          Book a visit to {area.name}
        </h2>
        <p className="font-body-lg text-body-lg mb-6 max-w-xl mx-auto text-on-primary/90">
          Verified professionals serve {area.name} with home visits, hospital care, and JK Centre sessions.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <ArrowFillButton btnText="Book a session" href={`/book?area=${encodeURIComponent(area.name)}`} />
          <a
            href={`https://wa.me/919776414450?text=${encodeURIComponent(`Hi JK Home Fitcare, I'm in ${area.name}, Rourkela and want to book a home service.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#25d366] text-white font-label-lg text-label-lg hover:bg-[#128c7e] transition-colors"
          >
            <span>WhatsApp</span>
          </a>
        </div>
      </section>
    </div>
    </>
  );
}
