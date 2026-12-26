import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ServiceRating from "@/components/ServiceRating";
import { Avatar, Stars, VerifiedBadge } from "@/components/ui";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { IconBolt } from "@/components/icons";
import { MODE_LABEL, SERVICES } from "@/lib/data";
import { getFAQsForService } from "@/lib/faq";
import { inr } from "@/lib/utils";

import { SITE_URL } from "@/lib/site";

export const revalidate = 3600; // ISR: admin catalogue edits refresh hourly

/** DB catalogue (active rows) wins; static list is the outage fallback. */
async function resolveService(slug: string) {
  try {
    const { listCatalogServices } = await import("@/db/repo");
    const dbCatalog = await listCatalogServices();
    // DB is source of truth when it has rows: a slug absent from the active
    // catalogue stays absent (404) even if the static list still has it.
    if (dbCatalog.length) return dbCatalog.find((x) => x.id === slug);
  } catch {
    /* fall through to static */
  }
  return SERVICES.find((x) => x.id === slug);
}

export async function generateStaticParams() {
  try {
    const { listCatalogServices } = await import("@/db/repo");
    const dbCatalog = await listCatalogServices();
    if (dbCatalog.length) return dbCatalog.map((s) => ({ slug: s.id }));
  } catch {
    /* static fallback below */
  }
  return SERVICES.map((s) => ({ slug: s.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = await resolveService(slug);
  if (!s) return {};

  const META_DESCRIPTIONS: Record<string, string> = {
    "home-massage": "Swedish & deep-tissue massage at your Rourkela doorstep — certified therapist, premium oils, fresh linen. ₹899 per 60-minute home session. Book now.",
    "sports-massage": "Targeted sports recovery massage in Rourkela — deep tissue, trigger-point release and assisted stretching by sports-certified therapists. ₹1199 per 60 minutes.",
    physiotherapy: "One-to-one physiotherapy in Rourkela at home, hospital or our JK centre — assessment, manual therapy and guided exercises. ₹799 per 45-minute session.",
    "rehab-program": "Four-week rehabilitation program in Rourkela — 12 supervised sessions, weekly check-ins and a home-exercise plan for post-injury recovery. ₹4999.",
    "sports-training": "Personal sports training in Rourkela — cricket, football, athletics coaching by certified trainers for kids, teens and adults. ₹599 per session.",
    "strength-conditioning": "Strength & conditioning training in Rourkela — progressive programmes with equipment provided at your home or our centre. ₹699 per session. Book online.",
    "steam-sauna": "Steam & sauna cabins at our Rourkela centre — private sessions with towels, herbal tea and an attendant. ₹499 for 30 minutes, post-workout recovery.",
    "hospital-care": "Gentle hospital & elder-care physiotherapy in Rourkela — bed-side therapy and mobility work for patients and seniors at home or hospital. ₹999 per session.",
  };

  return {
    title: `${s.name} in Rourkela | JK Home Fitcare`,
    description: META_DESCRIPTIONS[s.id] ?? s.tagline,
    alternates: { canonical: `${SITE_URL}/services/${s.id}` },
  };
}

export default async function ServiceDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = await resolveService(slug);
  if (!s) notFound();
  // Real DB profiles only — dummy demo trainers were removed; no static fallback.
  let team: {
    id: string; name: string; gender: string; role: string; specialties: string[];
    services: string[]; exp: number; rating: number; reviews: number; languages: string[];
    area: string; phone: string; jobsDone: number; color: string; bio: string; photo?: string;
  }[] = [];
  try {
    const { listPublicTrainers } = await import("@/db/repo");
    const rows = await listPublicTrainers();
    team = rows
      .filter((t) => t.services.includes(s.id))
      .slice(0, 4)
      .map((t) => ({
        id: t.id, name: t.name, gender: t.gender, role: t.role,
        specialties: t.specialties, services: t.services, exp: t.exp,
        rating: t.rating, reviews: t.reviews, languages: t.languages,
        area: t.area, phone: t.phone, jobsDone: t.jobsDone,
        color: t.color, bio: t.bio, photo: t.photo,
      }));
  } catch { team = []; }

  const serviceFAQs = getFAQsForService(s.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Home",
                  item: `${SITE_URL}`,
                },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Services",
                  item: `${SITE_URL}/services`,
                },
                {
                  "@type": "ListItem",
                  position: 3,
                  name: s.name,
                  item: `${SITE_URL}/services/${s.id}`,
                },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "Service",
              serviceType: s.name,
            name: s.name,
            description: s.description,
            provider: {
              "@type": "LocalBusiness",
              name: "JK Home Fitcare",
              url: SITE_URL,
              telephone: "+91 97764 14450",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Gopabandhu Palli, near Electry Office",
                addressLocality: "Rourkela",
                addressRegion: "Odisha",
                postalCode: "769001",
                addressCountry: "IN",
              },
            },
            areaServed: "Rourkela, Odisha",
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              price: s.price,
              availability: "https://schema.org/InStock",
              url: `${SITE_URL}/services/${s.id}`,
            },
          }
        ])
      }}
      />
      {serviceFAQs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: serviceFAQs.map((faq) => ({
                "@type": "Question",
                name: faq.q,
                acceptedAnswer: { "@type": "Answer", text: faq.a },
              })),
            }),
          }}
        />
      )}
      <Link href="/services" className="text-sm text-sage-600 hover:underline">← All services</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <Image src={s.image} alt={s.name} width={640} height={384} loading="lazy" className="h-72 w-full rounded-3xl object-cover sm:h-96" />
          <h1 className="font-display mt-8 text-4xl font-semibold text-sage-900">{s.emoji} {s.name}</h1>
          <p className="mt-2 text-lg text-sage-700/85">{s.tagline}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <ServiceRating slug={slug} />
            {s.modes.map((m) => <span key={m} className="rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-800">{MODE_LABEL[m]}</span>)}
          </div>
          <p className="mt-6 leading-relaxed text-sage-800">{s.description}</p>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">What&apos;s included</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                {s.includes.map((i) => <li key={i} className="flex gap-2"><span className="text-sage-500">✓</span>{i}</li>)}
              </ul>
            </div>
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">Benefits</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                {s.benefits.map((i) => <li key={i} className="flex gap-2"><span className="text-clay">●</span>{i}</li>)}
              </ul>
            </div>
          </div>

          {team.length > 0 && (<>
          <h3 className="font-display mt-10 text-2xl font-semibold">Therapists for this service</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {team.map((t) => (
              <div key={t.id} className="card flex items-center gap-4 p-4">
                {t.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={t.photo} alt={t.name} className="h-[52px] w-[52px] shrink-0 rounded-full border-2 border-primary-fixed object-cover" />
                ) : (
                  <Avatar name={t.name} color={t.color} size={52} />
                )}
                <div className="min-w-0">
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-xs text-sage-600">{t.role} · {t.exp} yrs</p>
                  <div className="mt-1 flex items-center gap-2 text-xs"><Stars value={t.rating} size={12} /> {t.rating}</div>
                  <div className="mt-1.5"><VerifiedBadge /></div>
                </div>
              </div>
            ))}
          </div>
          </>)}
        </div>

        <aside>
          <div className="card sticky top-32 p-6">
            <p className="text-sm text-sage-600">Price</p>
            <p className="font-display text-4xl font-semibold text-sage-900">{inr(s.price)}</p>
            <p className="text-sm text-sage-600">{s.duration}-minute session · all-inclusive</p>
            <div className="my-5 space-y-2 rounded-2xl bg-sage-50 p-4 text-sm text-sage-800">
              <div className="flex justify-between"><span>Service price</span><span>{inr(s.price)}</span></div>
              <div className="flex justify-between"><span>Travel / service fee</span><span className="text-sage-600">Included</span></div>
              <div className="flex justify-between border-t border-sage-200 pt-2 font-semibold"><span>Total</span><span>{inr(s.price)}</span></div>
            </div>
            <ArrowFillButton btnText="Book this service" href={`/book?service=${s.id}`} size="md" className="w-full justify-center" />
            <Link href={`/book?service=${s.id}&same=1`} className="btn btn-ghost mt-3 w-full"><IconBolt className="mr-1 inline h-4 w-4 -translate-y-px" /> Need it today? Same-day</Link>
            <a href={`/api/wa/service-${s.id}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-3 w-full">Chat on WhatsApp</a>
            <ul className="mt-5 space-y-2 text-xs text-sage-600">
              <li>✓ Pay after the session (cash / UPI) or online</li>
              <li>✓ Packages: we schedule all sessions after booking</li>
              <li>✓ ID-verified trainer, OTP-secured visit</li>
              <li>✓ Free reschedule up to 3 hours before</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* FAQ Section */}
      {serviceFAQs.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-8 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-sage-900">
            Frequently Asked Questions
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {serviceFAQs.map((faq) => (
              <article key={faq.q} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <h3 className="font-headline-sm text-headline-sm text-sage-900">{faq.q}</h3>
                <p className="mt-2 font-body-sm text-body-sm text-sage-700">{faq.a}</p>
              </article>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
