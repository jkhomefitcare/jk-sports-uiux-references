"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { Fragment, useMemo, useState } from "react";
import RazorpayModal from "@/components/RazorpayModal";
import { WhatsAppBubble, toast } from "@/components/ui";
import { createBooking, verifyPayment } from "@/lib/api";
import type { Booking } from "@/lib/api";
import { AREAS, COUPONS, MODE_LABEL, Mode, PAIN_AREAS, TIME_SLOTS, type Service } from "@/lib/data";
import { useNow } from "@/lib/store";
import { addDays, cn, fmtDate, fmtSlot, inr, ymd } from "@/lib/utils";
import { TERMS_VERSION, PRIVACY_VERSION } from "@/lib/legal";

const STEPS = ["Service", "Place", "Time", "Details", "Confirm"];
const TITLES = ["What do you need?", "Where should we come?", "Select a date & time", "Your details", "Review & confirm"];

const PRIMARY_BTN =
  "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-lg text-label-lg active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed";
const GHOST_BTN =
  "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed";

export default function BookingWizard({ initialServices }: { initialServices?: Service[] }) {
  const sp = useSearchParams();
  const now = useNow(60000);
  // Admin-controlled DB catalogue (server-fetched) is the only source:
  // services switched OFF in admin are not bookable and must not reappear.
  const catalog = initialServices ?? [];
  const initialService = catalog.find((s) => s.id === sp.get("service"));

  const [step, setStep] = useState(initialService ? 1 : 0);
  const [serviceId, setServiceId] = useState(initialService?.id ?? "");
  const [mode, setMode] = useState<Mode | "">(initialService?.modes[0] ?? "");
  const [sameDay, setSameDay] = useState(sp.get("same") === "1");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [pref, setPref] = useState<"any" | "male" | "female">("any");
  const [name, setName] = useState(sp.get("name") ?? "");
  const [phone, setPhone] = useState(sp.get("phone") ?? "");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [area, setArea] = useState("");
  const [notes, setNotes] = useState("");
  const [pain, setPain] = useState<string[]>([]);
  const [coupon, setCoupon] = useState("");
  const [applied, setApplied] = useState("");
  const [payOnline, setPayOnline] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [pendingOnline, setPendingOnline] = useState<{ booking: Booking; orderId: string; keyId: string } | null>(null);
  const [rzp, setRzp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Booking | null>(null);

  /** Anonymous guest id for this device. Generated once per booking session
   *  and stored in localStorage so the same device can later link the booking
   *  to a new Clerk account after sign-up. */
  const [guestId] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      const existing = window.localStorage.getItem("jk-guest-id");
      if (existing) return existing;
      const id = "guest_" + crypto.randomUUID();
      window.localStorage.setItem("jk-guest-id", id);
      return id;
    } catch {
      return "guest_" + crypto.randomUUID();
    }
  });

  const service = catalog.find((s) => s.id === serviceId);
  const discount = service && applied ? Math.round(service.price * COUPONS[applied]) : 0;
  const total = service ? service.price - discount : 0;

  const days = useMemo(() => (now ? Array.from({ length: 7 }, (_, i) => addDays(new Date(now), i)) : []), [now]);
  const todayStr = now ? ymd(new Date(now)) : "";
  const effectiveDate = sameDay ? todayStr : date;

  const slots = useMemo(() => {
    if (!now || !effectiveDate) return [];
    const isToday = effectiveDate === todayStr;
    const hour = new Date(now).getHours();
    const dayIdx = Math.max(0, days.findIndex((d) => ymd(d) === effectiveDate));
    return TIME_SLOTS.map((t, i) => {
      const h = parseInt(t.split(":")[0], 10);
      const past = isToday && h <= hour + 1;
      const full = (dayIdx * 3 + i * 5) % 7 === 0;
      return { t, disabled: past || full, full, past };
    });
  }, [now, effectiveDate, todayStr, days]);
  const earliest = slots.find((s) => !s.disabled)?.t;

  const phoneOk = /^\d{10}$/.test(phone.replace(/\D/g, "").slice(-10)) && phone.replace(/\D/g, "").length >= 10;
  const canNext =
    (step === 0 && !!service) ||
    (step === 1 && !!mode && !!area && (mode === "centre" || address.trim().length > 4)) ||
    (step === 2 && !!effectiveDate && !!time) ||
    (step === 3 && name.trim().length > 1 && phoneOk) ||
    step === 4;

  const submit = async (paid: boolean) => {
    if (!service || !mode || submitting) return;
    setSubmitting(true);
    try {
      const { booking, razorpayOrderId, keyId } = await createBooking({
        serviceSlug: service.id, mode, date: effectiveDate, time, sameDay, therapistPref: pref,
        name: name.trim(), phone, address: address.trim(), area, email,
        notes: notes || undefined, painAreas: pain.length ? pain : undefined, coupon: applied || undefined, payOnline: paid,
        acceptedTerms: acceptedTerms as true, termsVersion: TERMS_VERSION,
        guestId,
      });
      posthog.capture("booking_created", {
        service_id: service.id,
        mode,
        area,
        same_day: sameDay,
        pay_online: paid,
        coupon_code: applied || undefined,
        amount_inr: total,
      });
      // Remember the booking number on this device so the dashboard and
      // My Bookings find this session without re-typing the phone.
      try {
        const bookPhone = booking.customerPhone.replace(/\D/g, "").slice(-10);
        if (bookPhone.length === 10) window.localStorage.setItem("jk-customer-phone", bookPhone);
      } catch { /* storage unavailable */ }
      if (paid && razorpayOrderId && keyId) {
        // Real gateway: stash booking + order, open checkout.
        setPendingOnline({ booking, orderId: razorpayOrderId, keyId });
        setRzp(true);
        return;
      }
      setDone(booking);
      setStep(5);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not place booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const applyCoupon = () => {
    const c = coupon.trim().toUpperCase();
    if (COUPONS[c]) {
      setApplied(c);
      posthog.capture("coupon_applied", { coupon_code: c, service_id: serviceId || undefined });
      toast("Coupon applied — 10% off");
    } else toast("Invalid coupon code");
  };

  const forwardLabel = step < 4 ? `Continue to ${STEPS[step + 1]} →` : submitting ? "Placing booking…" : payOnline ? `Pay ${inr(total)} & request` : "Confirm booking";
  const forwardClick = () => {
    if (step < 4) setStep(step + 1);
    else if (payOnline) void submit(true);
    else submit(false);
  };

  /* ---------- Monthly calendar (current month, next-7-days availability) ---------- */
  const cal = useMemo(() => {
    if (!now) return { cells: [] as ({ k: string; d: number } | null)[], label: "" };
    const base = new Date(now);
    const y = base.getFullYear();
    const m = base.getMonth();
    const lead = new Date(y, m, 1).getDay();
    const dim = new Date(y, m + 1, 0).getDate();
    const cells: ({ k: string; d: number } | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= dim; d++) {
      const dt = new Date(y, m, d);
      cells.push({ k: ymd(dt), d });
    }
    return { cells, label: base.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) };
  }, [now]);

  const availableKeys = useMemo(() => {
    const s = new Set<string>();
    days.forEach((d) => s.add(ymd(d)));
    return s;
  }, [days]);

  const payPills = (
    <div>
      <span className="font-label-sm text-label-sm text-on-surface-variant block mb-2.5">Payment method</span>
      <div className="flex flex-wrap gap-2">
        {process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && (
          <button
            type="button"
            onClick={() => setPayOnline(true)}
            className={cn("px-3.5 py-2 rounded-full border font-label-lg text-label-lg transition-colors",
              payOnline ? "border-primary-container bg-primary-fixed text-on-primary-fixed" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}
          >
            Pay online now
          </button>
        )}
        <button
          type="button"
          onClick={() => setPayOnline(false)}
          className={cn("px-3.5 py-2 rounded-full border font-label-lg text-label-lg transition-colors",
            !payOnline ? "border-primary-container bg-primary-fixed text-on-primary-fixed" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}
        >
          Pay after service
        </button>
      </div>
    </div>
  );

  /* ---------- DONE ---------- */
  if (step === 5 && done && service) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14">
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-on-primary">
            <span className="material-symbols-outlined text-[32px]">check</span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface mt-5">Request received!</h1>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
            Booking ID <b className="tabular-nums">{done.bookingNo}</b> · our team will confirm on WhatsApp shortly.
          </p>
          <div className="mx-auto mt-6 max-w-md rounded-xl bg-surface-container-low border border-outline-variant p-5 text-left font-body-sm text-body-sm">
            <div className="flex justify-between"><span className="text-on-surface-variant">Service</span><b className="text-on-surface">{service.name}</b></div>
            <div className="mt-2 flex justify-between"><span className="text-on-surface-variant">When</span><b className="text-on-surface">{fmtDate(done.date)} · {fmtSlot(done.time)}</b></div>
            <div className="mt-2 flex justify-between"><span className="text-on-surface-variant">Where</span><b className="text-on-surface">{MODE_LABEL[done.mode]} · {done.area}</b></div>
            <div className="mt-2 flex justify-between"><span className="text-on-surface-variant">Amount</span><b className="text-on-surface">{inr((done.pricePaise - done.discountPaise) / 100)} {done.paymentStatus === "paid" ? "· Paid online" : "· Pay after service"}</b></div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">What happens next</h3>
            <ol className="mt-4 space-y-4 font-body-sm text-body-sm">
              {[
                ["Owner is notified", "A WhatsApp alert + CRM entry is created instantly."],
                ["Confirmation call / message", "We confirm price, timing and any special needs."],
                ["Trainer assigned", "You get trainer name, photo and your arrival OTP."],
                ["Service & feedback", "Share OTP on arrival. Rate your experience after."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm">{i + 1}</span>
                  <span><b className="text-on-surface">{t}</b><br /><span className="text-on-surface-variant">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-xl border border-outline-variant bg-surface-container-low p-6">
            <p className="mb-3 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Preview · WhatsApp to you</p>
            <WhatsAppBubble>
              Hi {done.customerName.split(" ")[0]} 👋 Thanks for booking with <b>JK Sports &amp; Wellness</b>!<br />
              Ref <b>{done.bookingNo}</b> · {service.name}<br />
              📅 {fmtDate(done.date)}, {fmtSlot(done.time)}<br />
              We&apos;ll confirm shortly. Questions? Reply here.
            </WhatsAppBubble>
            <p className="mb-3 mt-5 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">Preview · Alert to owner</p>
            <WhatsAppBubble>
              🔔 <b>New booking {done.bookingNo}</b><br />
              {done.customerName} · {done.customerPhone}<br />
              {service.name} · {fmtDate(done.date)} {fmtSlot(done.time)}<br />
              {done.area} · {MODE_LABEL[done.mode]}
            </WhatsAppBubble>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/my-bookings?phone=${encodeURIComponent(done.customerPhone)}`} className={PRIMARY_BTN}>Track my booking</Link>
          {done.email && (
            <Link href="/sign-up" className={PRIMARY_BTN}>Create account — track this session</Link>
          )}
          <Link href="/admin/bookings" className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-secondary-container text-on-primary font-label-lg text-label-lg hover:bg-secondary transition-all duration-200 active:scale-[0.98]">See it in the Owner CRM</Link>
          <Link href="/" className={GHOST_BTN}>Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-8">
      {/* Sticky 5-step stepper */}
      <div className="sticky top-[68px] z-40 bg-surface-container-low">
        <div className="mx-auto w-full max-w-7xl px-6 py-3.5">
          <ol aria-label="Booking progress" className="flex items-center justify-between overflow-x-auto md:justify-start md:gap-6">
            {STEPS.map((s, i) => (
              <Fragment key={s}>
                <li className={cn("flex shrink-0 items-center gap-2.5", i === step && "rounded-full border border-tertiary-fixed-dim bg-tertiary-fixed px-3 py-1")}>
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-full",
                      i === step ? "h-5 w-5 bg-tertiary text-on-tertiary font-label-sm text-label-sm" : "h-6 w-6",
                      i < step ? "bg-primary-container text-on-primary" : i === step ? "" : "border border-outline-variant text-on-surface-variant font-label-sm text-label-sm",
                    )}
                  >
                    {i < step ? <span className="material-symbols-outlined text-[15px]">check</span> : i + 1}
                  </span>
                  <span className={cn("font-label-lg text-label-lg", i < step ? "text-primary" : i === step ? "text-on-tertiary-fixed" : "text-on-surface-variant")}>
                    {i + 1}. {s}
                  </span>
                </li>
                {i < STEPS.length - 1 && <span className="hidden text-outline-variant sm:inline">→</span>}
              </Fragment>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-8">
          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-6 md:p-8" key={step}>
            <div className="flex flex-col gap-4 border-b border-outline-variant pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="font-label-sm text-label-sm text-secondary">Step {step + 1} of 5</span>
                <h1 className="font-headline-md text-headline-md mt-1 text-on-surface">{TITLES[step]}</h1>
              </div>
              {step === 2 && (
                <div className="inline-flex self-start rounded-lg border border-outline-variant bg-surface-container-low p-1">
                  <button
                    type="button"
                    onClick={() => { setSameDay(true); setTime(""); }}
                    className={cn("rounded-md px-3.5 py-1.5 font-label-lg text-label-lg",
                      sameDay ? "border border-outline-variant bg-surface-container-lowest text-on-surface" : "text-on-surface-variant hover:text-on-surface")}
                  >
                    Same-day
                  </button>
                  <button
                    type="button"
                    onClick={() => { setSameDay(false); setTime(""); }}
                    className={cn("rounded-md px-3.5 py-1.5 font-label-lg text-label-lg transition-colors",
                      !sameDay ? "border border-outline-variant bg-surface-container-lowest text-on-surface" : "text-on-surface-variant hover:text-on-surface")}
                  >
                    Schedule
                  </button>
                </div>
              )}
            </div>

            <div className="pt-6">
              {/* STEP 0 — Service */}
              {step === 0 && catalog.length === 0 && (
                <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-md text-body-md text-on-surface-variant">
                  No services are available to book right now. Please check back soon or call us.
                </p>
              )}
              {step === 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {catalog.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setServiceId(s.id);
                        setMode(s.modes[0]);
                        setTime("");
                      }}
                      className={cn("flex items-center gap-3 rounded-xl border p-3 text-left",
                        serviceId === s.id ? "border-primary-container bg-primary-fixed text-on-primary-fixed ring-2 ring-primary-fixed-dim" : "border-outline-variant bg-surface-container-lowest hover:border-primary")}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-headline-sm text-headline-sm text-on-surface">{s.emoji} {s.name}</span>
                        <span className="block font-body-sm text-body-sm text-on-surface-variant">{s.duration} min · {inr(s.price)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* STEP 1 — Place */}
              {step === 1 && service && (
                <div>
                  <label className="label">Where should we serve you?</label>
                  <div className="flex flex-wrap gap-2">
                    {service.modes.map((m) => (
                      <button key={m} type="button" onClick={() => setMode(m)} className={cn("chip", mode === m && "chip-on")}>{MODE_LABEL[m]}</button>
                    ))}
                  </div>

                  <label className="label mt-6">Area in Rourkela</label>
                  <div className="flex flex-wrap gap-2">
                    {AREAS.map((a) => <button key={a} type="button" onClick={() => setArea(a)} className={cn("chip", area === a && "chip-on")}>{a}</button>)}
                  </div>

                  <div className="mt-6">
                    <label className="label">{mode === "centre" ? "Your address (optional for centre visit)" : "Full address"}</label>
                    <input className="input" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House / flat no., street, landmark" />
                  </div>
                </div>
              )}

              {/* STEP 2 — Time */}
              {step === 2 && service && (
                <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                  {/* Monthly calendar */}
                  <div className="md:col-span-7">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-headline-sm text-headline-sm text-on-surface">{cal.label}</h2>
                      <div className="flex items-center gap-1">
                        <button type="button" aria-label="Previous month" className="rounded-lg border border-outline-variant p-1.5 text-on-surface-variant hover:bg-surface-container-low transition-colors">
                          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                        </button>
                        <button type="button" aria-label="Next month" className="rounded-lg border border-outline-variant p-1.5 text-on-surface-variant hover:bg-surface-container-low transition-colors">
                          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                        </button>
                      </div>
                    </div>
                    <div className="mb-2 grid grid-cols-7 gap-1 text-center">
                      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                        <span key={d} className="py-1 font-label-sm text-label-sm text-on-surface-variant">{d}</span>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 text-center">
                      {cal.cells.map((c, i) =>
                        c === null ? (
                          <span key={`off${i}`} />
                        ) : (
                          (() => {
                            const disabled = c.k < todayStr || !availableKeys.has(c.k);
                            const selected = c.k === effectiveDate;
                            return (
                              <button
                                key={c.k}
                                type="button"
                                disabled={disabled}
                                onClick={() => { setDate(c.k); setTime(""); }}
                                className={cn("mx-auto h-10 w-10 rounded-full transition-colors",
                                  disabled ? "cursor-not-allowed font-body-sm text-body-sm text-outline"
                                    : selected ? "font-label-lg text-label-lg bg-primary-container text-on-primary ring-2 ring-primary ring-offset-2"
                                    : "font-label-lg text-label-lg bg-primary-fixed text-on-primary-fixed hover:bg-primary-container hover:text-on-primary")}
                              >
                                {c.d}
                              </button>
                            );
                          })()
                        ),
                      )}
                    </div>
                    <div className="mt-5 flex items-center gap-5 border-t border-outline-variant pt-4">
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-3 w-3 rounded-full bg-primary-fixed" />
                        <span className="font-body-sm text-body-sm text-on-surface-variant">Available</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="inline-block h-3 w-3 rounded-full bg-primary-container" />
                        <span className="font-body-sm text-body-sm text-on-surface-variant">Selected</span>
                      </div>
                    </div>
                  </div>

                  {/* Time slots */}
                  <div className="flex flex-col justify-between md:col-span-5">
                    <div>
                      <h3 className="mb-1 font-headline-sm text-headline-sm text-on-surface">{effectiveDate ? fmtDate(effectiveDate) : "Pick a date"}</h3>
                      <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">Available {service.duration}-min windows</p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-1">
                        {slots.map((s) => (
                          <button
                            key={s.t}
                            type="button"
                            disabled={s.disabled}
                            onClick={() => setTime(s.t)}
                            className={cn("relative w-full rounded-lg border px-4 py-2.5 text-center font-label-lg text-label-lg tabular-nums transition-colors",
                              s.disabled ? "cursor-not-allowed border-outline-variant text-outline opacity-60"
                                : time === s.t ? "border-primary-container bg-primary-container text-on-primary"
                                : "border-outline-variant text-on-surface hover:bg-surface-container-low")}
                          >
                            {fmtSlot(s.t)}
                            {earliest === s.t && time !== s.t && (
                              <span className="absolute -top-2 right-1 rounded-full bg-tertiary-fixed px-1.5 text-[0.55rem] font-bold uppercase text-on-tertiary-fixed-variant">earliest</span>
                            )}
                          </button>
                        ))}
                      </div>
                      {sameDay && slots.every((s) => s.disabled) && <p className="mt-3 font-body-sm text-body-sm text-error">No more same-day slots today — switch to “Schedule”.</p>}
                    </div>
                    <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-outline-variant bg-surface-container-low p-3.5">
                      <span className="material-symbols-outlined mt-0.5 text-[18px] text-primary">schedule</span>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">Owner confirms exact time within 30 minutes</p>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3 — Details */}
              {step === 3 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">Full name</label>
                    <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sneha Patra" />
                  </div>
                  <div>
                    <label className="label">Email address (optional)</label>
                    <input className="input" autoComplete="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                    <p className="mt-1 font-body-xs text-body-xs text-on-surface-variant">Used to link this session to your account if you sign up later.</p>
                  </div>
                  <div>
                    <label className="label">Mobile number (WhatsApp)</label>
                    <div className="flex">
                      <span className="flex items-center rounded-l-xl border border-r-0 border-outline-variant bg-surface-container-low px-3 font-body-sm text-body-sm text-on-surface-variant">🇮🇳 +91</span>
                      <input className="input rounded-l-none" type="tel" inputMode="numeric" autoComplete="tel" maxLength={14} value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, ""))} placeholder="98765 43210" />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Therapist preference</label>
                    <div className="flex flex-wrap gap-2">
                      {([["any", "No preference"], ["female", "Female"], ["male", "Male"]] as const).map(([v, l]) => (
                        <button key={v} type="button" onClick={() => setPref(v)} className={cn("chip", pref === v && "chip-on")}>{l}</button>
                      ))}
                    </div>
                    <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">The owner confirms your booking first, then assigns the best-matched verified trainer.</p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Where does it hurt? (optional)</label>
                    <div className="flex flex-wrap gap-2">
                      {PAIN_AREAS.map((p) => (
                        <button key={p} type="button" onClick={() => setPain(pain.includes(p) ? pain.filter((x) => x !== p) : [...pain, p])} className={cn("chip", pain.includes(p) && "chip-on")}>{p}</button>
                      ))}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label">Notes for the trainer (optional)</label>
                    <textarea className="input" rows={3} aria-label="Notes for the trainer (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Injuries, allergies, floor / landmark, anything we should know…" />
                  </div>
                  {phone && !phoneOk && <p className="font-body-sm text-body-sm text-error sm:col-span-2">Enter a valid 10-digit mobile number.</p>}
                </div>
              )}

              {/* STEP 4 — Confirm */}
              {step === 4 && service && (
                <div>
                  <div className="divide-y divide-outline-variant rounded-xl border border-outline-variant font-body-sm text-body-sm">
                    {[
                      ["Service", `${service.emoji} ${service.name} · ${service.duration} min`],
                      ["Place", `${mode ? MODE_LABEL[mode] : ""} · ${area}`],
                      ["When", `${fmtDate(effectiveDate)} · ${fmtSlot(time)}${sameDay ? " (same-day)" : ""}`],
                      ["Customer", `${name} · +91 ${phone}`],
                      ["Address", address || "—"],
                      ["Preference", pref === "any" ? "No therapist preference" : `${pref === "female" ? "Female" : "Male"} therapist`],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4 px-4 py-3"><span className="text-on-surface-variant">{k}</span><span className="text-right font-medium text-on-surface">{v}</span></div>
                    ))}
                  </div>

                  <div className="mt-6 rounded-xl border border-outline-variant bg-surface-container-low p-4 font-body-sm text-body-sm">
                    <div className="flex justify-between"><span className="text-on-surface-variant">Service price</span><span className="tabular-nums font-semibold text-on-surface">{inr(service.price)}</span></div>
                    {discount > 0 && <div className="mt-1 flex justify-between"><span className="text-on-surface-variant">Discount ({applied})</span><span className="tabular-nums font-semibold text-primary">− {inr(discount)}</span></div>}
                    <div className="mt-2 flex justify-between border-t border-outline-variant pt-2 font-headline-sm text-headline-sm"><span>Total</span><span className="tabular-nums">{inr(total)}</span></div>
                  </div>

                  <label className="label mt-6">Have a coupon?</label>
                  <div className="flex gap-2">
                    <input className="input uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Try JK10" />
                    <button type="button" onClick={applyCoupon} className="rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-2.5 font-label-lg text-label-lg text-on-surface hover:bg-surface-container-low">Apply</button>
                  </div>
                  {applied && <p className="mt-2 font-body-sm text-body-sm text-primary">✓ {applied} applied — you save {inr(discount)}</p>}

                  {/* Consent line — must be explicitly ticked before booking */}
                  <label className="mt-6 flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border border-primary-container text-primary-container bg-surface-container-low focus:ring-2 focus:ring-primary-container"
                    />
                    <span className="text-sm font-body-sm text-on-surface-variant leading-relaxed">
                      <strong>I confirm my cancellation choice:</strong>
                      I can cancel this booking free of charge only before a trainer is assigned and within
                      24 hours of booking. Once a trainer is assigned, I will contact JK Admin to cancel — I
                      cannot cancel this session myself.
                    </span>
                  </label>

                  <div className="mt-6">{payPills}</div>
                </div>
              )}
            </div>

            {/* Mobile nav (desktop nav lives in the sticky summary card) */}
            <div className="mt-8 flex items-center justify-between border-t border-outline-variant pt-6 lg:hidden">
              <button type="button" className={GHOST_BTN} disabled={step === 0} onClick={() => setStep(step - 1)}>
                <span className="material-symbols-outlined text-[18px]">chevron_left</span> Back
              </button>
              <button type="button" className={PRIMARY_BTN} disabled={!canNext} onClick={forwardClick}>{forwardLabel}</button>
            </div>
          </section>

          {/* Step 2 place summary card */}
          {step >= 2 && service && mode && area && (
            <section className="flex items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-fixed text-on-primary-fixed">
                  <span className="material-symbols-outlined text-[20px]">home</span>
                </div>
                <div>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">Step 2 · Place</span>
                  <p className="font-headline-sm text-headline-sm text-on-surface">{MODE_LABEL[mode]} · {area}</p>
                </div>
              </div>
              <button type="button" onClick={() => setStep(1)} className="shrink-0 font-label-lg text-label-lg text-primary hover:underline">Edit</button>
            </section>
          )}
        </div>

        {/* Right column — sticky booking summary */}
        <aside className="self-start lg:sticky lg:top-36 lg:col-span-4">
          <div className="space-y-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div>
              <span className="font-label-sm text-label-sm text-on-surface-variant">Booking Summary</span>
              {service ? (
                <>
                  <h2 className="mt-1 font-headline-sm text-headline-sm text-on-surface">{service.name} ({service.duration} min)</h2>
                  <p className="mt-1 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                    {mode && area ? `${MODE_LABEL[mode]} — ${area}` : "Select service place"}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
                    <span className="material-symbols-outlined text-[16px] text-primary">event</span>
                    {effectiveDate && time ? `${fmtDate(effectiveDate)} · ${fmtSlot(time)}` : "Select date & time"}
                  </p>
                </>
              ) : (
                <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Select a service to see your price summary.</p>
              )}
            </div>

            <div className="space-y-3 border-y border-outline-variant py-4">
              <div className="flex items-center justify-between font-body-md text-body-md text-on-surface-variant">
                <span>Session fee</span>
                <span className="tabular-nums text-on-surface">{service ? inr(service.price) : "—"}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between font-body-md text-body-md text-primary">
                  <span>Coupon {applied}</span>
                  <span className="tabular-nums">− {inr(discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-outline-variant pt-3">
                <span className="font-headline-sm text-headline-sm text-on-surface">Total</span>
                <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{service ? inr(total) : "—"}</span>
              </div>
            </div>

            {payPills}

            <div className="space-y-3">
              <button type="button" className={GHOST_BTN + " w-full"} disabled={step === 0} onClick={() => setStep(step - 1)}>
                <span className="material-symbols-outlined text-[18px]">chevron_left</span> Back
              </button>
              <button type="button" className={PRIMARY_BTN + " w-full"} disabled={!canNext} onClick={forwardClick}>{forwardLabel}</button>
            </div>
          </div>
        </aside>
      </div>

      <RazorpayModal
        open={rzp}
        amount={total}
        title={service?.name ?? ""}
        orderId={pendingOnline?.orderId}
        keyId={pendingOnline?.keyId}
        prefill={{ name: name.trim(), contact: phone.trim() }}
        onClose={() => {
          setRzp(false);
          if (pendingOnline) {
            posthog.capture("booking_payment_cancelled", { service_id: serviceId, amount_inr: total });
            setPendingOnline(null);
            toast("Payment cancelled — your booking is saved; pay at the visit (cash / UPI).");
          }
        }}
        onSuccess={async ({ paymentId, signature }) => {
          setRzp(false);
          const pending = pendingOnline;
          setPendingOnline(null);
          if (pending && paymentId !== "visit" && signature) {
            try {
              await verifyPayment({ orderId: pending.orderId, paymentId, signature });
              posthog.capture("booking_payment_completed", { service_id: serviceId, amount_inr: total, booking_no: pending.booking.bookingNo });
              toast("Payment received — booking confirmed");
            } catch (e) {
              toast(e instanceof Error ? e.message : "Payment recorded, but verification failed — we'll confirm by phone.");
            }
          }
          setDone(pending?.booking ?? null);
          setStep(5);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}
