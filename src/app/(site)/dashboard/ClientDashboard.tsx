"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AuthGate } from "@/components/AuthGate";
import VisitQr from "@/components/VisitQr";
import { ExerciseVisual } from "@/components/ExerciseVisual";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { DynamicTestimonialCarousel } from "@/components/DynamicComponents";
import { completeWorkoutItem, dataMode, getBookingsByClerkUserId, getBookingsByPhone, getCustomerWorkouts, type Booking, type CustomerWorkout } from "@/lib/api";
import { EVENTS, PRODUCTS, SERVICES, TRAINERS } from "@/lib/data";
import { cn } from "@/lib/utils";

/**
 * Demo fallback phone — used only in demo mode (NEXT_PUBLIC_DATA_MODE=demo)
 * when the signed-in user has no phone on their Clerk profile, so the
 * prototype has data to render. In http mode the dashboard shows empty states
 * until the customer links a phone.
 */
const DEMO_DEFAULT_PHONE = "+91 98240 11007";

const inr = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });

const fmtDate = (iso: string) => {
  const d = new Date(iso + "T00:00:00+05:30");
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

const fmtTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const svcName = (id: string) => SERVICES.find((s) => s.id === id)?.name ?? id;

const UPCOMING_STATUSES = ["new", "confirmed", "assigned", "arrived", "in_service"];
const DONE_STATUSES = ["completed", "departed"];

/** Eased count-up for numbers (compositor-free, rAF-based). */
function CountUp({ value, className }: { value: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const dur = 700;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{display}</span>;
}

export default function ClientDashboard({ user }: { user: { id: string; email: string | null; name: string; phone: string | null } }) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [workouts, setWorkouts] = useState<CustomerWorkout[]>([]);
  const [checkinBusy, setCheckinBusy] = useState<string | null>(null);
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const reduce = useReducedMotion();

  const [savedPhone, setSavedPhone] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try { return window.localStorage.getItem("jk-customer-phone"); } catch { return null; }
  });
  const [phoneInput, setPhoneInput] = useState("");

  // An explicitly linked booking number (saved on this device at checkout or
  // via the prompt below) wins over the Clerk profile phone — customers often
  // book with a different number than the one on their sign-in profile.
  const phone = savedPhone || user.phone || (dataMode() === "demo" ? DEMO_DEFAULT_PHONE : null);

  useEffect(() => {
    let mounted = true;
    getCustomerWorkouts()
      .then((w) => { if (mounted) setWorkouts(w); })
      .catch(() => { if (mounted) setWorkouts([]); });
    return () => { mounted = false; };
  }, []);

  const checkIn = async (itemId: string) => {
    setCheckinBusy(itemId);
    try {
      await completeWorkoutItem(itemId, "customer");
      const fresh = await getCustomerWorkouts().catch(() => []);
      setWorkouts(fresh);
    } catch {
      // keep current state; user can retry
    } finally {
      setCheckinBusy(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        // Bookings linked to this Clerk account (includes pre-sign-up guest
        // bookings linked after account creation).
        const clerkRows = user.id ? await getBookingsByClerkUserId(user.id).catch(() => [] as Booking[]) : [];
        // Bookings saved on this device by phone (guest bookings not yet linked,
        // or bookings made with a different number than the profile phone).
        const phoneRows = phone ? await getBookingsByPhone(phone).catch(() => [] as Booking[]) : [];
        // Merge, deduplicating by booking id (clerk-linked bookings take
        // precedence so phone-based duplicates don't shadow them).
        const byId = new Map<string, Booking>();
        for (const b of [...phoneRows, ...clerkRows]) byId.set(b.id, b);
        if (mounted) setBookings(Array.from(byId.values()));
      } catch {
        if (mounted) setBookings([]);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [phone, user.id]);

  const d = useMemo(() => {
    const list = bookings ?? [];
    const today = todayStr();

    const upcoming = list
      .filter((b) => UPCOMING_STATUSES.includes(b.status) && b.date >= today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

    const recent = list
      .filter((b) => DONE_STATUSES.includes(b.status))
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
      .slice(0, 3);

    const done = list.filter((b) => DONE_STATUSES.includes(b.status)).length;
    const total = list.filter((b) => b.status !== "cancelled").length;
    const progressPct = total > 0 ? Math.round((done / total) * 100) : 0;

    const pendingPaise = list
      .filter((b) => b.paymentStatus === "pending")
      .reduce((sum, b) => sum + (b.pricePaise - (b.discountPaise ?? 0)), 0);

    // Care team = trainers from this customer's bookings; fall back to top-rated roster.
    const team = (() => {
      const ids = [...new Set(list.map((b) => b.trainerId).filter(Boolean))] as string[];
      const fromBookings = ids
        .map((id) => TRAINERS.find((t) => t.id === id))
        .filter((t): t is (typeof TRAINERS)[number] => !!t);
      if (fromBookings.length > 0) return fromBookings.slice(0, 3);
      return [...TRAINERS]
        .filter((t) => !t.offDuty)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 2);
    })();

    const gear = (() => {
      const rec = PRODUCTS.filter((p) => p.category === "Recovery" || p.category === "Rehab").slice(0, 2);
      return rec.length > 0 ? rec : PRODUCTS.slice(0, 2);
    })();

    const event = [...EVENTS].sort((a, b) => a.date.localeCompare(b.date)).find((e) => e.date >= today) ?? EVENTS[0];

    const customerName = upcoming?.customerName ?? recent[0]?.customerName ?? user.name;

    return { upcoming, recent, done, total, progressPct, pendingPaise, team, gear, event, customerName, today };
  }, [bookings, user.name]);

  if (bookings === null) {
    return (
      <AuthGate requiredRole="customer">
        <div className="mx-auto w-full max-w-7xl space-y-6 px-6 py-10">
          <div className="space-y-3">
            <div className="shimmer h-4 w-40 rounded-full" />
            <div className="shimmer h-9 w-64 max-w-full rounded-lg" />
          </div>
          <div className="shimmer h-56 rounded-xl" />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="shimmer h-32 rounded-xl" />
            <div className="shimmer h-32 rounded-xl" />
            <div className="shimmer h-32 rounded-xl" />
          </div>
        </div>
      </AuthGate>
    );
  }

  const { upcoming, recent, done, total, progressPct, pendingPaise, team, gear, event, customerName } = d;
  const historyHref = `/my-bookings?phone=${encodeURIComponent(phone ?? "")}`;
  const isDemo = dataMode() === "demo";

  return (
    <AuthGate requiredRole="customer">
      <div className="mx-auto w-full max-w-7xl px-6 py-10">
        {/* demo note (demo mode only) */}
        {isDemo && (
          <p className="mb-6 rounded-lg bg-surface-container-low px-4 py-2 font-body-sm text-body-sm text-on-surface-variant">
            Demo preview · showing bookings for <span className="font-semibold text-on-surface">{phone}</span>
          </p>
        )}

        <div className="space-y-8">
          {/* Link booking phone (no phone on profile, or none of the bookings
              found for the current number — booked with a different number) */}
      {(!phone || bookings.length === 0) && dataMode() === "http" && (
        <section className="rounded-xl border border-primary/30 bg-primary-fixed/40 p-5">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Link your booking number</h2>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            Not seeing your session? Enter the mobile number you booked with to see your sessions, arrival QR code and history on this device.
          </p>
          <form
            className="mt-3 flex max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const d = phoneInput.replace(/\D/g, "").slice(-10);
              if (d.length !== 10) return;
              try { window.localStorage.setItem("jk-customer-phone", d); } catch { /* ignore */ }
              setSavedPhone(d);
            }}
          >
            <input
              inputMode="tel"
              aria-label="Booking mobile number"
              placeholder="98XXX XXXXX"
              className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
            />
            <button type="submit" className="shrink-0 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
              Show my sessions
            </button>
          </form>
        </section>
      )}

      {/* 1. Welcome header */}
          <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 font-label-sm text-label-sm text-on-surface-variant">
                <span className="material-symbols-outlined text-base text-primary">location_on</span>
                <span>Rourkela · {upcoming?.area ?? "Your neighbourhood"}</span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-on-surface">Welcome back, {customerName.split(" ")[0]}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-surface-container-low px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low/80"
              >
                <span className="material-symbols-outlined text-lg">home</span>
                <span>Home</span>
              </Link>
              <Link
                href="/book"
                className="inline-flex items-center gap-2 rounded-full bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary"
              >
                <span className="material-symbols-outlined text-lg">add_circle</span>
                <span>Book New Session</span>
              </Link>
              <Link
                href={historyHref}
                className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-lg text-primary">my_location</span>
                <span>Track Active Visit</span>
              </Link>
            </div>
          </section>

          {/* 2. Next upcoming session (hero card) */}
          <section aria-labelledby="upcoming-session-heading">
            {upcoming ? (
              <div className="grid grid-cols-1 items-center gap-8 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 md:p-8 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      {upcoming.status === "confirmed" || upcoming.status === "assigned" ? "Confirmed" : "In progress"} · {upcoming.mode === "home" ? "Home Visit" : upcoming.mode === "centre" ? "At JK Centre" : "Hospital Visit"}
                    </span>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">Next Upcoming Session</span>
                  </div>
                  <div className="space-y-1.5">
                    <h2 className="font-headline-md text-headline-md text-on-surface" id="upcoming-session-heading">
                      {svcName(upcoming.serviceId)}
                    </h2>
                    {upcoming.trainerId && (
                      <p className="font-body-md text-body-md text-on-surface-variant">
                        with <span className="font-semibold text-on-surface">{TRAINERS.find((t) => t.id === upcoming.trainerId)?.name ?? "Your therapist"}</span>
                        <span className="ml-1 inline-flex items-center gap-1 font-label-sm text-label-sm text-primary">
                          <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                          ID-Verified
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-6 pt-1 text-on-surface">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">schedule</span>
                      <span className="font-body-md text-body-md tabular-nums">
                        {upcoming.date === d.today ? "Today" : fmtDate(upcoming.date)}, {fmtTime(upcoming.time)} –{" "}
                        {fmtTime(
                          (() => {
                            const [h, m] = upcoming.time.split(":").map(Number);
                            const end = new Date();
                            end.setHours(h, m + upcoming.durationMin);
                            return `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`;
                          })()
                        )}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-primary">home_pin</span>
                      <span className="font-body-md text-body-md">{upcoming.area}, Rourkela</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <Link
                      href={historyHref}
                      className="inline-flex items-center justify-center rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary"
                    >
                      View Booking Details
                    </Link>
                    <Link
                      href="/book"
                      className="inline-flex items-center justify-center rounded-lg border border-outline-variant bg-transparent px-5 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low"
                    >
                      Reschedule
                    </Link>
                  </div>
                </div>

                {(upcoming.visitToken || upcoming.otp || upcoming.endOtp) && (
                  <div className="lg:col-span-5">
                    <div className="space-y-3 rounded-xl border border-outline-variant bg-surface-container-low p-6">
                      <div className="flex items-center justify-between">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">Arrival Verification</span>
                        <span className="material-symbols-outlined text-primary">shield_person</span>
                      </div>
                      {upcoming.visitToken && (
                        <div className="text-center">
                          <div className="mx-auto w-fit rounded-xl border border-outline-variant bg-white p-3">
                            <VisitQr value={upcoming.visitToken} size={150} />
                          </div>
                          <p className="mt-2 font-label-lg text-label-lg text-on-surface">Show this QR to your trainer</p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">Trainer scans it at arrival — the session starts automatically.</p>
                        </div>
                      )}
                      {upcoming.status === "in_service" && upcoming.endOtp && (
                        <div className="flex items-center justify-between rounded-lg border border-primary-container/50 bg-primary-fixed/30 px-5 py-4">
                          <span className="font-label-lg text-label-lg text-on-surface-variant">Session End OTP:</span>
                          <motion.span className="font-price-tabular text-price-tabular tracking-widest text-primary tabular-nums">
                            {upcoming.endOtp.split("").join(" ")}
                          </motion.span>
                        </div>
                      )}
                      {upcoming.otp && upcoming.status !== "in_service" && (
                        <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-4">
                          <span className="font-label-lg text-label-lg text-on-surface-variant">Arrival OTP:</span>
                          <motion.span
                            className="font-price-tabular text-price-tabular tracking-widest text-primary tabular-nums"
                            initial={{ opacity: 0, scale: reduce ? 1 : 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.25, duration: 0.55, delay: 0.15 }}
                          >
                            {upcoming.otp}
                          </motion.span>
                        </div>
                      )}
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {upcoming.status === "in_service"
                          ? "Your session is live — share this end code only when the session is truly finished. Open the booking to report a problem if the trainer leaves early."
                          : "Share this code with your therapist at your door to begin the session."}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
                <p className="text-4xl">📅</p>
                <h2 className="mt-3 font-headline-md text-headline-md text-on-surface">No upcoming session</h2>
                <p className="mx-auto mt-2 max-w-sm font-body-md text-body-md text-on-surface-variant">
                  You don&apos;t have any confirmed sessions. Book one and it will appear here.
                </p>
                <ArrowFillButton btnText="Book a session" href="/book" size="md" className="mt-6" />
              </div>
            )}
          </section>

          {/* 3. Quick stats row */}
          <section aria-label="Recovery Summary" className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label-lg text-label-lg">Completed Sessions</span>
                <span className="material-symbols-outlined text-primary">check_circle</span>
              </div>
              <CountUp value={done} className="font-headline-lg text-headline-lg tabular-nums text-on-surface" />
              <p className="font-body-sm text-body-sm text-primary">{done >= 3 ? "Steady recovery streak" : done > 0 ? "Great start — keep going" : "No completed sessions yet"}</p>
            </div>

            <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label-lg text-label-lg">Recovery Progress</span>
                <span className="material-symbols-outlined text-primary">physical_therapy</span>
              </div>
              <p className="pt-1 font-headline-sm text-headline-sm text-on-surface">
                {done} of {total} sessions completed
              </p>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-container">
                <div className="h-full rounded-full bg-primary-container" style={{ width: `${progressPct}%` }} />
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span className="font-label-lg text-label-lg">Pending Payments</span>
                <span className="material-symbols-outlined text-primary">account_balance_wallet</span>
              </div>
              <p className="font-headline-lg text-headline-lg tabular-nums text-on-surface">{inr(pendingPaise)}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{pendingPaise === 0 ? "All settled via UPI" : "Due after your next session"}</p>
            </div>
          </section>

          {/* 3b. Workout routine (dual check-in) */}
      {(() => {
        const todayWorkout = workouts.find((w) => w.scheduledDate === todayStr() && w.items.some((i) => !i.customerDoneAt)) ?? workouts.find((w) => w.items.some((i) => !i.customerDoneAt));
        if (!todayWorkout) return null;
        return (
          <section aria-label="Today's Routine" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-label-sm text-label-sm font-semibold uppercase tracking-[0.14em] text-primary">Your routine</p>
                <h2 className="mt-1 font-headline-md text-headline-md text-on-surface">{todayWorkout.title}</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {todayWorkout.service} · {todayWorkout.scheduledDate ? fmtDate(todayWorkout.scheduledDate) : todayWorkout.date} · Form score {todayWorkout.score.formScore}/100
                </p>
              </div>
              <a href={`/api/customer/reports/booking/${encodeURIComponent(todayWorkout.bookingId)}/pdf`} className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container-low">
                <span className="material-symbols-outlined text-[16px]">download</span>Session PDF
              </a>
            </div>
            <div className="space-y-2.5">
              {todayWorkout.items.map((i, idx) => (
                <div key={i.id} className={cn("flex items-center gap-3 rounded-xl border p-4", i.customerDoneAt ? "border-primary/30 bg-primary-fixed/40" : "border-outline-variant bg-surface-container-lowest")}>
                  <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-label-sm text-label-sm", i.customerDoneAt ? "bg-primary-container text-on-primary" : "bg-surface-container text-on-surface-variant")}>
                    {i.customerDoneAt ? "✓" : idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <ExerciseVisual
                      mediaUrl={i.mediaUrl}
                      category={i.category}
                      name={i.name}
                      subcategory={i.subcategory}
                      cues={i.cues}
                      expandable
                      imgClassName="h-28"
                      className="mb-2 max-w-[240px]"
                    />
                    <p className="font-label-lg text-label-lg text-on-surface">{i.name}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {[i.sets ? `${i.sets} sets` : null, i.reps ? `${i.reps} reps` : null, i.durationSec ? `${i.durationSec}s` : null].filter(Boolean).join(" · ") || i.category}
                      {i.cues ? ` · ${i.cues}` : ""}
                    </p>
                    <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                      You: {i.customerDoneAt ? "done ✓" : "pending"} · Trainer: {i.trainerDoneAt ? "done ✓" : "pending"} · {i.status === "dual_verified" ? "Dual-verified" : ""}
                    </p>
                  </div>
                  {!i.customerDoneAt && (
                    <button
                      disabled={checkinBusy === i.id}
                      onClick={() => void checkIn(i.id)}
                      className="shrink-0 rounded-lg bg-primary-container px-3 py-2 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary disabled:opacity-50"
                    >
                      {checkinBusy === i.id ? "Saving…" : "Check in"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      {/* 3c. Workout history + progress reports */}
      {workouts.length > 0 && (
        <section aria-label="Workout History" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-headline-md text-headline-md text-on-surface">Workout history</h2>
            <div className="flex gap-2">
              <a href="/api/customer/reports/summary?days=7" className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container-low">
                <span className="material-symbols-outlined text-[16px]">download</span>Weekly PDF
              </a>
              <a href="/api/customer/reports/summary?days=30" className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container-low">
                <span className="material-symbols-outlined text-[16px]">download</span>Monthly PDF
              </a>
            </div>
          </div>
          <div className="divide-y divide-outline-variant rounded-xl border border-outline-variant bg-surface-container-lowest">
            {workouts.slice(0, 8).map((w) => (
              <div key={w.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-label-lg text-label-lg text-on-surface">{w.service} <span className="font-normal text-on-surface-variant">· {w.title}</span></p>
                  <p className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">
                    {fmtDate(w.scheduledDate ?? w.date)} · {w.score.dualDone}/{w.score.total} dual-verified · {w.errors.length} form error{w.errors.length === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-on-primary-fixed-variant">Form {w.score.formScore}/100</span>
                <a href={`/api/customer/reports/booking/${encodeURIComponent(w.bookingId)}/pdf`} className="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary hover:underline">
                  <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>PDF
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Two-column main content */}
          <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left: recent sessions & recovery notes */}
            <div className="space-y-5 lg:col-span-8">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-md text-headline-md text-on-surface">Recent Sessions &amp; Recovery Notes</h2>
                <Link href={historyHref} className="font-label-lg text-label-lg text-primary hover:underline">View all history</Link>
              </div>

              {recent.length === 0 ? (
                <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
                  <p className="text-3xl">🧘</p>
                  <p className="mt-2 font-body-md text-body-md text-on-surface-variant">Completed sessions and physio notes will appear here.</p>
                  <ArrowFillButton btnText="Book first session" href="/book" size="sm" className="mt-4" />
                </div>
              ) : (
                <div className="space-y-4">
                  {recent.map((b, i) => {
                    const noteId = `notes-${b.id}`;
                    const open = openNotes[noteId] ?? i === 0;
                    const trainer = b.trainerId ? TRAINERS.find((t) => t.id === b.trainerId) : undefined;
                    return (
                      <article key={b.id} className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div>
                            <h3 className="font-headline-sm text-headline-sm text-on-surface">{svcName(b.serviceId)}</h3>
                            <p className="font-body-sm text-body-sm text-on-surface-variant">
                              {trainer?.name ?? b.customerName} · <span className="tabular-nums">{fmtDate(b.date)}, {fmtTime(b.time)}</span>
                            </p>
                          </div>
                          <span className="inline-flex items-center self-start rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 font-label-sm text-label-sm tabular-nums text-on-surface sm:self-auto">
                            {b.status === "completed" || b.status === "departed" ? "Completed" : b.status} · {" "}
                            {b.paymentStatus === "paid" ? `Paid ${inr(b.pricePaise - (b.discountPaise ?? 0))}` : "Payment due"}
                          </span>
                        </div>

                        {b.report?.notes && (
                          <div className="space-y-1.5 rounded-lg bg-surface-container-low p-4">
                            <div className="flex items-center justify-between">
                              <span className="font-label-sm text-label-sm text-primary">Physio Notes</span>
                              <button
                                className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary"
                                type="button"
                                onClick={() => setOpenNotes((prev) => ({ ...prev, [noteId]: !open }))}
                              >
                                {open ? "Hide notes" : "Show notes"}
                              </button>
                            </div>
                            <p className={cn("font-body-sm text-body-sm text-on-surface", !open && "hidden")}>{b.report.notes}</p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <Link href={historyHref} className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant px-4 py-2 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low">
                            <span className="material-symbols-outlined text-base">description</span>
                            <span>View Report</span>
                          </Link>
                          <ArrowFillButton btnText="Book Again" href="/book" size="sm" />
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right sidebar */}
            <aside className="space-y-6 lg:col-span-4">
              {/* Your care team */}
              <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Your Care Team</h3>
                <div className="divide-y divide-outline-variant">
                  {team.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant font-label-sm text-label-sm text-on-primary"
                          style={{ backgroundColor: t.color }}
                        >
                          {initialsOf(t.name)}
                        </span>
                        <div>
                          <p className="font-label-lg text-label-lg text-on-surface">{t.name}</p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">{t.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <a aria-label={`Message ${t.name}`} href="/contact" className="rounded-lg border border-outline-variant p-2 text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary">
                          <span className="material-symbols-outlined text-lg">chat</span>
                        </a>
                        <Link href="/book" className="rounded-lg bg-surface-container-low px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-primary-fixed">
                          Rebook
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended recovery gear */}
              <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Recommended Recovery Gear</h3>
                <div className="space-y-3">
                  {gear.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low p-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg border border-outline-variant text-2xl" style={{ backgroundColor: p.tint }}>
                          {p.emoji}
                        </span>
                        <div>
                          <p className="font-label-lg text-label-lg text-on-surface">{p.name}</p>
                          <p className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">{inr(p.price * 100)}</p>
                        </div>
                      </div>
                      <Link href="/store" className="font-label-sm text-label-sm text-primary hover:underline">View in Store</Link>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming community event */}
              {event && (
                <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">
                      Community Event
                    </span>
                    <span className="font-label-sm text-label-sm tabular-nums text-on-surface-variant">{fmtDate(event.date)}</span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{event.name}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {event.description}
                    </p>
                  </div>
                  <ArrowFillButton btnText="Reserve Spot" href="/events" size="sm" className="w-full justify-center" />
                </div>
              )}

              {/* Customer testimonials */}
              <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">What our customers say</h3>
                <DynamicTestimonialCarousel className="mt-4" />
              </div>
            </aside>
          </section>
        </div>
      </div>
    </AuthGate>
  );
}
