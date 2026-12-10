"use client";

import Image from "next/image";
import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { AnimatedTestimonials } from "@/components/ui/animated-testimonials";

const testimonials = [
  {
    quote:
      "Training at home with my coach changed everything. I finally stuck to a routine, my energy is up, and I feel stronger every single week.",
    name: "Priya Sharma",
    designation: "Strength training client · Bengaluru",
    src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=900&q=80",
  },
  {
    quote:
      "The sessions fit around my work schedule and the plan actually adapts when I'm travelling. Booking, tracking progress, everything just works.",
    name: "Arjun Mehta",
    designation: "Fat-loss programme client · Mumbai",
    src: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=80",
  },
  {
    quote:
      "After my knee injury I needed someone who understood rehab, not just reps. The coach built me back up safely and patiently.",
    name: "Kavya Nair",
    designation: "Post-rehab mobility client · Kochi",
    src: "https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=900&q=80",
  },
  {
    quote:
      "I've tried gyms, apps, and freelancers. Having one verified coach show up and handle the form checks made all the difference.",
    name: "Rohan Kapoor",
    designation: "Home fitness client · Delhi",
    src: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80",
  },
  {
    quote:
      "The verified reviews matched reality. My trainer is punctual, the workouts are structured, and I'm seeing results I can measure.",
    name: "Ananya Rao",
    designation: "Yoga & strength client · Hyderabad",
    src: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80",
  },
];

export default function ArrowFillButtonDemo() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full flex-col items-center justify-center gap-10 p-12">
      <h1 className="font-headline-lg text-headline-lg text-on-surface">Arrow Fill Button — demo</h1>

      <div className="flex flex-col items-center gap-6">
        {/* Brand default (primary green) */}
        <ArrowFillButton
          btnText="Book a session"
          href="/book"
        />

        {/* Secondary-toned override (clay) */}
        <ArrowFillButton
          btnText="Chat on WhatsApp"
          href="/contact"
          bgColor="#96472d"
          textColor="#ffffff"
          fillBgColor="#ffdbd0"
          fillTextColor="#3a0b00"
          hoverFillBgColor="#ffffff"
          hoverFillTextColor="#96472d"
        />

        {/* Light variant (for dark banners) */}
        <ArrowFillButton
          btnText="View all services"
          href="/services"
          bgColor="#ffffff"
          textColor="#0d5c4b"
          fillBgColor="#0d5c4b"
          fillTextColor="#ffffff"
          hoverFillBgColor="#0d5c4b"
          hoverFillTextColor="#ffffff"
        />
      </div>

      {/* Landing hero prototype (brand-adapted from the black/blue "energy" reference:
          near-black type on the mint surface, "energy" in brand primary green.
          Review-only — global SiteNav and the homepage hero are unchanged.) */}
      <div className="w-full border-t border-outline-variant pt-10">
        <h2 className="text-center font-headline-lg text-headline-lg text-on-surface">
          Landing hero prototype — review
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-center font-body-sm text-body-sm text-on-surface-variant">
          Nav + hero variant for approval before it replaces the homepage hero.
          &ldquo;Memberships&rdquo; currently points to <span className="font-mono">/book</span> (no memberships page exists yet).
        </p>

        <section
          aria-label="JK Home Fitcare landing hero prototype"
          className="mt-8 overflow-hidden rounded-3xl border border-outline-variant bg-surface-container-lowest text-left"
        >
          <nav aria-label="Prototype navigation" className="flex items-center justify-between gap-4 border-b border-outline-variant px-6 py-4">
            <Link href="/" className="flex items-center gap-2 font-label-lg text-label-lg font-bold uppercase tracking-wider text-on-surface">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary" />
              JK Home Fitcare
            </Link>
            <div className="hidden items-center gap-6 md:flex">
              {[
                { href: "/services", label: "Classes" },
                { href: "/about", label: "Philosophy" },
                { href: "/events", label: "Community" },
                { href: "/book", label: "Memberships" },
              ].map((l) => (
                <Link
                  key={l.label}
                  href={l.href}
                  className="font-label-lg text-label-lg text-on-surface-variant transition-colors duration-200 hover:text-primary"
                >
                  {l.label}
                </Link>
              ))}
            </div>
            <ArrowFillButton btnText="Join now" href="/book" size="sm" />
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="space-y-6 p-8 md:p-12 lg:col-span-6">
              <p className="font-label-sm text-label-sm uppercase tracking-widest text-primary">
                JK Centre · Home training · Rourkela
              </p>
              <h3 className="font-display-xl-mobile text-display-xl-mobile text-on-surface md:font-display-xl md:text-display-xl">
                Find your <span className="text-primary">energy,</span>
                <br />
                at your pace.
              </h3>
              <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
                A welcoming space where nobody is watching and nothing is assumed.
                Train with friendly, verified coaches at our centre or in your home —
                and your first workout is on us.
              </p>
              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                {["No experience needed", "Friendly verified coaches", "Home or centre"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                    {item}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <ArrowFillButton btnText="First workout free" href="/book" />
                <Link href="/services" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
                  Explore classes
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                No account needed · We confirm every booking personally
              </p>
            </div>
            <div className="relative min-h-[300px] lg:col-span-6 lg:min-h-full">
              <Image
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                src="https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1400&q=80"
                alt="Members training together in a bright studio beside large windows"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span className="absolute bottom-4 left-4 rounded-full bg-surface-container-lowest/90 px-4 py-2 font-label-sm text-label-sm text-on-surface">
                Small-group classes · JK Centre, Rourkela
              </span>
            </div>
          </div>
        </section>

        {/* Copy options from the Phase 1 critique — pick a favourite before promotion */}
        <div className="mt-6 grid gap-4 text-left md:grid-cols-3">
          {[
            {
              label: "Option A — shown above",
              headline: "Find your energy, at your pace.",
              note: "Directly mirrors the reference (accented “energy”) while softening the gym pressure with “at your pace.”",
            },
            {
              label: "Option B",
              headline: "Strong starts here — energy for every body.",
              note: "More inclusive of beginners and rehab clients; “every body” carries the non-intimidating promise.",
            },
            {
              label: "Option C",
              headline: "Your first workout is free. Your comfort comes first.",
              note: "Leads with the offer; best if free-first-session is the primary conversion lever.",
            },
          ].map((o) => (
            <article key={o.label} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <p className="font-label-sm text-label-sm uppercase tracking-wider text-primary">{o.label}</p>
              <h4 className="mt-2 font-headline-sm text-headline-sm text-on-surface">{o.headline}</h4>
              <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{o.note}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="w-full border-t border-outline-variant pt-4">
        <h2 className="text-center font-headline-lg text-headline-lg text-on-surface">
          Animated Testimonials — demo
        </h2>
        <AnimatedTestimonials testimonials={testimonials} autoplay className="py-10" />
      </div>
    </div>
  );
}
