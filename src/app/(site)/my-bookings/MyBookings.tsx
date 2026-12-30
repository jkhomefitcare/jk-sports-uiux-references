"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Avatar, toast } from "@/components/ui";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { LogoutButton } from "@/components/AuthGate";
import VisitQr from "@/components/VisitQr";
import type { Booking } from "@/lib/api";
import { MODE_LABEL, serviceOf } from "@/lib/data";
import { getTrainer } from "@/lib/store";
import { ago, cn, fmtDate, fmtSlot, fmtTime, inr, whatsappLink } from "@/lib/utils";
import { cancelBookingByCustomer, confirmCustomerReceipt, reportSessionDispute } from "@/lib/api";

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
    default: return { done: 0, current: -1 };
  }
}

function stepTime(b: Booking, i: number): string | undefined {
  for (const e of b.timeline) {
    const l = (e.label ?? "").toLowerCase();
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

function fmtEnd(t: string | null | undefined, mins: number) {
  if (!t) return "--:--";
  const [h, m] = t.split(":").map(Number);
  if (h == null || m == null) return "--:--";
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
    pending_verification: { label: "Verifying your booking", cls: "bg-tertiary-fixed text-on-tertiary-fixed-variant", icon: "schedule" },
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
  const router = useRouter();
  const canReview = (b.status === "departed" || b.status === "completed") && !b.review;
  const svcChecklist = (() => {
    const sv = serviceOf(b.serviceId);
    return sv?.checklist ?? [];
  })();
  const allChecklistVerified = svcChecklist.length > 0 && svcChecklist.every((c) => verifiedChecklist.includes(c));
  const canConfirm = (b.status === "departed" || b.status === "completed") && !b.customerConfirmedAt && !b.review && !b.disputeFlag && allChecklistVerified;
  const lastAt = b.timeline[b.timeline.length - 1]?.at;
  const showOtp = b.otp && ["assigned", "arrived"].includes(b.status);
  const showEndOtp = b.status === "in_service" && Boolean(b.endOtp);
  const [now, setNow] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeBusy, setDisputeBusy] = useState(false);
  const [verifiedChecklist, setVerifiedChecklist] = useState<string[]>([]);
  const [cancelBusy, setCancelBusy] = useState(false);
  const cancelDisabled = Boolean(b.trainerId) || b.status === "cancelled" || b.status === "completed";
  const cancelDisabledReason = b.trainerId
    ? "A trainer has been assigned — contact JK Admin to cancel."
    : "Free cancellation expired 24h after booking — contact JK Admin to cancel.";
  const isCancelDisabled = cancelDisabled || b.status === "cancelled";

  const handleDispute = async () => {
    if (!disputeReason.trim()) return;
    setDisputeBusy(true);
    try {
      await reportSessionDispute(b.id, disputeReason.trim());
      setDisputeOpen(false);
      setDisputeReason("");
      toast("Concern recorded — payout held while our team reviews. Please also talk to the trainer before they leave if you can.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not record your concern");
    } finally {
      setDisputeBusy(false);
    }
  };

  const handleConfirmReceipt = async () => {
    setConfirmBusy(true);
    try {
      await confirmCustomerReceipt(b.id);
      setConfirmOpen(false);
      toast("Confirmed — thank you!");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not confirm receipt");
    } finally {
      setConfirmBusy(false);
    }
  };

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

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
            #{b.bookingNo ? b.bookingNo.replace("JK-", "") : "—"}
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
              <span className="font-label-sm text-label-sm text-on-surface-variant">Updated {lastAt && now ? ago(new Date(lastAt).getTime(), now) : "just now"}</span>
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
                  <a className={OUTLINE_BTN} href={whatsappLink(tr.phone, `Hi ${tr.name}, I have a booking with JK Home Fitcare.`)} target="_blank" rel="noreferrer">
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

          {/* End-of-session OTP (live sessions only) */}
          {showEndOtp && (
            <section className="rounded-xl border border-primary-container/50 bg-primary-fixed/30 p-6">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>lock_clock</span>
                </span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Session End OTP</h2>
                <span className="live-dot ml-auto" />
              </div>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                Your session is live. Share this <strong>end</strong> code with {tr ? tr.name.split(" ")[0] : "your trainer"} <strong>only when the session is truly finished</strong> — it is different from the arrival OTP, and the session cannot be closed without it.
              </p>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                <div>
                  <span className="mb-0.5 block font-label-sm text-label-sm text-on-surface-variant">End code:</span>
                  <span className="font-price-tabular text-price-tabular tracking-widest tabular-nums text-on-surface">{b.endOtp ? b.endOtp.split("").join(" ") : "— — — —"}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label-sm text-label-sm text-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  Live session
                </span>
              </div>
              {b.disputeFlag && (
                <p className="mt-3 font-body-sm text-body-sm text-error">You raised a concern — payout is held while our team reviews.</p>
              )}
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
                disabled={isCancelDisabled || cancelBusy}
                className={`inline-flex w-full items-center justify-center rounded-lg px-4 py-2 font-label-lg text-label-lg text-error transition-colors duration-200 hover:bg-error-container/40 active:scale-[0.98] ${cancelBusy ? "opacity-70" : "hover:bg-error-container/40"} ${isCancelDisabled ? "cursor-not-allowed" : ""}`}
                onClick={async () => {
                  setCancelBusy(true);
                  try {
                    await cancelBookingByCustomer(b.id, { reason: "Customer free-cancel within 24h of booking" });
                    setCancelBusy(false);
                    setNow(Date.now()); // refresh status badge
                    router.push("/my-bookings"); // reload list with cancelled status
                  } catch (e) {
                    setCancelBusy(false);
                    toast(e instanceof Error ? e.message : "Could not cancel — please contact JK Admin");
                  }
                }}
              >
                {cancelBusy ? "Cancelling…" : isCancelDisabled ? "Cancel locked" : "Cancel booking"}
              </button>
              {isCancelDisabled && cancelDisabledReason && (
                <p className="mt-1.5 text-xs font-body-sm text-error">{cancelDisabledReason}</p>
              )}
              {canConfirm && (
                <button
                  type="button"
                  disabled={confirmBusy}
                  onClick={() => setConfirmOpen(true)}
                  className={PRIMARY_BTN + " w-full"}
                >
                  {confirmBusy ? "Confirming…" : "Confirm you received everything"}
                </button>
              )}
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
              {b.status === "in_service" && !b.disputeFlag && (
                <button
                  type="button"
                  className={OUTLINE_BTN + " w-full"}
                  onClick={() => setDisputeOpen(true)}
                >
                  <span className="material-symbols-outlined text-[18px] text-tertiary">report_problem</span>
                  <span>Trainer left early / a problem</span>
                </button>
              )}
              {b.disputeFlag && (
                <p className="px-1 text-center font-body-sm text-body-sm text-tertiary">
                  Concern recorded — trainer payout is held for owner review.
                </p>
              )}
              {["arrived", "in_service"].includes(b.status) && (
                <button
                  type="button"
                  className="inline-flex w-full items-center justify-center rounded-lg px-4 py-2 font-label-lg text-label-lg text-error transition-colors duration-200 hover:bg-error-container/40 active:scale-[0.98]"
                  onClick={() => toast("Emergency cancel request sent — our team will confirm.")}
                >
                  <span className="material-symbols-outlined text-[18px]">warning</span>
                  <span>Emergency Cancel Session</span>
                </button>
              )}
              <Link
                href={`/book?service=${b.serviceId}&name=${encodeURIComponent(b.customerName ?? "")}&phone=${encodeURIComponent(b.customerPhone ? b.customerPhone.replace("+91 ", "") : "")}`}
                className={OUTLINE_BTN + " w-full"}
              >
                Rebook
              </Link>
            </div>
            <p className="mt-3 text-center font-body-sm text-body-sm text-on-surface-variant">Free rescheduling up to 2 hours before your slot.</p>
          </section>

          {confirmOpen && (
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-on-surface/50 backdrop-blur-sm" onClick={() => setConfirmOpen(false)}>
              <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">Confirm Receipt</h3>
                  <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setConfirmOpen(false)} aria-label="Close">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                  Confirm that your trainer completed all assigned tasks and you received the full session.
                </p>
                <div className="space-y-2">
                  {svcChecklist.map((c) => (
                    <div key={c} className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={verifiedChecklist.includes(c)}
                        onChange={() =>
                          setVerifiedChecklist((prev) =>
                            prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                          )
                        }
                        className="h-5 w-5 rounded border-outline-variant text-primary-container focus:ring-2 focus:ring-primary-container"
                      />
                      <span className={cn("font-body-sm text-body-sm", verifiedChecklist.includes(c) ? "text-primary" : "text-on-surface-variant")}>
                        {c}
                      </span>
                    </div>
                  ))}
                  {svcChecklist.length === 0 && (
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      No service checklist items defined for this session.
                    </p>
                  )}
                  {!allChecklistVerified && svcChecklist.length > 0 && (
                    <p className="mt-2 font-body-xs text-body-xs text-error">
                      Please confirm each item above before confirming receipt.
                    </p>
                  )}
                </div>
                <div className="mt-6 flex gap-2">
                  <button
                    onClick={() => setConfirmOpen(false)}
                    className="flex-1 rounded-lg border border-outline-variant px-4 py-3 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low"
                  >
                    Not yet
                  </button>
                  <button
                    disabled={confirmBusy}
                    onClick={handleConfirmReceipt}
                    className="flex-1 rounded-lg bg-primary-container px-4 py-3 font-label-sm text-label-sm text-on-primary hover:bg-primary transition-colors disabled:opacity-45"
                  >
                    {confirmBusy ? "Confirming…" : "Confirm receipt"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {disputeOpen && (
            <div className="fixed inset-0 z-[90] flex items-center justify-center bg-on-surface/50 backdrop-blur-sm" onClick={() => setDisputeOpen(false)}>
              <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">Report a problem</h3>
                  <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setDisputeOpen(false)} aria-label="Close">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                  Tell us what happened (trainer left early, session cut short…). This holds the trainer&apos;s payout for owner review — it does not end the session by itself, so please speak to the trainer before they leave if you can.
                </p>
                <textarea
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container"
                  placeholder="e.g. Trainer left after 15 minutes of my 60-minute session"
                />
                <div className="mt-6 flex gap-2">
                  <button
                    onClick={() => setDisputeOpen(false)}
                    className="flex-1 rounded-lg border border-outline-variant px-4 py-3 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low"
                  >
                    Back
                  </button>
                  <button
                    disabled={disputeBusy || disputeReason.trim().length < 3}
                    onClick={handleDispute}
                    className="flex-1 rounded-lg bg-tertiary-container px-4 py-3 font-label-sm text-label-sm text-on-tertiary-fixed-variant hover:bg-tertiary-fixed transition-colors disabled:opacity-45"
                  >
                    {disputeBusy ? "Recording…" : "Record concern & hold payout"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/** Full detail view for a single booking (used by /my-bookings/[bookingNo]). */
export function BookingDetailView({ b }: { b: Booking }) {
  return (
    <ErrorBoundary key={b.id}>
      <BookingCard b={b} />
    </ErrorBoundary>
  );
}

interface MyBookingsProps {
  bookings: Booking[];
  user: { id: string; email: string | null; phone: string | null; name?: string | null };
  customer: { id: string; name: string; phoneE164: string; area: string; address: string; joinedAt: Date | null } | null;
  dbError?: string | null;
}

export default function MyBookings({ bookings, user, customer, dbError }: MyBookingsProps) {
  const upcoming = bookings.find((b) => ["new", "confirmed", "assigned", "arrived", "in_service"].includes(b.status));
  const completed = bookings.filter((b) => b.status === "completed" || b.status === "departed");
  const pending = bookings.filter((b) => b.status === "new" || b.status === "confirmed");
  const paid = bookings.filter((b) => b.paymentStatus === "paid");

  const userName = user.name
    ? String(user.name)
    : customer?.name
    ? customer.name
    : user.email?.split("@")[0] ?? "You";

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Welcome header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-on-surface-variant font-label-sm text-label-sm">
            <span className="material-symbols-outlined text-primary text-base">location_on</span>
            <span>{customer?.area ?? "Rourkela"}</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Welcome back, {userName}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/book"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            <span>Book New Session</span>
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low transition-colors duration-200"
          >
            <span className="material-symbols-outlined text-lg text-primary">my_location</span>
            <span>Track Active Visit</span>
          </Link>
          <LogoutButton className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low" />
        </div>
      </section>

      {/* DB error banner */}
      {dbError && (
        <section className="rounded-xl border border-error bg-error-container/20 p-6 text-center">
          <span className="material-symbols-outlined text-[48px] text-error mb-4">error</span>
          <h2 className="font-headline-md text-headline-md text-error">Unable to load bookings</h2>
          <p className="mt-2 font-body-md text-body-md text-error/70">{dbError}</p>
          <form method="get" action="/my-bookings" className="mx-auto mt-6 flex max-w-md gap-2">
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              required
              aria-label="Mobile number used for booking"
              placeholder="98XXX XXXXX"
              className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <button type="submit" className="shrink-0 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
              Try again
            </button>
          </form>
          <Link href="/book" className={PRIMARY_BTN + " mt-4 inline-block"}>
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Book a new session</span>
          </Link>
        </section>
      )}

      {/* Next upcoming session */}
      {upcoming && (
        <section aria-labelledby="upcoming-session-heading" className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Details */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  Confirmed • Home Visit
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Next Upcoming Session</span>
              </div>
              <div className="space-y-1.5">
                <h2 className="font-headline-md text-headline-md text-on-surface" id="upcoming-session-heading">
                  {serviceOf(upcoming.serviceId).name}
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  with{" "}
                  <span className="font-semibold text-on-surface">
                    {getTrainer(upcoming.trainerId)?.name ?? "Your trainer"}
                  </span>
                  <span className="inline-flex items-center gap-1 ml-1 text-primary font-label-sm text-label-sm">
                    <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                    ID-Verified
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-1 text-on-surface">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">schedule</span>
                  <span className="font-body-md text-body-md tabular-nums">
                    {fmtDate(upcoming.date)}, {fmtSlot(upcoming.time)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">home_pin</span>
                  <span className="font-body-md text-body-md">{upcoming.area}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/my-bookings/${upcoming.bookingNo}${user.phone ? `?phone=${encodeURIComponent(user.phone.replace(/\D/g, "").slice(-10))}` : ""}`}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-200"
                >
                  View Booking Details
                </Link>
              </div>
            </div>
            {/* Right Prominent 4-digit Arrival OTP Box */}
            <div className="lg:col-span-5">
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 space-y-3">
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
                <div className="bg-surface-container-lowest border border-outline-variant rounded-lg px-5 py-4 flex items-center justify-between">
                  <span className="font-label-lg text-label-lg text-on-surface-variant">
                    {upcoming.status === "in_service" ? "Session End OTP:" : "Arrival OTP:"}
                  </span>
                  <span className="font-price-tabular text-price-tabular tracking-widest text-primary tabular-nums">
                    {upcoming.status === "in_service"
                      ? upcoming.endOtp
                        ? upcoming.endOtp.split("").join(" ")
                        : "— — — —"
                      : upcoming.otp
                        ? upcoming.otp.split("").join(" ")
                        : "— — — —"}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {upcoming.status === "in_service"
                    ? "Your session is live — share this end code only when the session is truly finished."
                    : "Share this code with your trainer at the door to begin the session."}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Quick Stats Row */}
      <section aria-label="Recovery Summary" className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-lg text-label-lg">Completed Sessions</span>
            <span className="material-symbols-outlined text-primary">check_circle</span>
          </div>
          <p className="font-headline-lg text-headline-lg text-on-surface tabular-nums">{completed.length}</p>
          <p className="font-body-sm text-body-sm text-primary">Steady recovery streak</p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-lg text-label-lg">Upcoming Sessions</span>
            <span className="material-symbols-outlined text-primary">event</span>
          </div>
          <p className="font-headline-lg text-headline-lg text-on-surface tabular-nums">{pending.length}</p>
          <p className="font-body-sm text-body-sm text-primary">Booked &amp; confirmed</p>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2">
          <div className="flex items-center justify-between text-on-surface-variant">
            <span className="font-label-lg text-label-lg">Total Spent</span>
            <span className="material-symbols-outlined text-primary">account_balance_wallet</span>
          </div>
          <p className="font-headline-lg text-headline-lg text-on-surface tabular-nums">
            ₹{paid.reduce((sum, b) => sum + (b.pricePaise - (b.discountPaise ?? 0)), 0) / 100}
          </p>
          <p className="font-body-sm text-body-sm text-on-surface-variant">All settled via UPI</p>
        </div>
      </section>

      {/* Recent Sessions */}
      {bookings.length > 0 && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-12">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-md text-headline-md text-on-surface">Recent Sessions</h2>
              <Link href="/book" className="font-label-lg text-label-lg text-primary hover:underline">
                Book new session
              </Link>
            </div>
            <div className="space-y-4">
              {bookings.slice(0, 5).map((b) => (
                <ErrorBoundary key={b.id}>
                  <BookingCard key={b.id} b={b} />
                </ErrorBoundary>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Empty state */}
      {bookings.length === 0 && !dbError && (
        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-on-surface-variant mb-4">
            event_note
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface">No bookings yet</h2>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
            Already booked? Enter the mobile number you booked with to see your
            sessions, arrival QR code and training history.
          </p>
          <form method="get" action="/my-bookings" className="mx-auto mt-5 flex max-w-md gap-2">
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              required
              aria-label="Mobile number used for booking"
              placeholder="98XXX XXXXX"
              className="min-w-0 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
            />
            <button type="submit" className="shrink-0 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
              Show my sessions
            </button>
          </form>
          <Link href="/book" className={PRIMARY_BTN + " mt-6 inline-block"}>
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Book Your First Session</span>
          </Link>
        </section>
      )}
    </div>
  );
}
