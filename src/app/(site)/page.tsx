import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import RealStats from "@/components/RealStats";
import { BUSINESS, FAQS, MODE_LABEL } from "@/lib/data";
import { inr } from "@/lib/utils";
import { getCurrentUserRole } from "@/lib/auth-server";

import { DynamicReviewsSection, DynamicServiceRating, DynamicTestimonialCarousel, DynamicHeroOffer } from "@/components/DynamicComponents";
import Testimonial2 from "@/components/ui/testimonial-section-2";
export const revalidate = 3600; // ISR: DB catalogue refreshes hourly (admin edits also revalidate on save)

const HERO_IMG = "/carewell-home-physiotherapy-session.webp";

const STEPS = [
  { icon: "smartphone", title: "Book (phone only)", desc: "Pick your service and preferred time. No app download or account required." },
  { icon: "support_agent", title: "We confirm & assign", desc: "Our Rourkela care coordinator calls personally to match you with a specialist." },
  { icon: "shield_lock", title: "OTP-secured visit", desc: "Your session only begins when you share your 4-digit OTP at the door." },
  { icon: "rate_review", title: "Review & relax", desc: "Pay via UPI, card, or cash after your session and receive your recovery notes." },
];

const COACHES = [
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCmpSq2ZkPnUP89tFtc4SZmyIN5njfHibvigJnd-BBhglE9riBf6DV_6vgdgwkElGphEY5-iauGD4oGfH1yWTG6NSz_TfQjCRjUL4I8fX7-yQGQ3qoxbAqd9cbi2WPVNoZzBol6W5w4OFdyL8nsTkqKldH9VZuxYAO7IQezwNwh1qY-WOe2VK0yM84E59suRjJYKvIs4P5VDt3czHmN86joduH5UP2ZU1QMwkJpLcY", name: "Dr. Anirudh Mohanty", role: "MPT Sports Physiotherapy · 8 yrs exp", langs: "Odia, Hindi, English", rating: "4.9", next: "Open 9 AM – 9 PM daily" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuA4lhL01cWV4da3_mmOI6l0GFyskqTfZfuNlr4y9n4gFz4jp708kAagCGU5uw_avNI-85WylvJ_Np6INd-QK9u_CPmKP5bPtms3rvxpys16YmzDM7yqYpTybSxYimdS-EnzLAuDsj2s1S9p4Nr8tWW9WT_3XUHkUxEZirfPPE9sgUshtjCxr00mVA_qQg-2AWQLKoT7gQCEjNdJmh_x8kaopug5SNwyBH9b746iqZk", name: "Priyanka Patra", role: "Certified Strength & Mobility Coach · 6 yrs exp", langs: "Odia, Hindi, English", rating: "4.8", next: "Open 9 AM – 9 PM daily" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCgkUuXGWL7u5hnQv8Cb_W2qC2UMmosegQM3EP8DXKogpMukdc2T5yOg_TJ4KdERjzMnA4JjawIYSwPkjHRkizE5CgLCvLysI6bu_mazpOepO6M66sqi1NvOgYYzw0BzJ1zi39F1OOlmyJTt7wfizv1a1eB-8UeGt5TnpxFTyWUj5OW0SuMx4qfeNX7uf1KyLmn-m-_GluXAIXQlAivx1391qyZSwIeGeC38mN_SwA", name: "Subham Nayak", role: "Sports Massage & Recovery Specialist · 5 yrs exp", langs: "Odia, Hindi", rating: "4.9", next: "Open 9 AM – 9 PM daily" },
];

const EVENTS = [
  { badge: "Sun, 18 May · 6:00 AM", spots: "Registration open", name: "Rourkela 5K Run", venue: "Ispat Stadium Loop, Sector 6", price: "₹299" },
  { badge: "Starts 1 June", spots: "Registration open", name: "21-Day Fitness Challenge", venue: "JK Centre, Civil Township + Home", price: "₹1,499" },
  { badge: "Sat, 24 May · 4:00 PM", spots: "Registration open", name: "Injury-Prevention Workshop", venue: "JK Centre, Sector 5", price: "₹499" },
];

const PRODUCTS = [
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCGPWzjqyV7mSK6PoEct7LytXAGgSn90hCr117Fgh3xXxnHYnAe-6INwq_txPXwXIBDAiZ4336zH1wqecUxqUv2KsoIZMyd8304z-EHCxJlqO6-P9YBnc2WGNt2BNPjYdC2ND01Qo5u_nAqdp0QGukNZCTS5vR8om4zFeaPUaCVqd2YaNtSdvcUUzdAi0MmHcjFzQIPkV_13fYfA6v0E6RtnnJa4KN949ffn2OChXE", stock: "In stock", name: "Fabric Resistance Bands", price: "₹799" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD4h5k2Hr9d_ubOHN-6xfrzVtijzI6Hf6PUJg-0gM7yM_01u-O41NGXvhpxPMQRZeg58H19AgkgOa8Rd5aO9xlHOKUx0MPeGxf0Qo6NdZal3k872wyiiDy9mVHEjyUv-XPEcnmYUvaaTGwvSR8_21U0CJE4d_e00eGdgORwkjZUKIJ3ep9QsPeszNqMmWDyQb3kOBL8tTJOaFoxkCkLPOiiS1MDgVOZdjPwM-VwHCk", stock: "In stock", name: "High-Density Foam Roller", price: "₹1,150" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBd720pvWvmLgLs4uWR07FGuCHKufu85WwEzAXryDtqZBWU083JH8nzKOQlYa8JcJN9sWEFWfNeRpj41qqwcivckk2WySr7DTVFHCsmnPWJQiQs1G-vhyZ-c9SaioQMRZ93XOZ82D5Je_siQ43V_vRQH9hc3fdLEkot1VXtsuiq7NjmMb4OhseV7tdPMDisi585Tlrf3gIAoY08LszsEWloT9f7eAgLd83od31GMh4", stock: "Low stock", name: "Deep Tissue Massage Gun", price: "₹3,499" },
];

const AREAS = ["Sector 5", "Civil Township", "Chhend", "Koelnagar", "Udit Nagar"];

function HeroSkeleton() {
  return (
    <section className="relative w-full overflow-hidden bg-inverse-surface">
      <div className="absolute inset-0 animate-pulse bg-inverse-surface/90" />
      <div className="relative z-10 mx-auto max-w-7xl px-6 py-24 space-y-6">
        <div className="h-4 w-48 bg-inverse-surface/30 rounded" />
        <div className="h-12 w-3/4 bg-inverse-surface/30 rounded" />
        <div className="h-6 w-1/2 bg-inverse-surface/30 rounded" />
        <div className="h-10 w-48 bg-inverse-surface/30 rounded" />
      </div>
    </section>
  );
}

function SectionSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-64 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

function ServicesSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 bg-surface-container-lowest rounded" />
      <div className="h-6 w-3/4 bg-surface-container-lowest" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-72 bg-surface-container-lowest animate-pulse rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-6 md:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-24 bg-surface-container-lowest rounded" />
          <div className="h-12 w-20 bg-surface-container-lowest rounded" />
          <div className="h-4 w-16 bg-surface-container-lowest rounded" />
        </div>
      ))}
    </div>
  );
}

function CoachesSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-5 md:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-80 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

function EventsSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-5 md:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-72 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

function StoreSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-72 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

function TestimonialsSkeleton() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 bg-surface-container-lowest rounded" />
      <div className="h-6 w-3/4 bg-surface-container-lowest" />
      <div className="h-48 bg-surface-container-lowest animate-pulse rounded-xl" />
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-48 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

function FAQSkeleton() {
  return (
    <div className="animate-pulse grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-32 bg-surface-container-lowest animate-pulse rounded-xl" />
      ))}
    </div>
  );
}

export default async function HomePage() {
  // Clerk's currentUser() throws when keys are missing/invalid (e.g. this
  // repo deployed without CLERK_SECRET_KEY), which 500s the entire page —
  // the "content is not loading" report. Degrade to the public
  // (signed-out) view instead of failing the whole render.
  let userRole: Awaited<ReturnType<typeof getCurrentUserRole>> = null;
  try {
    userRole = await getCurrentUserRole();
  } catch (err) {
    console.error("[home] auth lookup failed; rendering public page", err);
  }

  // Admin-controlled catalogue: DB active rows are the single source of
  // truth. No static fallback — a service switched OFF in admin must not
  // reappear here from code.
  let catalogServices: Awaited<ReturnType<typeof import("@/db/repo").listCatalogServices>> = [];
  try {
    const { listCatalogServices } = await import("@/db/repo");
    catalogServices = await listCatalogServices();
  } catch {
    catalogServices = [];
  }

  return (
    <>
      {/* 1. Cinematic Editorial Hero — always eager (above fold) */}
      <section className="relative w-full overflow-hidden bg-inverse-surface">
        <div className="relative flex min-h-[calc(100svh-140px)] items-center lg:min-h-[760px]">
          <Image
            fill
            priority
            sizes="100vw"
            src={HERO_IMG}
            alt="Physiotherapist guiding a client through an in-home session"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:py-24">
            <Reveal enter className="space-y-6 text-inverse-on-surface lg:col-span-6 rounded-2xl p-8 lg:p-12 backdrop-blur-md" data-enter>
              <div style={{ backgroundColor: "transparent", backgroundImage: "linear-gradient(to right, rgba(25, 53, 47, 0.95) 0%, rgba(25, 53, 47, 0.6) 50%, rgba(25, 53, 47, 0) 100%)" }}>
              <p className="text-[11px] font-label-sm text-white/90 uppercase tracking-widest">{BUSINESS.tagline}</p>
              <p className="font-label-sm text-label-sm uppercase tracking-widest text-white">Home · Hospital · JK Centre — Rourkela</p>
              <h1 className="font-display-xl-mobile text-display-xl-mobile text-on-primary md:font-display-xl md:text-display-xl">
                Care that <span className="italic text-white">comes to you.</span>
              </h1>
              <p className="max-w-xl font-body-lg text-body-lg text-white font-semibold">Wellness that comes to you. Sports massage, physiotherapy and personal training at home, hospital or JK Centre — verified professionals, transparent prices, OTP-secured visits in Rourkela.</p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {userRole ? (
                  <ArrowFillButton
                    btnText={userRole === "owner" ? "Owner CRM" : userRole === "trainer" ? "Trainer App" : "My Bookings"}
                    href={userRole === "owner" ? "/admin" : userRole === "trainer" ? "/trainer" : "/my-bookings"}
                  />
                ) : (
                  <ArrowFillButton btnText="Book a session" href="/book" />
                )}
                <div className="font-body-sm text-body-sm text-inverse-on-surface/85">
                  Prefer to talk? <a className="font-semibold underline hover:text-primary-fixed" href="tel:+919776414450">+91 97764 14450</a> · <a className="font-semibold underline hover:text-primary-fixed" href="/contact">WhatsApp us</a>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-4">
                {[
                  ["check_circle", "Verified professionals"],
                  ["verified_user", "OTP-secured visits"],
                  ["payments", "Transparent prices"],
                  ["home_health", "Home · Hospital · JK Centre"],
                ].map(([icon, label]) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/30 bg-surface-container-lowest/10 px-3 py-1.5 font-label-sm text-label-sm text-inverse-on-surface">
                    <span className="material-symbols-outlined text-[16px] text-primary-fixed">{icon}</span>
                    {label}
                  </span>
                ))}
              </div>
              </div>
            </Reveal>
            <div className="flex flex-col gap-4 lg:col-span-6 lg:items-end">
              <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-on-surface">
                <div>
                  <p className="font-label-sm text-label-sm uppercase text-primary">Availability</p>
                  <p className="mt-0.5 font-headline-sm text-headline-sm text-on-surface">Physiotherapy · usually available today</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Confirm your slot in under a minute</p>
                </div>
                <ArrowFillButton btnText="Book" href="/book" size="sm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <DynamicHeroOffer />

      {/* 2. Services — streamed */}
      <Suspense fallback={<ServicesSkeleton />}>
        <section className="bg-surface py-12 lg:py-20" id="services">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end lg:mb-12">
              <div>
                <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Our Services</p>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Services and packages we offer</h2>
              </div>
              <p className="max-w-md font-body-md text-body-md text-on-surface-variant">Every session is delivered by an ID-verified specialist with transparent pricing and zero hidden charges.</p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {catalogServices.map((s) => (
                <article key={s.id} className="flex flex-col justify-between overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest transition-shadow hover:shadow-md">
                  <div>
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <Image
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        src={s.image}
                        alt={`${s.name} service — ${s.description}`}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        {s.modes.map((m) => (
                          <span key={m} className="rounded-full bg-surface-container-lowest/95 px-2.5 py-1 font-label-sm text-label-sm text-on-surface">{MODE_LABEL[m]}</span>
                        ))}
                      </div>
                      {s.isOffer && (
                        <span className="absolute right-3 top-3 rounded-full bg-clay px-2.5 py-1 font-label-sm text-label-sm text-white">Offer</span>
                      )}
                    </div>
                    <div className="p-6">
                      <h3 className="font-headline-sm text-headline-sm text-on-surface">{s.name}</h3>
                      <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{s.tagline}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-label-sm text-label-sm tabular-nums text-on-surface-variant">
                        <span>{s.duration} min</span>
                        <span>·</span>
                        <span className="text-on-surface-variant">{s.modes.map((m) => MODE_LABEL[m]).join(" · ")}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-primary"><span className="material-symbols-outlined text-[15px]">verified</span> Verified</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-outline-variant/50 px-6 pb-6 pt-4">
                    <div>
                      <span className="block font-body-sm text-body-sm text-on-surface-variant">Price</span>
                      <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{inr(s.price)}</span>
                    </div>
                    <ArrowFillButton btnText="Book" href={`/services/${s.id}`} size="sm" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Suspense>

      {/* 3. How it works — streamed */}
      <Suspense fallback={<SectionSkeleton />}>
        <section className="relative overflow-hidden bg-surface-container-low py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -top-6 left-4 select-none font-display-xl text-[120px] font-bold leading-none tracking-tight text-surface-variant/60 md:text-[180px]">TRUST</div>
          <div className="relative z-10 mx-auto max-w-7xl px-6">
            <div className="mb-14 max-w-2xl">
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-primary">How it works</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">How a verified visit works</h2>
            </div>
            <div className="relative grid grid-cols-1 gap-8 md:grid-cols-4">
              <div className="absolute left-12 right-12 top-7 hidden h-px bg-outline-variant md:block" />
              {STEPS.map((st, i) => (
                <div key={st.title} className="relative flex flex-col items-start">
                  <div className="z-10 mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary">
                    <span className="material-symbols-outlined text-[24px]">{st.icon}</span>
                  </div>
                  <span className="mb-1 font-label-sm text-label-sm text-secondary">Step 0{i + 1}</span>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{st.title}</h3>
                  <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{st.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </Suspense>

      {/* 4. Bold Stat Band — streamed */}
      <Suspense fallback={<StatsSkeleton />}>
        <section className="diagonal-edge bg-primary-container py-16 text-on-primary lg:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <RealStats />
          </div>
        </section>
      </Suspense>

      {/* Founder Highlight */}
      <section className="bg-surface-container-low py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-4">
              <div className="relative rounded-2xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-lg group">
                <Image
                  className="w-full h-[400px] object-cover group-hover:scale-105 transition-transform duration-500"
                  src="/images/founder/founder.jpg"
                  width={600}
                  height={800}
                  alt="Mr. Jitendra Kumar, Founder & Director of JK Home Fitcare"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/30 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <h3 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-white font-bold mb-1 leading-tight">
                    Mr. Jitendra Kumar
                  </h3>
                  <p className="font-label-lg text-primary-container font-semibold uppercase tracking-wider text-[11px]">
                    Founder &amp; Director | JK Home Fitcare
                  </p>
                </div>
              </div>
            </div>
            <div className="lg:col-span-8 space-y-6">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Meet the Founder
                </span>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-4">
                  20+ Years of Sports Coaching &amp; Therapeutic Care
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
                  Mr. Jitendra Kumar is an experienced sports professional, yoga coach, martial arts
                  practitioner and sports therapist with over 20 years of experience in sports training,
                  coaching, fitness and therapeutic practices. He is dedicated to promoting physical fitness,
                  self-defence, sports development, rehabilitation and holistic wellness.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {["Sports Coach", "Yoga Specialist", "Martial Arts Instructor", "Sports Therapist"].map(
                  (role) => (
                    <span
                      key={role}
                      className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm uppercase tracking-wider"
                    >
                      {role}
                    </span>
                  )
                )}
              </div>
              <div className="pt-4">
                <Link
                  href="/about#founder"
                  className="inline-flex items-center gap-2 font-label-lg text-label-lg text-primary hover:underline"
                >
                  <span>Read founder's full story</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Meet your care team — streamed */}
      <Suspense fallback={<CoachesSkeleton />}>
        <section className="bg-surface py-12 lg:py-20" id="care-team">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 lg:mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Care Team</p>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Meet your care team</h2>
              </div>
              <Link href="/care-team" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
                <span>View all</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {COACHES.map((c) => (
                <article key={c.name} className="flex flex-col justify-between gap-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <Image className="h-20 w-20 rounded-xl object-cover" src={c.img} alt={c.name} width={80} height={80} loading="lazy" />
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 font-label-sm text-label-sm text-primary">
                        <span className="material-symbols-outlined text-[14px]">verified</span> ID-verified
                      </span>
                    </div>
                    <h3 className="mt-4 font-headline-sm text-headline-sm text-secondary">{c.name}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{c.role}</p>
                    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{c.langs}</p>
                    <div className="mt-3 flex items-center gap-3 font-label-sm text-label-sm tabular-nums">
                      <span className="inline-flex items-center gap-1 text-tertiary">
                        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span> {c.rating}
                      </span>
                      <span className="text-on-surface-variant">· {c.next}</span>
                    </div>
                  </div>
                  <Link href="/care-team" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
                    <span>View profile</span>
                    <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Suspense>

      {/* 6. Events & Workshops — streamed */}
      <Suspense fallback={<EventsSkeleton />}>
        <section className="bg-surface-container-low py-12 lg:py-20" id="events">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 lg:mb-12">
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-tertiary">Community</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Events &amp; workshops</h2>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {EVENTS.map((e) => (
                <article key={e.name} className="flex flex-col justify-between gap-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-tertiary-fixed px-3 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">{e.badge}</span>
                      <span className="font-label-sm text-label-sm tabular-nums text-secondary">{e.spots}</span>
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{e.name}</h3>
                    <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{e.venue}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-outline-variant/50 pt-4">
                    <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{e.price}</span>
                    <ArrowFillButton btnText="Register now" href="/events" size="sm" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Suspense>

      {/* 7. Equipment Store Preview — streamed */}
      <Suspense fallback={<StoreSkeleton />}>
        <section className="bg-surface py-12 lg:py-20" id="store">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 lg:mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Recovery Gear</p>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Equipment store preview</h2>
              </div>
              <Link href="/store" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
                <span>Visit store</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PRODUCTS.map((p) => (
                <article key={p.name} className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                  <div>
                    <span className={`font-label-sm text-label-sm ${p.stock === "Low stock" ? "text-tertiary" : "text-primary"}`}>{p.stock}</span>
                    <h3 className="mt-1 font-headline-sm text-headline-sm text-on-surface">{p.name}</h3>
                    <p className="mt-1 font-price-tabular text-price-tabular tabular-nums text-on-surface">{p.price}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5 border-t border-outline-variant/50 pt-2">
                    {["Pickup", "COD", "UPI"].map((t) => (
                      <span key={t} className="rounded bg-surface-container-low px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{t}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Suspense>

      {/* 7b. Verified reviews — streamed */}
      <Suspense fallback={<ReviewsSkeleton />}>
        <DynamicReviewsSection />
      </Suspense>

      {/* 8. Testimonial Warmth Block — streamed */}
      <Suspense fallback={<TestimonialsSkeleton />}>
        <section className="relative overflow-hidden bg-secondary-fixed/50 py-12 lg:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -top-10 right-8 select-none font-display-xl text-[220px] leading-none text-secondary/10">”</div>
          <DynamicTestimonialCarousel />
        </section>
      </Suspense>

      {/* 8b. Testimonial Section 2 — marquee with modal */}
      <section className="relative overflow-hidden py-12 lg:py-20">
        <Testimonial2 />
      </section>

      {/* 9. Service Area + Contact — streamed */}
      <Suspense fallback={<SectionSkeleton />}>
        <section className="bg-surface py-12 lg:py-20" id="contact">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-6">
              <div>
                <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Service Area</p>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Serving Rourkela neighbourhoods</h2>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {AREAS.map((a) => (
                  <span key={a} className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-lg text-label-lg text-on-surface">{a}</span>
                ))}
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant">Home visits, hospital bedside care, and in-centre sessions across Rourkela, Odisha.</p>
            </div>
            <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-8 lg:col-span-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">JK Home Fitcare Centre</h3>
              <div className="space-y-3 font-body-md text-body-md text-on-surface-variant">
                <p className="flex items-start gap-3">
                  <span className="material-symbols-outlined mt-0.5 text-[20px] text-primary">location_on</span>
                  <span>Gopabandhu Palli, near Electry Office · Rourkela</span>
                </p>
                <p className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-primary">call</span>
                  <a className="font-semibold text-on-surface hover:text-primary" href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`}>{BUSINESS.phone}</a>
                </p>
                <p className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-primary">mail</span>
                  <a className="hover:text-primary" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
                </p>
                <p className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
                  <span>Mon – Sun · {BUSINESS.hours}</span>
                </p>
              </div>
            </div>
          </div>
        </section>
      </Suspense>

      {/* 10. Final CTA Band */}
      <section className="bg-inverse-surface py-12 text-inverse-on-surface lg:py-20" id="book">
        <div className="mx-auto max-w-4xl space-y-6 px-6 text-center">
          <h2 className="font-display-xl-mobile text-display-xl-mobile text-on-primary md:font-display-xl md:text-display-xl">Ready when you are.</h2>
          <div>
            {userRole ? (
              <ArrowFillButton
                btnText={userRole === "owner" ? "Owner CRM" : userRole === "trainer" ? "Trainer App" : "My Bookings"}
                href={userRole === "owner" ? "/admin" : userRole === "trainer" ? "/trainer" : "/my-bookings"}
                bgColor="#ffffff"
                textColor="#0d5c4b"
                fillBgColor="#0d5c4b"
                fillTextColor="#ffffff"
                hoverFillBgColor="#0d5c4b"
                hoverFillTextColor="#ffffff"
              />
            ) : (
              <ArrowFillButton btnText="Book a session" href="/book" bgColor="#ffffff" textColor="#0d5c4b" fillBgColor="#0d5c4b" fillTextColor="#ffffff" hoverFillBgColor="#0d5c4b" hoverFillTextColor="#ffffff" />
            )}
          </div>
          <p className="font-body-md text-body-md text-inverse-on-surface/80">
            {userRole ? "Your dashboard is ready." : "No account needed. We confirm every booking personally."}
          </p>
        </div>
      </section>

      {/* 11. FAQ + FAQPage schema — streamed */}
      <Suspense fallback={<FAQSkeleton />}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQS.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            }),
          }}
        />
        <section className="bg-surface py-12 lg:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8">
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">FAQ</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Frequently Asked Questions</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {FAQS.map((f) => (
                <article key={f.q} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{f.q}</h3>
                  <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{f.a}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </Suspense>
    </>
  );
}
