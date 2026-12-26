import type { Metadata } from "next";
import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import { FAQS, OWNER_PHONE, SERVICE_AREAS } from "@/lib/data";
import { FAQ_DATA, getFAQsForCategory } from "@/lib/faq";
import { TrackEvent } from "@/components/track-event";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "FAQ — Physiotherapy, Massage & Booking in Rourkela | JK Home Fitcare",
  description:
    "Frequently asked questions about home physiotherapy, massage, personal training, booking, pricing, and service areas in Rourkela. Verified answers from JK Home Fitcare.",
  alternates: { canonical: `${SITE_URL}/faq` },
  openGraph: {
    title: "FAQ — JK Home Fitcare, Rourkela",
    description:
      "Frequently asked questions about home physiotherapy, massage, personal training, booking, and pricing in Rourkela.",
    url: `${SITE_URL}/faq`,
    type: "website",
  },
};

export default function FAQPage() {
  const allFaqs = [...new Map([...FAQS, ...FAQ_DATA].map((f) => [f.q, f])).values()];
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-6 lg:py-20 lg:px-8">
      <TrackEvent event="faq_viewed" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: allFaqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      <Reveal enter>
        <header className="mb-14 text-center">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">Help Center</span>
          <h1 className="mt-2 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
            Verified answers about booking, pricing, service areas, and what to expect from JK Home Fitcare in Rourkela.
          </p>
        </header>
      </Reveal>

      {/* General FAQs */}
      <section className="mb-16">
        <h2 className="mb-8 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          General Questions
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FAQS.map((f) => (
            <article key={f.q} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{f.q}</h3>
              <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{f.a}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Topic-cluster FAQs (FAQ_DATA in lib/faq.ts) */}
      <section className="mb-16">
        <h2 className="mb-8 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          Questions by Topic
        </h2>
        {[...new Set(FAQ_DATA.map((f) => f.category))].map((category) => (
          <div key={category} className="mb-10 last:mb-0">
            <h3 className="mb-4 font-headline-sm text-headline-sm text-on-surface">{category}</h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {getFAQsForCategory(category).map((f) => (
                <article key={`${f.q}-${f.a}`} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <h4 className="font-headline-sm text-headline-sm text-on-surface">{f.q}</h4>
                  <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{f.a}</p>
                </article>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Booking & AEO section */}
      <section className="mb-16 bg-surface-container-low rounded-xl border border-outline-variant p-8 md:p-12">
        <h2 className="mb-6 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          How does booking work?
        </h2>
        <ol className="space-y-4 max-w-2xl font-body-md text-body-md text-on-surface-variant">
          <li className="flex gap-3">
            <span className="flex shrink-0 h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">1</span>
            <div>
              <p className="font-body-sm text-body-sm text-on-surface"><strong>Choose your service</strong> — physiotherapy, massage, personal training, or rehab.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex shrink-0 h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">2</span>
            <div>
              <p className="font-body-sm text-body-sm text-on-surface"><strong>Pick your area and time</strong> — select your Rourkela locality and preferred date/time slot.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex shrink-0 h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">3</span>
            <div>
              <p className="font-body-sm text-body-sm text-on-surface"><strong>Confirm via WhatsApp</strong> — our care coordinator calls to confirm and assign a verified professional.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex shrink-0 h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">4</span>
            <div>
              <p className="font-body-sm text-body-sm text-on-surface"><strong>OTP-secured visit</strong> — share the 4-digit OTP with the therapist when they arrive.</p>
            </div>
          </li>
          <li className="flex gap-3">
            <span className="flex shrink-0 h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">5</span>
            <div>
              <p className="font-body-sm text-body-sm text-on-surface"><strong>Pay after the session</strong> — cash, UPI, or card. Receive your recovery notes.</p>
            </div>
          </li>
        </ol>
      </section>

      {/* Locality FAQs */}
      <section className="mb-16">
        <h2 className="mb-8 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          Service Areas in Rourkela
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant mb-6">
          We serve Sector 5, Civil Township, Chhend Colony, Koel Nagar, Udit Nagar, Basanti Colony, Panposh, Vedvyas, Kalunga, and Raghunathpali.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SERVICE_AREAS.map((a) => (
            <Link
              key={a.slug}
              href={`/areas/${a.slug}`}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low hover:text-primary"
            >
              {a.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="bg-primary-container rounded-2xl p-8 text-on-primary text-center sm:p-12">
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-4">
          Still have questions?
        </h2>
        <p className="font-body-lg text-body-lg mb-6 max-w-xl mx-auto text-on-primary/90">
          Chat with us on WhatsApp or call +91 97764 14450. We reply within a few hours.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <ArrowFillButton btnText="Book a session" href="/book" />
          <a
            href={`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent("Hi JK Home Fitcare, I have a question about your services.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#25d366] text-white font-label-lg text-label-lg hover:bg-[#128c7e]"
          >
            <span>WhatsApp</span>
          </a>
        </div>
      </section>
    </div>
  );
}
