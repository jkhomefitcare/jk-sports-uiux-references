"use client";

import Image from "next/image";
import { LikeButton } from "@/components/LikeButton";
import { Avatar, VerifiedBadge } from "@/components/ui";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { getPublicTrainers, useApi, type Trainer } from "@/lib/api";
import { useMemo, useState } from "react";

type Specialist = {
  id: string;
  name: string;
  role: string;
  credentials: string;
  specialty: string;
  availability: string[];
  rating: string;
  tags: string[];
  location: string;
  alt: string;
  img?: string;
  offDuty: boolean;
};

function categoryOf(t: Trainer): string {
  const s = t.services ?? t.serviceSlugs ?? [];
  if (s.includes("physiotherapy") || s.includes("rehab-program") || s.includes("hospital-care")) return "Orthopedic Rehab";
  if (s.includes("sports-massage")) return "Sports Physiotherapy";
  if (s.includes("strength-conditioning") || s.includes("sports-training")) return "Strength & Mobility";
  return "Therapeutic Yoga";
}

function toSpecialist(t: Trainer): Specialist {
  const cat = categoryOf(t);
  return {
    id: t.code ?? t.id,
    name: t.name,
    role: t.role,
    credentials: `${t.exp ?? t.experienceYears ?? 0} yrs experience`,
    specialty: cat,
    availability: t.offDuty ? [] : ["Home Visit", "Studio"],
    rating: t.rating && t.rating > 0 ? String(t.rating) : "New",
    tags: (t.specialties?.length ? t.specialties : [cat]).slice(0, 2),
    location: (t.areas?.length ? t.areas : [t.area]).filter(Boolean).join(", ") || "Rourkela",
    alt: `${t.name}, ${t.role} at JK Home Fitcare Rourkela`,
    img: t.photo || undefined,
    offDuty: !!t.offDuty,
  };
}

const SPECIALTIES = ["All Specialists", "Sports Physiotherapy", "Orthopedic Rehab", "Strength & Mobility", "Therapeutic Yoga"];
const AVAILABILITIES = ["Any", "Home Visit", "Studio"];

export default function CareTeamClient() {
  const [specialty, setSpecialty] = useState("All Specialists");
  const [availability, setAvailability] = useState("Any");
  const { data, loading, error, refresh } = useApi<Trainer[]>(() => getPublicTrainers(), []);

  const people = useMemo(() => (data ?? []).map(toSpecialist), [data]);

  const visible = useMemo(() => {
    return people.filter((s) => {
      const matchesSpecialty = specialty === "All Specialists" || s.specialty === specialty;
      const matchesAvailability = availability === "Any" || s.availability.includes(availability);
      return matchesSpecialty && matchesAvailability;
    });
  }, [people, specialty, availability]);

  const reset = () => {
    setSpecialty("All Specialists");
    setAvailability("Any");
  };

  const specialtyBtnClass = (active: boolean) =>
    active
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container";

  const availabilityBtnClass = (active: boolean) =>
    active
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container";

  return (
    <div>
      {/* 1) Editorial Hero Section */}
      <section className="w-full bg-surface py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container text-primary font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                <span>Rourkela&apos;s Multidisciplinary Care Collective</span>
              </div>
              <h1 className="font-display-xl-mobile text-display-xl-mobile md:font-display-xl md:text-display-xl text-on-surface">
                Meet the specialists behind your steady recovery.
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                Our team brings together licensed sports physiotherapists, orthopedic rehabilitation experts, strength
                coaches, and therapeutic yoga practitioners—working in quiet coordination across our Rourkela studio and
                home-visit network.
              </p>
              <div className="flex flex-wrap items-center gap-6 pt-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">verified</span>
                  </div>
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">100% Certified</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">IAP &amp; clinical credentials</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">home_health</span>
                  </div>
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">Studio &amp; Home</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">Across 8+ Rourkela sectors</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="relative h-80 md:h-[420px] rounded-xl overflow-hidden bg-surface-container-low border border-outline-variant">
                <Image
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCbXtSMyDO3HLpsGNBRxuYSvDm-6TCMhTTNZyFcybqeU1hNaADbzfwSW9vqsUA-5WO6_p38MV-ICbzohVzdAxubP0GPONqgs_9rPXkyuOmCAHfQcKu1GtfdCr_QUC3XsG3o-gXGdTOXXY5wX8BPJuyusn3Iq3QOCuJ_3BhaS0GBCFLe4-Tkh02AMhOFj-ZqzylwlMbigZtURLFxWgjSMsKqbYFFkwFoM4ebaKA7Czg"
                  alt="Warm editorial photograph of a multidisciplinary sports physiotherapy and wellness team in a sunlit, minimalist studio in Rourkela."
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2) Filter Bar by Specialty & Availability */}
      <section className="w-full bg-surface-container-low py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            {/* Specialty Filters */}
            <div className="space-y-2">
              <span className="font-label-sm text-label-sm text-on-surface-variant block">Filter by Specialty</span>
              <div className="flex flex-wrap gap-2">
                {SPECIALTIES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpecialty(s)}
                    className={`px-4 py-2 rounded-lg font-label-lg text-label-lg transition-all duration-200 active:scale-[0.98] ${specialtyBtnClass(specialty === s)}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            {/* Availability Filters */}
            <div className="space-y-2">
              <span className="font-label-sm text-label-sm text-on-surface-variant block">Availability</span>
              <div className="flex flex-wrap gap-2">
                {AVAILABILITIES.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => setAvailability(a)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-label-lg text-label-lg transition-all duration-200 active:scale-[0.98] ${availabilityBtnClass(availability === a)}`}
                  >
                    {a === "Home Visit" && <span className="material-symbols-outlined text-[18px]">home</span>}
                    {a === "Studio" && <span className="material-symbols-outlined text-[18px]">apartment</span>}
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3) 3-Column Grid of Specialist Cards */}
      <section className="w-full bg-surface py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-md md:text-headline-md text-on-surface">
              Our Care Specialists
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Showing {visible.length} specialist{visible.length === 1 ? "" : "s"}
            </p>
          </div>
          {loading && (
            <p className="py-10 text-center font-body-md text-body-md text-on-surface-variant">Loading specialists…</p>
          )}
          {error && !loading && (
            <div className="py-10 text-center">
              <p className="font-body-md text-body-md text-on-surface-variant">Couldn’t load the care team — {error.message}</p>
              <button onClick={() => void refresh()} className="mt-4 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg">Retry</button>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((person) => (
              <article
                key={person.id}
                className="flex flex-col justify-between bg-surface-container-lowest rounded-xl border border-outline-variant p-6 transition-all duration-200 hover:shadow-md"
              >
                <div>
                  <div className="relative mb-5 h-64 rounded-lg overflow-hidden bg-surface-container-low">
                    {person.img ? (
                      <Image
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover"
                        src={person.img}
                        alt={person.alt}
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Avatar name={person.name} color="#2f7563" size={110} />
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <VerifiedBadge />
                    </div>
                    {person.offDuty && (
                      <span className="absolute left-3 top-3 rounded-full bg-surface-container-highest/90 px-2.5 py-1 font-label-sm text-label-sm text-on-surface-variant">Off duty</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 mb-2"><span className="w-2 h-2 rounded-full bg-secondary"></span><span className="font-label-sm text-label-sm text-secondary">{person.role}</span></div>
                    <LikeButton targetType="trainer" targetId={person.id} compact />
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">{person.name}</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">{person.credentials}</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {person.tags.map((tag) => (
                      <span key={tag} className="px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant font-label-sm text-label-sm">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-start gap-2 text-on-surface-variant font-body-sm text-body-sm mb-6">
                    <span className="material-symbols-outlined text-[18px] text-primary mt-0.5">location_on</span>
                    <span>{person.location}</span>
                  </div>
                </div>
                <ArrowFillButton btnText="Book with Specialist" href="/book" size="md" className="w-full justify-center" />
              </article>
            ))}
          </div>
          {/* Empty State */}
          {visible.length === 0 && (
            <div className="text-center py-12 bg-surface-container-low rounded-xl border border-outline-variant mt-6">
              <span className="material-symbols-outlined text-primary text-[36px] mb-2">search_off</span>
              <p className="font-headline-sm text-headline-sm text-on-surface mb-1">No specialists match these filters</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
                Try selecting &quot;All Specialists&quot; or &quot;Any&quot; availability.
              </p>
              <button
                type="button"
                onClick={reset}
                className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 4) Clinical Standards & Verification Banner */}
      <section className="w-full bg-surface-container-low py-14 md:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 md:p-10">
            <div className="max-w-2xl mb-8">
              <span className="font-label-sm text-label-sm text-primary block mb-2">Clinical Standards &amp; Verification</span>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-md md:text-headline-md text-on-surface">
                Trustworthy care, verified at every step.
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">verified_user</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Certified Practitioners</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Every physiotherapist and coach holds verified degrees, IAP registration, and background checks.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">pin</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Arrival OTP Safety</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Home-visit sessions begin only after you confirm a secure 4-digit OTP with your assigned specialist.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-lg bg-surface-container flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">assignment_turned_in</span>
                </div>
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Personalized Recovery Plans</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Structured milestones, clear progress notes, and coordinated handoffs between physio and strength
                    coaching.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
