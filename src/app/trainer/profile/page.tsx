"use client";

import { useState } from "react";
import { LogoutButton } from "@/components/AuthGate";
import { useAdminData } from "@/lib/api";
import { TRAINERS } from "@/lib/data";
import { getTrainer } from "@/lib/store";
import { cn } from "@/lib/utils";

const PROFILE_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuD1iRM5J2tThUkyiqldxqKVZGEgdwjPsu5XagrA18dZ0Nfo8jUx6lFnmcW15_sZcZGrU2OWRGLXdQ8oC1vDm7uLngqV9gcf-j4IeMOS1LN_Tu5nVQ9XeOX-mxJ0Z6T4s9NMUrb_7DSaW-1P4ukqF-47W7sPnO1IqBnHeP8pusKgYvi_hk6wyUuN47gw_M17ywLsFJqk0Rb7EJ7rJhw3QcwDWuAINlPZzvaLX7xe_oY";

const SETTINGS = [
  { icon: "workspace_premium", label: "Credentials & Certifications" },
  { icon: "account_balance", label: "Payout Bank & UPI Details" },
  { icon: "shield_lock", label: "Arrival OTP & Safety Guidelines" },
  { icon: "support_agent", label: "Support & Clinic Desk" },
];

export default function TrainerProfile() {
  const s = useAdminData();
  const t = getTrainer(s.activeTrainerId) ?? TRAINERS[0];
  const [available, setAvailable] = useState(true);

  return (
    <div className="flex flex-col pb-24">
      {/* header */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-surface-container-low/95 px-5 py-4 backdrop-blur-sm">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile font-bold tracking-tight text-on-surface">Profile</h1>
        <button className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-lg text-label-lg text-primary transition-colors duration-200 hover:bg-surface-container active:scale-95">
          <span className="material-symbols-outlined text-[18px]">edit</span>
          <span>Edit</span>
        </button>
      </header>

      <main className="flex-1 space-y-5 px-5 pb-6 pt-2">
        {/* profile card */}
        <section aria-label="Specialist Profile" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              {t.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="h-20 w-20 rounded-full border-2 border-primary-fixed object-cover" src={t.photo} alt="" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="h-20 w-20 rounded-full border-2 border-primary-fixed object-cover" src={PROFILE_IMG} alt="" />
              )}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary-container text-on-primary ring-2 ring-surface-container-lowest" title="Verified Specialist">
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-headline-sm text-headline-sm leading-tight text-on-surface">{t.name}</h2>
              </div>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t.role}</p>
              {t.bio && <p className="mt-2 font-body-sm text-body-sm leading-relaxed text-on-surface-variant">{t.bio}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed/50 px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">
                  <span className="material-symbols-outlined text-[15px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="font-bold tabular-nums">{t.rating}</span>
                  <span className="font-normal text-on-tertiary-fixed-variant">({t.reviews} sessions)</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed/60 px-2.5 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified_user</span>
                  Verified
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* assigned sectors */}
        <section aria-label="Assigned Rourkela Sectors" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">location_on</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Assigned Rourkela Sectors</h3>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {[t.area, "Civil Township", "Studio"].map((area, i) => (
              <span key={area} className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label-lg text-label-lg", i === 2 ? "border border-primary-fixed-dim bg-primary-fixed/50 text-on-primary-fixed-variant" : "border border-outline-variant bg-surface-container-low text-on-surface")}>
                {i === 2 && <span className="material-symbols-outlined text-[15px]">apartment</span>}
                {i < 2 && <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />}
                {i === 2 ? "Studio" : area}
              </span>
            ))}
          </div>
        </section>

        {/* working hours */}
        <section aria-label="Working Hours and Availability" className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Working Hours &amp; Availability</h3>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5">
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Mon–Sat</p>
              <p className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">07:00–20:00</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-1 font-label-sm text-label-sm text-on-primary">Active</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="font-body-md text-body-md font-medium text-on-surface">Home Visit &amp; Studio</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Accepting both home &amp; clinic bookings</p>
            </div>
            <button
              aria-checked={available}
              aria-label="Toggle Home Visit and Studio availability"
              role="switch"
              onClick={() => setAvailable(!available)}
              className={cn("relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2", available ? "bg-primary-container" : "bg-outline-variant")}
            >
              <span className={cn("pointer-events-none inline-block h-6 w-6 transform rounded-full bg-on-primary shadow transition duration-200", available ? "translate-x-5" : "translate-x-0")} />
            </button>
          </div>
        </section>

        {/* quick settings */}
        <section aria-label="Quick Settings" className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
          <div className="divide-y divide-outline-variant">
            {SETTINGS.map((item) => (
              <a key={item.label} href="#" className="flex items-center justify-between px-5 py-4 transition-colors duration-150 hover:bg-surface-container-low">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-low text-primary">
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  </span>
                  <span className="font-body-md text-body-md text-on-surface">{item.label}</span>
                </div>
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">chevron_right</span>
              </a>
            ))}
          </div>
        </section>

        {/* sign out */}
        <LogoutButton className="flex w-full items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3.5 font-label-lg text-label-lg text-error transition-colors duration-200 hover:bg-error-container/40 active:scale-98">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>Sign Out</span>
        </LogoutButton>
      </main>
    </div>
  );
}
