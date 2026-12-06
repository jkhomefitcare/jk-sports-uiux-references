"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type EventCard = {
  category: "workshop" | "run" | "past";
  typeLabel: string;
  typeClass: string;
  statusLabel: string;
  statusClass: string;
  title: string;
  body: string;
  meta: string;
  action?: { label: string; run: () => void };
};

const HERO_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuB9q5U2MTRf1ogvdwZuDZaulC4Nd9I4fV6x3Oqu_YZGc6TK6vAXLLc1aoreyjG9oAowBIcuMwrQNJgKAmyvLZBcAW_KnJf9za5DnvoEEZDYj7i8RzVYrvqPI-gYkbe-KJs-tGUeKXarw_RoXB0_Kp79PHWAjoWpVWWVB6aJggJPzvplQQClffrWd4b-j0clA4zTRXh8nIQyvww4jG2ZrvIV5l0E2_sq1aT7jNPehvQ";
const CAMP_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA4o54_Jfd7ufgdu9bw0dE8SkAw5YZ3dGre5r_5UOyYZk-_w2eR1lAiv7ORsa4pqLYUCNvw0BFSdixly8sbs4wO5-VLbj2oSQSBZ7GdWfTy2N1tJ22uKdxxBVh8WLw9mzpxQLTgCKzY9jli93mgb8Tc86iilyNjEtHe5BFfVCQfRyaPxiY3Uc5VRRiZejEH5VGYlEJ2S1SBIiJ5Y9sP0Pbu0vWxiwWmHZSttEj1RtA";

const FILTERS = [
  { key: "all", label: "Upcoming" },
  { key: "workshop", label: "Workshops" },
  { key: "run", label: "Community Runs" },
  { key: "past", label: "Past Highlights" },
];

export default function EventsClient() {
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const openReserveToast = (eventName: string) =>
    setToast(`We’ve opened a reservation hold for "${eventName}". Our Sector 5 desk will confirm via WhatsApp.`);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSent(true);
    e.currentTarget.reset();
  };

  const events: EventCard[] = [
    {
      category: "workshop",
      typeLabel: "Workshop",
      typeClass: "bg-surface-container text-primary",
      statusLabel: "Open - 8 spots",
      statusClass: "bg-primary-fixed text-on-primary-fixed",
      title: "Desk-to-Trail Spine & Hip Mobility",
      body: "Undo hours of seated posture with targeted thoracic rotation, hip flexor lengthening, and ankle stability drills for weekend trails.",
      meta: "Sat, 22 Mar • 7:30 AM",
      action: { label: "Register", run: () => openReserveToast("Desk-to-Trail Spine & Hip Mobility") },
    },
    {
      category: "run",
      typeLabel: "Community Run",
      typeClass: "bg-secondary-fixed text-on-secondary-fixed",
      statusLabel: "Free Entry",
      statusClass: "bg-surface-container-low text-primary",
      title: "Ispat Park 5K Social Pace Run",
      body: "A conversational-pace morning loop around Ispat Park followed by group stretching and warm herbal hydration.",
      meta: "Sun, 23 Mar • 6:00 AM",
      action: { label: "Join Run", run: () => openReserveToast("Ispat Park 5K Social Pace Run") },
    },
    {
      category: "workshop",
      typeLabel: "Workshop",
      typeClass: "bg-surface-container text-primary",
      statusLabel: "4 spots left",
      statusClass: "bg-tertiary-fixed text-on-tertiary-fixed",
      title: "Breathwork for Athletic Stamina",
      body: "Learn nasal breathing mechanics, CO2 tolerance, and down-regulation techniques to improve endurance and recovery.",
      meta: "Sat, 29 Mar • 8:00 AM",
      action: { label: "Register", run: () => openReserveToast("Breathwork for Athletic Stamina") },
    },
    {
      category: "past",
      typeLabel: "Past Highlight",
      typeClass: "bg-surface-container-high text-on-surface-variant",
      statusLabel: "42 attended",
      statusClass: "bg-surface-container-lowest text-on-surface-variant border border-outline-variant",
      title: "Junior Athletics Injury Prevention",
      body: "Movement screening and landing-mechanics clinic hosted for Rourkela’s young track and football athletes.",
      meta: "Feb 2025",
    },
  ];

  const visible = events.filter((e) => {
    if (filter === "all") return e.category !== "past";
    return e.category === filter;
  });

  const pillClass = (active: boolean) =>
    active
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:bg-surface-container-low";

  return (
    <div>
      {/* 1) Editorial Hero Section */}
      <section className="w-full max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container text-primary font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-secondary"></span>
              <span>Rourkela Community &amp; Workshops</span>
            </div>
            <h1 className="font-display-xl text-display-xl text-on-surface">Move together, recover with intention.</h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">
              From Sunday morning recovery camps in Sector 5 to social pace runs at Ispat Park, our community gatherings
              bring Rourkela’s runners, lifters, and desk-workers together for sustainable, guided movement.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#calendar"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-95"
              >
                <span>Explore upcoming events</span>
                <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
              </a>
              <a
                href="#corporate"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg border border-outline-variant bg-transparent text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-all duration-200 active:scale-95"
              >
                Corporate &amp; club programs
              </a>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-outline-variant bg-surface-container-lowest">
              <Image
                alt="Community wellness session in Rourkela"
                className="w-full h-[380px] lg:h-[460px] object-cover"
                src="/community-wellness-session.webp"
                width={768}
                height={460}
              />
              <div className="p-5 bg-surface-container-lowest border-t border-outline-variant flex items-center justify-between gap-4">
                <div>
                  <p className="font-label-sm text-label-sm text-secondary">Next Community Gathering</p>
                  <p className="font-headline-sm text-headline-sm text-on-surface">Sector 5 Studio &amp; Ispat Park</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-primary font-label-sm text-label-sm">
                  <span className="material-symbols-outlined text-[16px]">groups</span>
                  All levels welcome
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2) Featured Upcoming Camp Card */}
      <section className="w-full bg-surface-container-low py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary"></span>
              <span className="font-label-sm text-label-sm text-tertiary">Featured Upcoming Camp</span>
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">Limited capacity</span>
          </div>
          <div className="rounded-xl bg-surface-container-lowest border border-outline-variant overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Rourkela Half-Marathon Recovery Camp"
                className="w-full h-full min-h-[280px] object-cover"
                src={CAMP_IMG}
              />
              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm">
                <span className="material-symbols-outlined text-[16px]">local_fire_department</span>
                6 spots remaining
              </div>
            </div>
            <div className="lg:col-span-7 p-6 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-surface-container text-primary font-label-sm text-label-sm">Recovery Camp</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">Sun, 16 Mar • 6:30 AM – 9:00 AM</span>
                </div>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">Rourkela Half-Marathon Recovery Camp</h2>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  A dedicated post-run restoration morning led by our sports physiotherapists. Includes guided myofascial
                  release, lower-limb flush protocols, joint decompression, and personalized recovery check-ins.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-container-low border border-outline-variant">
                    <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">location_on</span>
                    <div>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">Location</p>
                      <p className="font-body-md text-body-md text-on-surface font-medium">Sector 5 Studio, Rourkela</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3.5 rounded-lg bg-surface-container-low border border-outline-variant">
                    <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">water_drop</span>
                    <div>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">Includes</p>
                      <p className="font-body-md text-body-md text-on-surface font-medium">Hydration &amp; recovery kit</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-6 border-t border-outline-variant flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-label-sm text-label-sm text-on-surface-variant">Camp Pass</p>
                  <p className="font-price-tabular text-price-tabular text-on-surface tabular-nums">
                    ₹299 <span className="font-body-sm text-body-sm text-on-surface-variant font-normal">incl. hydration &amp; recovery kit</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openReserveToast("Rourkela Half-Marathon Recovery Camp")}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-95"
                >
                  <span>Reserve Spot</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3) Community Calendar Section */}
      <section className="w-full max-w-7xl mx-auto px-6 py-16 lg:py-24" id="calendar">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="space-y-2">
            <p className="font-label-sm text-label-sm text-secondary">Community Calendar</p>
            <h2 className="font-headline-lg text-headline-lg text-on-surface">Workshops, runs &amp; past highlights</h2>
          </div>
          {/* Filter Pills */}
          <div aria-label="Filter community events" className="flex flex-wrap items-center gap-2" role="tablist">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-4 py-2 rounded-full font-label-lg text-label-lg transition-all duration-200 ${pillClass(filter === f.key)}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {/* 3-Column Grid of Event Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((e) => (
            <article
              key={e.title}
              className="rounded-xl bg-surface-container-lowest border border-outline-variant p-6 flex flex-col justify-between gap-6 transition-all duration-200 hover:border-primary"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${e.typeClass}`}>{e.typeLabel}</span>
                  <span className={`px-3 py-1 rounded-full font-label-sm text-label-sm ${e.statusClass}`}>{e.statusLabel}</span>
                </div>
                <h3 className="font-headline-md text-headline-md text-on-surface">{e.title}</h3>
                <p className="font-body-md text-body-md text-on-surface-variant">{e.body}</p>
              </div>
              <div className="pt-4 border-t border-outline-variant flex items-center justify-between gap-4">
                <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">{e.meta}</span>
                {e.action ? (
                  <button
                    type="button"
                    onClick={e.action.run}
                    className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-95"
                  >
                    {e.action.label}
                  </button>
                ) : (
                  <span className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant font-label-lg text-label-lg">
                    Archived
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4) Corporate & Club Wellness in Rourkela Section */}
      <section className="w-full bg-surface-container-low py-16 lg:py-24" id="corporate">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container text-primary font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-primary"></span>
                <span>Corporate &amp; Club Wellness</span>
              </div>
              <h2 className="font-headline-lg text-headline-lg text-on-surface">Corporate &amp; Club Wellness in Rourkela</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Bring evidence-based mobility, ergonomic recovery, and athletic conditioning to your workplace,
                steel-plant department, or local sports club.
              </p>
              <ul className="space-y-4 pt-2">
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">check_circle</span>
                  <span className="font-body-md text-body-md text-on-surface">On-site ergonomic &amp; posture clinics for office teams</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">check_circle</span>
                  <span className="font-body-md text-body-md text-on-surface">Pre-season injury screening for local cricket &amp; football clubs</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">check_circle</span>
                  <span className="font-body-md text-body-md text-on-surface">Private weekend recovery camps at Sector 5 Studio</span>
                </li>
              </ul>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-xl bg-surface-container-lowest border border-outline-variant p-6 lg:p-8">
                <h3 className="font-headline-md text-headline-md text-on-surface mb-2">Request a Group Session</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-6">
                  Tell us about your team size and goals. Our care coordinator in Rourkela will reply within 24 hours.
                </p>
                <form className="space-y-5" onSubmit={onSubmit}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block font-label-lg text-label-lg text-on-surface mb-1.5" htmlFor="org-name">
                        Organization or Club Name
                      </label>
                      <input
                        id="org-name"
                        type="text"
                        required
                        placeholder="e.g., Rourkela Runners Club"
                        className="w-full px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
                      />
                    </div>
                    <div>
                      <label className="block font-label-lg text-label-lg text-on-surface mb-1.5" htmlFor="contact-name">
                        Your Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        placeholder="Full name"
                        className="w-full px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block font-label-lg text-label-lg text-on-surface mb-1.5" htmlFor="contact-phone">
                        Phone or Email
                      </label>
                      <input
                        id="contact-phone"
                        type="text"
                        required
                        placeholder="+91 98XXX XXXXX"
                        className="w-full px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
                      />
                    </div>
                    <div>
                      <label className="block font-label-lg text-label-lg text-on-surface mb-1.5" htmlFor="group-size">
                        Estimated Group Size
                      </label>
                      <select
                        id="group-size"
                        className="w-full px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
                      >
                        <option value="10-20">10 – 20 participants</option>
                        <option value="21-40">21 – 40 participants</option>
                        <option value="40+">40+ participants</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-label-lg text-label-lg text-on-surface mb-1.5" htmlFor="session-notes">
                      Preferred Focus &amp; Dates
                    </label>
                    <textarea
                      id="session-notes"
                      rows={3}
                      placeholder="e.g., Desk mobility workshop for 25 employees on a Saturday morning..."
                      className="w-full px-4 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    {sent && (
                      <span className="font-body-sm text-body-sm text-primary">
                        Thank you! Your group session request has been received.
                      </span>
                    )}
                    <button
                      type="submit"
                      className="ml-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-95"
                    >
                      <span>Request a Group Session</span>
                      <span className="material-symbols-outlined text-[18px]">send</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Toast Notification for Event Registration */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl bg-inverse-surface text-inverse-on-surface px-5 py-4 border border-outline-variant">
          <div className="flex items-start gap-3">
            <span className="material-symbols-outlined text-inverse-primary text-[22px]">event_available</span>
            <div>
              <p className="font-label-lg text-label-lg">Spot Request Noted</p>
              <p className="font-body-sm text-body-sm text-inverse-on-surface/90 mt-0.5">{toast}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
