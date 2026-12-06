"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, toast } from "@/components/ui";
import VisitQr from "@/components/VisitQr";
import { dataMode, getBookingsByPhone } from "@/lib/api";
import type { Booking } from "@/lib/api";
import { MODE_LABEL } from "@/lib/data";
import { getTrainer, serviceOf } from "@/lib/store";
import { ago, cn, fmtDate, fmtSlot, fmtTime, inr, whatsappLink } from "@/lib/utils";

const digits = (p: string) => p.replace(/\D/g, "").slice(-10);

const STEP_META = [
  { label: "Request received", icon: "schedule" },
  { label: "Awaiting confirmation", icon: "chat" },
  { label: "Trainer assigned", icon: "person_check" },
  { label: "OTP verified", icon: "shield" },
  { label: "In progress", icon: "healing" },
  { label: "Completed", icon: "task_alt" },
];

function progressOf(status: Booking["status"]): { done: number; current: number } {
  switch (status) {
    case "new": return { done: 1, current: 1 };
    case "confirmed": return { done: 2, current: 2 };
    case "assigned": return { done: 3, current: 3 };
    case "arrived":
    case "in_service": return { done: 4, current: 4 };
    case "completed":
    case "departed": return { done: 6, current: -1 };
    default: return { done: 0, current: -1 }; // cancelled
  }
}

function stepTime(b: Booking, i: number): string | undefined {
  for (const e of b.timeline) {
    const l = e.label.toLowerCase();
    const hit =
      (i === 0 && /request|received|enquiry/.test(l)) ||
      (i === 1 && /confirm/.test(l)) ||
      (i === 2 && /assign/.test(l)) ||
      (i === 3 && /arriv|otp/.test(l)) ||
      (i === 4 && /start/.test(l)) ||
      (i === 5 && /complet|depart/.test(l));
    if (hit) return fmtTime(new Date(e.at).getTime());
  }
  return undefined;
}

function fmtEnd(t: string, mins: number) {
  const [h, m] = t.split(":").map(Number);
  const total = h * 60 + m + mins;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  const ap = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${ap}`;
}

function StatusPill({ status }: { status: Booking["status"] }) {
  const P: Record<Booking["status"], { label: string; cls: string; icon?: string }> = {
    new: { label: "Awaiting confirmation", cls: "bg-tertiary-fixed text-on-tertiary-fixed-variant", icon: "schedule" },
    confirmed: { label: "Confirmed", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "verified_user" },
    assigned: { label: "Trainer assigned", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "verified_user" },
    arrived: { label: "OTP verified", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "verified_user" },
    in_service: { label: "In progress", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "healing" },
    completed: { label: "Completed", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "check" },
    departed: { label: "Completed", cls: "bg-primary-fixed text-on-primary-fixed-variant", icon: "check" },
    cancelled: { label: "Cancelled", cls: "bg-error-container text-on-error-container", icon: "close" },
  };
  const m = P[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label-sm text-label-sm", m.cls)}>
      {m.icon && (
        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>{m.icon}</span>
      )}
      {m.label}
      {status === "in_service" && <span className="live-dot" />}
    </span>
  );
}

const OUTLINE_BTN =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors duration-200 active:scale-[0.98]";
const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg transition-all duration-200 active:scale-[0.98]";

function BookingCard({ b }: { b: Booking }) {
  const sv = serviceOf(b.serviceId);
  const tr = getTrainer(b.trainerId);
  const prog = progressOf(b.status);
  const canReview = (b.status === "departed" || b.status === "completed") && !b.review;
  const lastAt = b.timeline[b.timeline.length - 1]?.at;
  const showOtp = b.otp && ["assigned", "arrived", "in_service"].includes(b.status);

  const desc = (i: number) => {
    switch (i) {
      case 0: return `Booking details logged for ${b.area}, Rourkela`;
      case 1: return "Slot availability & home-visit route verified";
      case 2: return tr ? `${tr.name} is scheduled to arrive at ${fmtSlot(b.time)}` : "Best-matched verified trainer being assigned";
      case 3: return "Share your 4-digit arrival OTP at the door";
      case 4: return `${sv.duration}-min guided session · timer running`;
      default: return "Session notes & recovery plan shared";
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm tabular-nums text-on-surface">
            #{b.bookingNo.replace("JK-", "")}
          </span>
          <StatusPill status={b.status} />
        </div>
        <h1 className="mb-2 font-headline-lg text-headline-lg text-on-surface">{sv.emoji} {sv.name} ({sv.duration} min)</h1>
        <p className="flex flex-wrap items-center gap-2 font-body-lg text-body-lg text-on-surface-variant">
          <span className="material-symbols-outlined text-[20px] text-primary">calendar_today</span>
          <span>{fmtDate(b.date)} · {fmtSlot(b.time)} – {fmtEnd(b.time, sv.duration)} · {MODE_LABEL[b.mode]} · {b.area}</span>
        </p>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          {/* Live status timeline */}
          <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Live Status</h2>
              <span className="font-label-sm text-label-sm text-on-surface-variant">Updated {lastAt ? ago(new Date(lastAt).getTime(), Date.now()) : "just now"}</span>
            </div>
            <ol className="relative space-y-6">
              {STEP_META.map((s, i) => {
                const done = i < prog.done;
                const current = i === prog.current;
                const t = (done || current) ? stepTime(b, i) : undefined;
                return (
                  <li key={s.label} className={cn("relative flex items-start gap-4", !done && !current && "opacity-60")}>
                    {i < STEP_META.length - 1 && (
                      <div aria-hidden="true" className={cn("absolute left-3.5 top-8 bottom-[-24px] w-0.5", done || current ? "bg-primary" : "bg-outline-variant")} />
                    )}
                    <div
                      className={cn(
                        "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
                        done ? "bg-primary text-on-primary" : current ? "bg-primary-fixed text-on-primary-fixed-variant ring-4 ring-primary-fixed/50" : "border border-outline-variant bg-surface-container text-on-surface-variant",
                      )}
                    >
                      {done ? (
                        <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
                      ) : (
                        <span className="material-symbols-outlined text-[16px]">{s.icon}</span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div>
                        {current ? (
                          <div className="flex items-center gap-2">
                            <p className="font-label-lg text-label-lg text-primary">{s.label}</p>
                            <span className="inline-flex items-center rounded-full bg-primary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">Current</span>
                          </div>
                        ) : (
                          <p className="font-label-lg text-label-lg text-on-surface">{s.label}</p>
                        )}
                        <p className="font-body-sm text-body-sm text-on-surface-variant">{desc(i)}</p>
                      </div>
                      {t && (
                        <span className={cn("font-body-sm text-body-sm tabular-nums", current ? "font-semibold text-primary" : "text-on-surface-variant")}>{t}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Assigned professional */}
          <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            {tr ? (
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <Avatar name={tr.name} color={tr.color} size={64} />
                  <div>
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <h2 className="font-headline-sm text-headline-sm text-on-surface">{tr.name}</h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed px-2.5 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">
                        <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                        <span>ID-verified</span>
                      </span>
                    </div>
                    <p className="mb-2 font-body-md text-body-md text-on-surface-variant">{tr.role}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {tr.exp} yrs exp · {tr.languages.join(", ")} · <span className="font-semibold text-tertiary">★ {tr.rating}</span> ({tr.reviews}+ visits)
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <a className={OUTLINE_BTN} href={`tel:${tr.phone.replace(/\s/g, "")}`}>
                    <span className="material-symbols-outlined text-[18px]">call</span>
                    <span>Call</span>
                  </a>
                  <a className={OUTLINE_BTN} href={whatsappLink(tr.phone, `Hi ${tr.name}, I have a booking with JK Sports & Wellness.`)} target="_blank" rel="noreferrer">
                    <span className="material-symbols-outlined text-[18px]">chat</span>
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-outline-variant p-4 font-body-sm text-body-sm text-on-surface-variant">
                Trainer will be assigned after the owner confirms.
              </div>
            )}
          </section>
        </div>

        {/* Right column */}
        <aside className="flex flex-col gap-6 lg:col-span-4">
          {/* Arrival QR */}
          {b.visitToken && ["new", "confirmed", "assigned"].includes(b.status) && (
            <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Show this QR to your trainer</h2>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">The trainer scans it when they arrive — the session timer starts automatically.</p>
              <div className="mx-auto mt-4 w-fit rounded-xl border border-outline-variant bg-white p-3">
                <VisitQr value={b.visitToken} size={160} />
              </div>
            </section>
          )}

          {/* Arrival OTP */}
          {showOtp ? (
            <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>shield</span>
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Arrival OTP</h2>
              </div>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                {tr ? `You'll receive a 4-digit arrival OTP — share it only when ${tr.name} reaches your door.` : "You'll receive a 4-digit arrival OTP — share it only when the trainer reaches your door."}
              </p>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low p-4">
                <div>
                  <span className="mb-0.5 block font-label-sm text-label-sm text-on-surface-variant">Code:</span>
                  <span className="font-price-tabular text-price-tabular tracking-widest tabular-nums text-on-surface">{b.otp ? b.otp.split("").join(" ") : "— — — —"}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label-sm text-label-sm text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Valid for arrival
                </span>
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-6">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Arrival OTP</h2>
              <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">OTP will be shared closer to your slot time.</p>
            </section>
          )}

          {/* Visit & price summary */}
          <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Visit &amp; Price Summary</h2>
              <span className="inline-flex items-center rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm text-primary">
                {b.paymentStatus === "paid" ? `Online Paid (${b.paymentMethod === "online" ? "UPI" : b.paymentMethod.toUpperCase()})` : "Pay after service"}
              </span>
            </div>
            <div className="mb-4 border-b border-outline-variant pb-4">
              <p className="mb-1 font-label-sm text-label-sm text-on-surface-variant">Place</p>
              <p className="flex items-start gap-2 font-body-md text-body-md text-on-surface">
                <span className="material-symbols-outlined mt-0.5 shrink-0 text-[18px] text-primary">location_on</span>
                <span>{MODE_LABEL[b.mode]} · {b.area}{b.address ? ` · ${b.address}` : ""}</span>
              </p>
            </div>
            <dl className="space-y-3 font-body-md text-body-md">
              <div className="flex items-center justify-between">
                <dt className="text-on-surface-variant">Session fee</dt>
                <dd className="tabular-nums text-on-surface">{inr(b.pricePaise / 100)}</dd>
              </div>
              {b.discountPaise > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-primary">Discount {b.couponCode ? `(${b.couponCode})` : ""}</dt>
                  <dd className="tabular-nums text-primary">− {inr(b.discountPaise / 100)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-outline-variant pt-3">
                <dt className="font-label-lg text-label-lg text-on-surface">Total</dt>
                <dd className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{inr((b.pricePaise - b.discountPaise) / 100)}</dd>
              </div>
            </dl>
          </section>

          {/* Actions */}
          <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div className="flex flex-col gap-3">
              <button type="button" className={OUTLINE_BTN + " w-full"} onClick={() => toast("Reschedule request sent — we'll confirm on WhatsApp shortly.")}>
                <span className="material-symbols-outlined text-[18px]">event_repeat</span>
                <span>Reschedule</span>
              </button>
              <button
                type="button"
                className="inline-flex w-full items-center justify-center rounded-lg px-4 py-2 font-label-lg text-label-lg text-error transition-colors duration-200 hover:bg-error-container/40 active:scale-[0.98]"
                onClick={() => toast("Cancel request sent — our team will confirm on WhatsApp.")}
              >
                Cancel booking
              </button>
              {canReview && (
                <Link href={`/review/${b.bookingNo}`} className={PRIMARY_BTN + " w-full"}>
                  Rate your experience
                </Link>
              )}
              {b.status === "departed" && (
                <Link href={`/review/${b.bookingNo}?tab=complaint`} className={OUTLINE_BTN + " w-full"}>
                  Report a problem
                </Link>
              )}
              <Link
                href={`/book?service=${b.serviceId}&name=${encodeURIComponent(b.customerName)}&phone=${encodeURIComponent(b.customerPhone.replace("+91 ", ""))}`}
                className={OUTLINE_BTN + " w-full"}
              >
                Rebook
              </Link>
            </div>
            <p className="mt-3 text-center font-body-sm text-body-sm text-on-surface-variant">Free rescheduling up to 2 hours before your slot.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function MyBookings() {
  const sp = useSearchParams();
  const [phone, setPhone] = useState(sp.get("phone") ?? "");
  const [query, setQuery] = useState(sp.get("phone") ?? "");
  const [list, setList] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (digits(query).length === 10) {
      setLoading(true);
      setSearched(true);
      getBookingsByPhone(query)
        .then(setList)
        .catch(() => setList([]))
        .finally(() => setLoading(false));
    } else {
      setList([]);
      setSearched(false);
    }
  }, [query]);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <h1 className="font-headline-lg text-headline-lg text-on-surface">Track my booking</h1>
      <p className="mt-1 font-body-lg text-body-lg text-on-surface-variant">Enter the mobile number you booked with to see status, trainer details and your OTP.</p>

      <div className="mt-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex flex-1">
            <span className="flex items-center rounded-l-lg border border-r-0 border-outline-variant bg-surface-container-low px-3 font-body-sm text-body-sm text-on-surface-variant">+91</span>
            <input className="input rounded-l-none" type="tel" inputMode="numeric" autoComplete="tel" aria-label="Mobile number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number" />
          </div>
          <button type="button" className={PRIMARY_BTN} onClick={() => setQuery(phone)}>Find bookings</button>
        </div>
        {dataMode() === "demo" && (
          <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
            Demo shortcuts:&nbsp;
            {[["Sneha", "98240 11001"], ["Pooja (active)", "98240 11007"], ["Rina (live session)", "98240 11005"]].map(([n, p]) => (
              <button key={p} type="button" className="mr-2 rounded-full bg-surface-container-low px-2.5 py-1 font-medium text-on-surface-variant hover:bg-surface-container transition-colors" onClick={() => { setPhone(p); setQuery(p); }}>{n}</button>
            ))}
          </p>
        )}
      </div>

      <div className="mt-10 space-y-10">
        {loading && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-md text-body-md text-on-surface-variant">Loading bookings…</p>}
        {!loading && searched && list.length === 0 && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-md text-body-md text-on-surface-variant">No bookings found for this number.</p>}
        {list.map((b) => <BookingCard key={b.id} b={b} />)}
      </div>
    </div>
  );
}
