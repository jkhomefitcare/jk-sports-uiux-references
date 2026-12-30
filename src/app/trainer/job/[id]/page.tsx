"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LiveTimer } from "@/components/admin";
import { toast } from "@/components/ui";
import { addWorkoutError, assignTrainer, claimJob, completePlanStep, completeService, completeWorkoutItem, dataMode, extendBookingSession, markArrived, markDeparted, markNoShow, markPaid, scanBookingStart, startService, useAdminData, cancelEmergency, confirmCustomerReceipt } from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import { useTrainerLang } from "../../lang";
import type { WorkoutErrorRow } from "@/lib/store";
import { MODE_LABEL } from "@/lib/data";
import { serviceOf } from "@/lib/store";
import { cn, fmtDate, fmtSlot, inr } from "@/lib/utils";
import ScanQrOverlay from "./ScanQrOverlay";
import { ExerciseVisual } from "@/components/ExerciseVisual";

function OtpDigits({ value, onChange, filled = false, label }: { value: string; onChange: (v: string) => void; filled?: boolean; label: string }) {
  const digits = [0, 1, 2, 3].map((i) => value[i] ?? "");
  const setDigit = (i: number, d: string) => {
    const next = d.replace(/\D/g, "");
    if (!next) return;
    onChange((value.slice(0, i) + next + value.slice(i + 1)).slice(0, 4));
  };
  return (
    <div aria-label={label} className="grid w-full grid-cols-4 gap-3" role="group">
      {digits.map((d, i) => (
        <input
          key={i}
          aria-label={`${label} ${i + 1}`}
          inputMode="numeric"
          maxLength={1}
          value={d}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && i > 0) {
              const el = e.currentTarget.parentElement?.querySelectorAll("input")[i - 1] as HTMLInputElement | undefined;
              el?.focus();
            }
            if (e.key === "Backspace" && d) {
              onChange((value.slice(0, i) + value.slice(i + 1)).slice(0, 4));
            }
          }}
          onFocus={(e) => e.target.select()}
          className={cn(
            "h-14 w-full rounded-lg text-center font-price-tabular text-price-tabular tabular-nums transition-all",
            filled
              ? "border-0 bg-primary-container text-on-primary focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-surface-container-lowest"
              : "border border-outline-variant bg-surface-container-lowest text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
          )}
        />
      ))}
    </div>
  );
}

/** Best-effort geolocation for the completion audit record. Denial/timeout
 *  must never block ending a session — the server stores null then. */
function tryGetGeo(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), 3000);
    navigator.geolocation.getCurrentPosition(
      (pos) => { clearTimeout(timer); resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      () => { clearTimeout(timer); resolve(null); },
      { timeout: 2500, maximumAge: 60000 },
    );
  });
}

function BackBar({ title, step }: { title: string; step?: string }) {
  return (
    <header className="flex items-center justify-between px-1 py-4">
      <div className="flex items-center gap-3">
        <Link href="/trainer/jobs" aria-label="Go back" className="-ml-2 flex min-h-11 min-w-11 items-center justify-center rounded-full text-on-surface transition-colors hover:bg-surface-container active:scale-95">
          <span className="material-symbols-outlined">arrow_back</span>
        </Link>
        <h1 className="font-headline-sm text-headline-sm tracking-tight text-on-surface">{title}</h1>
      </div>
      {step && <span className="rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm text-primary">{step}</span>}
    </header>
  );
}

export default function JobPage() {
  const { id } = useParams<{ id: string }>();
  const s = useAdminData();
  const b = s.bookings.find((x) => x.id === id);
  const [otp, setOtp] = useState("");
  const [otp2, setOtp2] = useState("");
  const [stage, setStage] = useState<"flow" | "report" | "pay">("flow");
  const [checked, setChecked] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [feedback, setFeedback] = useState("");
  const [followup, setFollowup] = useState("3-days");
  const [photos, setPhotos] = useState<string[]>([]);
  const [photoBusy, setPhotoBusy] = useState(false);
  const { t } = useTrainerLang();

  const pickPhotos = async (files: FileList | null) => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    setPhotoBusy(true);
    for (const f of list) {
      try {
        const url = await uploadToStorage(f, "sessions");
        setPhotos((p) => [...p, url]);
      } catch (e) {
        toast(e instanceof Error ? e.message : "Photo upload failed");
      }
    }
    setPhotoBusy(false);
  };
  const [payStatus, setPayStatus] = useState<"collected" | "pending">("collected");
  const [payMethod, setPayMethod] = useState<"cash" | "upi">("upi");
  const [busy, setBusy] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [stepsDone, setStepsDone] = useState<boolean[]>([]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [noShowOpen, setNoShowOpen] = useState(false);
  const [noShowReason, setNoShowReason] = useState("");

  const [loggedErrors, setLoggedErrors] = useState<WorkoutErrorRow[]>([]);
  const [trainerDoneLocal, setTrainerDoneLocal] = useState<Record<string, boolean>>({});
  const [errTags, setErrTags] = useState<Record<string, string[]>>({});
  const [errSev, setErrSev] = useState<Record<string, string>>({});

  // Reset per-job progress when the job id changes (adjust state during render —
  // avoids a setState-in-effect cascade).
  const [prevJobId, setPrevJobId] = useState(id);
  if (prevJobId !== id) {
    setPrevJobId(id);
    setStepsDone((b?.stepsDoneIdx ?? []).reduce<boolean[]>((acc, idx) => { acc[idx] = true; return acc; }, []));
    setPhotos(b?.report?.photos ?? []);
    setLoggedErrors(b?.workout?.errors ?? []);
    setTrainerDoneLocal(Object.fromEntries((b?.workout?.items ?? []).map((i) => [i.id, Boolean(i.trainerDoneAt)])));
    setErrTags({});
    setErrSev({});
  }

  const handleCancelEmergency = async () => {
    if (!b) return;
    if (!cancelReason.trim()) {
      toast("Please enter a reason");
      return;
    }
    setBusy(true);
    try {
      await cancelEmergency(b.id, cancelReason.trim(), "trainer");
      setCancelOpen(false);
      setCancelReason("");
      await s.refresh?.();
      toast("Session cancelled · emergency");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not cancel session");
    } finally {
      setBusy(false);
    }
  };

  const handleNoShow = async () => {
    if (!b) return;
    if (!noShowReason.trim()) {
      toast("Please enter a reason");
      return;
    }
    setBusy(true);
    try {
      await markNoShow(b.id, noShowReason.trim());
      setNoShowOpen(false);
      setNoShowReason("");
      await s.refresh?.();
      toast("Marked as no-show");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not mark no-show");
    } finally {
      setBusy(false);
    }
  };

  const PRESET_ERROR_TAGS = ["Knees caving inward", "Rounded back", "Half reps", "Too fast", "Holding breath", "Poor posture", "Sagging hips", "Elbows flaring"];
  const SEVERITY_POINTS: Record<string, number> = { minor: 2, moderate: 5, major: 10 };

  if (!b) return <div className="p-10 text-center text-on-surface-variant">Job not found. <Link href="/trainer/jobs" className="underline text-primary">Back</Link></div>;
  const sv = serviceOf(b.service);
  const pendingPay = b.payment.status === "pending" && !["new", "cancelled"].includes(b.status);
  const payPct = (s.trainers.find((x) => x.id === s.activeTrainerId) as { commissionPct?: number } | undefined)?.commissionPct ?? 60;

  /* ---------- claimable preview (new/confirmed, unassigned) ---------- */
  if ((b.status === "new" || b.status === "confirmed") && !b.trainerId) {
    return (
      <div className="pb-4">
        <BackBar title={t("previewTitle")} step={t("availableToClaim")} />
        <main className="mx-auto w-full max-w-2xl space-y-5 pt-2">
          <section aria-label="Job request preview" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-label-sm text-label-sm uppercase tracking-wider text-primary">{t("previewTitle")}</p>
                <h2 className="mt-1 font-headline-md text-headline-md text-on-surface">{sv.name} ({b.duration} min)</h2>
                <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{fmtDate(b.date)} · {fmtSlot(b.time)} · {MODE_LABEL[b.mode]}</p>
              </div>
              <span className="inline-flex min-h-7 items-center rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">{b.interestStatus === "interested" ? t("waitingForAdmin") : t("availableToClaim")}</span>
            </div>
            <div className="mt-4 space-y-2 border-t border-outline-variant/60 pt-3.5 font-body-sm text-body-sm text-on-surface-variant">
              <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-primary">person</span>{b.name}</p>
              <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-primary">location_on</span>{b.area}, Rourkela — exact address is revealed after the admin assigns you</p>
              <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[18px] text-primary">payments</span>Your payout if completed: <strong className="text-on-surface">{inr(b.price - b.discount)}</strong> billed</p>
            </div>
            <button
              disabled={busy || b.interestStatus === "interested"}
              onClick={async () => {
                setBusy(true);
                try {
                  if (dataMode() === "demo") {
                    await assignTrainer(b.id, s.activeTrainerId);
                    toast("Job accepted and moved to Assigned");
                  } else {
                    // HTTP claim records interest only — assignment remains
                    // the owner's decision, so don't promise unlocked details.
                    await claimJob(b.id, s.activeTrainerId);
                    toast(t("interestSent"));
                  }
                  await s.refresh?.();
                } catch (e) {
                  toast(e instanceof Error ? e.message : "Could not send availability right now");
                } finally {
                  setBusy(false);
                }
              }}
              className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary active:scale-[0.98] disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              {busy ? t("loading") : b.interestStatus === "interested" ? t("interested") : t("expressInterest")}
            </button>
            {b.interestStatus === "interested" && (
              <p className="mt-3 text-center font-body-sm text-body-sm text-on-surface-variant">{t("waitingForAdmin")}</p>
            )}
          </section>
        </main>
      </div>
    );
  }

  /* ---------- t3: arrival verification (assigned) ---------- */
  if (b.status === "assigned" && stage === "flow") {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 pb-4">
        <BackBar title={t("arrivalVerification")} />
        <main className="flex flex-col gap-5">
          <div className="flex justify-center">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface-container px-4 py-2 text-on-surface">
              <span className="h-2 w-2 shrink-0 rounded-full bg-primary-container" />
              <span className="min-w-0 truncate font-label-lg text-label-lg text-on-surface">{b.name} · {b.area} · {sv.name}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.address}, ${b.area}, Rourkela`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-14 min-w-0 items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]"
            >
              <span className="material-symbols-outlined shrink-0 text-[20px] text-primary">directions</span>
              <span className="truncate">{t("navigate")}</span>
            </a>
            <a
              href={`tel:${b.phone.replace(/\s/g, "")}`}
              className="flex h-14 min-w-0 items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]"
            >
              <span className="material-symbols-outlined shrink-0 text-[20px] text-primary">call</span>
              <span className="truncate">{t("call")}</span>
            </a>
          </div>

          <section className="flex flex-col items-center rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-low">
              <span className="material-symbols-outlined text-[28px] text-primary-container" style={{ fontVariationSettings: "'FILL' 1" }}>qr_code_2</span>
            </div>
            <h2 className="mb-2 font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Scan the customer’s QR</h2>
            <p className="mb-6 font-body-sm text-body-sm text-on-surface-variant">
              Ask {b.name.split(" ")[0]} to open their booking screen — scanning starts the timer automatically.
            </p>
            <button
              disabled={busy}
              onClick={() => setScanOpen(true)}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-45"
            >
              <span className="material-symbols-outlined text-[20px]">qr_code_scanner</span>
              <span>Scan customer QR</span>
            </button>

            <div className="my-4 flex w-full items-center gap-3">
              <span className="h-px flex-1 bg-outline-variant" />
              <span className="font-label-sm text-label-sm text-on-surface-variant">or use OTP</span>
              <span className="h-px flex-1 bg-outline-variant" />
            </div>

            <div className="mb-4 w-full max-w-[288px]">
              <OtpDigits label="4-digit arrival code" value={otp} onChange={setOtp} />
            </div>
            <button
              disabled={otp.length !== 4 || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await markArrived(b.id, otp);
                  await startService(b.id);
                  await s.refresh?.();
                  toast("Arrival verified · session started");
                } catch {
                  toast("Wrong OTP — ask the customer again");
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-45"
            >
              {busy ? "Starting visit…" : "Verify & start with OTP"}
            </button>
          </section>

          <div className="flex items-start gap-3 rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
            <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-primary-container">shield</span>
            <div className="flex flex-col">
              <span className="font-label-lg text-label-lg text-on-surface">OTP-verified arrival</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">Ask the customer for their 4-digit code, or scan their session QR — the timer starts only after verification.</span>
            </div>
          </div>
        </main>

        {scanOpen && (
          <ScanQrOverlay
            onClose={() => setScanOpen(false)}
            onScan={async (token) => {
              setScanOpen(false);
              setBusy(true);
              try {
                await scanBookingStart(b.id, token.trim());
                await s.refresh?.();
                toast("QR verified · timer started");
              } catch (e) {
                // Surface the server's actual reason (wrong booking's QR,
                // session expired, network…) instead of blaming the token.
                toast(e instanceof Error && e.message ? e.message : "QR token mismatch — check the customer’s screen");
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
      </div>
    );
  }

  /* ---------- t4: session timer (arrived / in_service) ---------- */
  if ((b.status === "arrived" || b.status === "in_service") && stage === "flow") {
    return (
      <div className="pb-44 sm:pb-28">
        <BackBar title={t("sessionInProgress")} step={t("inProgress")} />
        <main className="space-y-5">
          <section aria-label="Session Timer" className="flex flex-col items-center rounded-xl bg-inverse-surface px-5 py-6 text-center text-inverse-on-surface">
            {b.status === "in_service" && b.startedAt ? (
              <LiveTimer startedAt={b.startedAt} planned={b.duration} />
            ) : (
              <div className="flex items-baseline justify-center gap-2">
                <span className="font-display-xl-mobile text-display-xl-mobile tabular-nums tracking-tight text-on-primary" style={{ fontSize: 64, lineHeight: 72 }}>00:00</span>
                <span className="font-price-tabular text-price-tabular tabular-nums text-inverse-primary">/ {String(b.duration).padStart(2, "0")}:00</span>
              </div>
            )}
            <div className="mt-3 inline-flex items-center gap-1.5 font-body-sm text-body-sm text-inverse-primary/90">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>lock_clock</span>
              <span>Background-safe · Timer continues if locked</span>
            </div>
          </section>
          {b.disputeFlag && (
            <section aria-label="Customer concern" className="flex items-start gap-3 rounded-xl border border-error/40 bg-error-container/30 p-4">
              <span className="material-symbols-outlined mt-0.5 text-error">warning</span>
              <p className="font-body-sm text-body-sm text-on-surface">
                The customer raised a concern about this session and payout is held for owner review. Finish the session properly, ask for the end OTP, and contact the owner if needed.
              </p>
            </section>
          )}
          {b.status === "in_service" && (
            <section aria-label="Session extension" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">Extend session</h2>
                  <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                    Customer asked for more time? Log it here at pro-rata pricing — never off-app.
                  </p>
                </div>
                <div className="flex gap-2">
                  {([15, 30] as const).map((mins) => {
                    const amt = Math.round((b.price / (b.duration || 60)) * mins);
                    return (
                      <button
                        key={mins}
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            const r = await extendBookingSession(b.id, mins);
                            await s.refresh?.();
                            toast(`Session extended +${mins} min · +${inr(r.extensionPaise / 100)} logged in-app`);
                          } catch (e) {
                            toast(e instanceof Error ? e.message : "Could not log extension");
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex min-h-11 items-center rounded-lg border border-primary-container bg-primary-fixed px-4 font-label-lg text-label-lg text-on-primary-fixed-variant transition-colors hover:bg-primary-container hover:text-on-primary active:scale-[0.98] disabled:opacity-45"
                      >
                        +{mins} min · +{inr(amt)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
          <section aria-label="Session Plan" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{b.workout ? t("workoutRoutine") : t("sessionPlan")}</h2>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-primary">
                {b.workout?.items?.length
                  ? `${b.workout.items.filter((i) => (trainerDoneLocal[i.id] ?? Boolean(i.trainerDoneAt)) && i.customerDoneAt).length}/${b.workout.items.length} dual-verified · Form ${Math.max(0, 100 - loggedErrors.reduce((a, e) => a + (e.deduction ?? 0), 0))}/100`
                  : `${stepsDone.filter(Boolean).length} / ${(b.plan ?? []).length} done`}
              </span>
            </div>
            {b.workout?.items?.length ? (
              <div className="flex flex-col gap-3">
                {b.workout.items.map((item, i) => {
                  const trainerDone = trainerDoneLocal[item.id] ?? Boolean(item.trainerDoneAt);
                  const itemErrors = loggedErrors.filter((e) => e.itemId === item.id);
                  const params = [
                    item.sets ? `${item.sets} sets` : null,
                    item.reps ? `${item.reps} reps` : null,
                    item.durationSec ? `${item.durationSec}s` : null,
                    item.restSec ? `rest ${item.restSec}s` : null,
                  ].filter(Boolean).join(" · ");
                  return (
                    <div key={item.id} className={cn("rounded-lg border p-3.5", trainerDone ? "border-primary-container bg-primary-fixed/40" : "border-outline-variant")}>
                      <ExerciseVisual
                        mediaUrl={item.mediaUrl}
                        category={item.category}
                        name={item.name}
                        subcategory={item.subcategory}
                        cues={item.cues}
                        expandable
                        imgClassName="h-40"
                        className="mb-3"
                      />
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-label-lg text-label-lg text-on-surface">{i + 1}. {item.name}</p>
                          <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                            {item.category}{item.subcategory ? ` · ${item.subcategory}` : ""}{params ? ` · ${params}` : ""}
                          </p>
                          {item.cues && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Cues: {item.cues}</p>}
                          {item.targetAreas?.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {item.targetAreas.map((t) => <span key={t} className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{t}</span>)}
                            </div>
                          )}
                          <p className="mt-1.5 font-body-sm text-body-sm text-on-surface-variant">
                            Trainer {trainerDone ? "✓ done" : "— pending"} · Customer {item.customerDoneAt ? "✓ done" : "— pending"}
                          </p>
                        </div>
                        <button
                          disabled={trainerDone}
                          onClick={async () => {
                            setTrainerDoneLocal((m) => ({ ...m, [item.id]: true }));
                            try {
                              await completeWorkoutItem(item.id, "trainer");
                            } catch (e) {
                              setTrainerDoneLocal((m) => ({ ...m, [item.id]: false }));
                              toast(e instanceof Error ? e.message : "Could not mark done");
                            }
                          }}
                          className={cn("inline-flex min-h-11 shrink-0 items-center rounded-lg px-3.5 font-label-sm text-label-sm transition-colors", trainerDone ? "bg-primary-container text-on-primary" : "border border-outline-variant text-on-surface hover:bg-surface-container-low")}
                        >
                          {trainerDone ? t("done") + " ✓" : t("markDone")}
                        </button>
                      </div>
                      <div className="mt-3 border-t border-outline-variant/60 pt-2.5">
                        <p className="font-label-sm text-label-sm text-on-surface-variant">{t("formErrors")}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {PRESET_ERROR_TAGS.map((tag) => {
                            const on = (errTags[item.id] ?? []).includes(tag);
                            return (
                              <button
                                key={tag}
                                onClick={() => setErrTags((m) => ({ ...m, [item.id]: on ? (m[item.id] ?? []).filter((x) => x !== tag) : [...(m[item.id] ?? []), tag] }))}
                                className={cn("inline-flex min-h-11 items-center rounded-full px-3.5 font-label-sm text-label-sm transition-colors", on ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "border border-outline-variant text-on-surface-variant hover:bg-surface-container-low")}
                              >
                                {tag}
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <select
                            aria-label="Error severity"
                            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 font-body-sm text-body-sm"
                            value={errSev[item.id] ?? "minor"}
                            onChange={(e) => setErrSev((m) => ({ ...m, [item.id]: e.target.value }))}
                          >
                            <option value="minor">Minor −{SEVERITY_POINTS.minor}</option>
                            <option value="moderate">Moderate −{SEVERITY_POINTS.moderate}</option>
                            <option value="major">Major −{SEVERITY_POINTS.major}</option>
                          </select>
                          <button
                            className="inline-flex min-h-11 items-center rounded-lg border border-outline-variant px-3.5 font-label-sm text-label-sm hover:bg-surface-container-low disabled:opacity-45"
                            disabled={!(errTags[item.id]?.length)}
                            onClick={async () => {
                              const severity = (errSev[item.id] ?? "minor") as "minor" | "moderate" | "major";
                              const tags = errTags[item.id] ?? [];
                              try {
                                await addWorkoutError(item.id, { tags, severity });
                                setLoggedErrors((list) => [...list, { id: `local-${Date.now()}`, itemId: item.id, tags, severity, deduction: SEVERITY_POINTS[severity] ?? 2 }]);
                                setErrTags((m) => ({ ...m, [item.id]: [] }));
                                toast("Error logged");
                              } catch (e) {
                                toast(e instanceof Error ? e.message : "Could not log error");
                              }
                            }}
                          >
                            {t("logError")}
                          </button>
                        </div>
                        {itemErrors.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {itemErrors.map((e) => (
                              <span key={e.id} className="rounded-full bg-tertiary-fixed px-2.5 py-0.5 font-label-sm text-label-sm text-on-tertiary-fixed-variant">
                                {e.tags.join(", ")} · {e.severity} −{e.deduction}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {(b.plan ?? []).map((s, i) => {
                  const done = stepsDone[i];
                  return (
                    <button
                      key={i}
                      onClick={() => {
                        const next = [...stepsDone];
                        next[i] = !next[i];
                        setStepsDone(next);
                        if (!done) void completePlanStep(b.id, i, s.title);
                      }}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-colors",
                        done ? "border-primary-container bg-primary-fixed/40" : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low"
                      )}
                    >
                      <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-label-sm text-label-sm", done ? "bg-primary-container text-on-primary" : "border border-outline-variant text-on-surface-variant")}>
                        {done ? <span className="material-symbols-outlined text-[14px]">check</span> : i + 1}
                      </span>
                      <span>
                        <span className="block font-label-lg text-label-lg text-on-surface">{s.title}</span>
                        {s.detail && <span className="mt-0.5 block font-body-sm text-body-sm text-on-surface-variant">{s.detail}</span>}
                      </span>
                    </button>
                  );
                })}
                {(b.plan ?? []).length === 0 && <p className="font-body-sm text-body-sm text-on-surface-variant">No plan set for this session yet.</p>}
              </div>
            )}
          </section>

          </div>
          <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-36">
            <section aria-label="Customer Summary" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-fixed text-primary"><span className="material-symbols-outlined">person</span></span>
                <div className="min-w-0">
                  <p className="font-label-lg text-label-lg text-on-surface">{b.name}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{sv.name} ({b.duration} min) · {MODE_LABEL[b.mode]}</p>
                </div>
              </div>
              <div className="mt-3 space-y-1.5 font-body-sm text-body-sm text-on-surface-variant">
                <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-primary">location_on</span>{b.address}</p>
                <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-primary">schedule</span>{fmtDate(b.date)} · {fmtSlot(b.time)}</p>
                <p className="flex items-center gap-2"><span className="material-symbols-outlined text-[16px] text-primary">payments</span>{b.payment.status === "paid" ? "Online Paid (UPI)" : "Pay after service"}</p>
              </div>
              <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant px-3.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]">
                <span className="material-symbols-outlined text-[16px] text-primary">call</span>Call customer
              </a>
            </section>
          <section className="flex flex-col gap-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-on-surface">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{t("serviceChecklist")}</h2>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-primary">{checked.length} / {sv.checklist.length}</span>
            </div>
            <div className="flex flex-col divide-y divide-outline-variant/60">
              {sv.checklist.map((c) => (
                <label key={c} className="group flex cursor-pointer items-center gap-3.5 py-3.5 first:pt-0 last:pb-0">
                  <input
                    type="checkbox"
                    checked={checked.includes(c)}
                    onChange={() => setChecked(checked.includes(c) ? checked.filter((x) => x !== c) : [...checked, c])}
                    className="h-5 w-5 cursor-pointer rounded border-outline-variant text-primary-container focus:ring-2 focus:ring-primary-container"
                  />
                  <span className="font-body-md text-body-md text-on-surface transition-colors group-hover:text-primary">{c}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <label className="font-label-lg text-label-lg text-on-surface" htmlFor="session-notes">Session Notes</label>
              <input id="session-notes" className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" placeholder="Add mobility observations or next-visit focus..." value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div>
              <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-label-lg text-label-lg text-on-surface transition-all hover:bg-surface-container-low active:scale-[0.98]">
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void pickPhotos(e.target.files)} />
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>photo_camera</span>
                <span>{photoBusy ? "Uploading…" : t("addPhoto")}</span>
              </label>
              {photos.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {photos.map((url, i) => (
                    <span key={`${url}-${i}`} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-16 w-16 rounded-lg border border-outline-variant object-cover" />
                      <button aria-label="Remove photo" className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center rounded-full bg-inverse-surface text-sm text-inverse-on-surface shadow" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>✕</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
          </div>
          </div>
        </main>
        <div className="fixed bottom-0 left-0 right-0 z-[60] border-t border-inverse-primary/15 bg-inverse-surface/95 px-4 py-3 backdrop-blur-sm sm:px-5" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
          <div className="mx-auto max-w-[1400px]">
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                className="col-span-2 flex h-14 min-w-0 items-center justify-center gap-2 rounded-lg bg-primary-container px-3 font-label-lg text-label-lg text-on-primary transition-all hover:bg-primary active:scale-[0.98] sm:col-span-1 sm:flex-1"
                disabled={busy}
                onClick={async () => {
                  // Starting (from "arrived") mints the customer's end OTP
                  // server-side — await it so the OTP exists before the
                  // customer is asked for it on the report screen.
                  try {
                    if (b.status === "arrived") { await startService(b.id); await s.refresh?.(); }
                    setStage("report");
                  } catch (e) {
                    toast(e instanceof Error && e.message ? e.message : "Could not start the session — try again");
                  }
                }}
              >
                <span>{t("completeSession")} →</span>
              </button>
              <button
                className="flex h-14 min-w-0 items-center justify-center gap-2 rounded-lg border border-error bg-error-container/10 px-2 font-label-lg text-label-lg text-on-error-container hover:bg-error-container/20 active:scale-[0.98] sm:flex-1"
                onClick={() => setCancelOpen(true)}
              >
                <span className="material-symbols-outlined shrink-0 text-[18px]">warning</span>
                <span className="min-w-0 truncate">Emergency Cancel</span>
              </button>
              <button
                className="flex h-14 min-w-0 items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-2 font-label-lg text-label-lg text-on-surface-variant hover:bg-surface-container-low active:scale-[0.98] sm:flex-1"
                onClick={() => setNoShowOpen(true)}
              >
                <span className="material-symbols-outlined shrink-0 text-[18px]">report</span>
                <span className="min-w-0 truncate">No-show</span>
              </button>
            </div>
          </div>
        </div>

        {cancelOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-on-surface/50 backdrop-blur-sm" onClick={() => setCancelOpen(false)}>
            <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Emergency Cancel</h3>
                <button className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setCancelOpen(false)} aria-label="Close">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                Cancelling will mark this session as cancelled. Only do this for a genuine emergency.
              </p>
              <div className="space-y-3">
                <label className="block font-label-sm text-label-sm text-on-surface">Reason</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container"
                  placeholder="e.g. Customer unwell, equipment failure, safety concern…"
                />
              </div>
              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => setCancelOpen(false)}
                  className="flex-1 rounded-lg border border-outline-variant px-4 py-3 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low"
                >
                  Keep session
                </button>
                <button
                  disabled={busy || !cancelReason.trim()}
                  onClick={handleCancelEmergency}
                  className="flex-1 rounded-lg px-4 py-3 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40 disabled:opacity-45"
                >
                  {busy ? "Cancelling…" : "Confirm cancel"}
                </button>
              </div>
            </div>
          </div>
        )}
        {noShowOpen && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-on-surface/50 backdrop-blur-sm" onClick={() => setNoShowOpen(false)}>
            <div className="w-full max-w-md rounded-xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Mark No-show</h3>
                <button className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setNoShowOpen(false)} aria-label="Close">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
                Marking as no-show will cancel the session. If already paid, it will be flagged for refund review.
              </p>
              <div className="space-y-3">
                <label className="block font-label-sm text-label-sm text-on-surface">Reason</label>
                <textarea
                  value={noShowReason}
                  onChange={(e) => setNoShowReason(e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container"
                  placeholder="e.g. Customer not home, phone unreachable…"
                />
              </div>
              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => setNoShowOpen(false)}
                  className="flex-1 rounded-lg border border-outline-variant px-4 py-3 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low"
                >
                  Keep session
                </button>
                <button
                  disabled={busy || !noShowReason.trim()}
                  onClick={handleNoShow}
                  className="flex-1 rounded-lg px-4 py-3 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40 disabled:opacity-45"
                >
                  {busy ? "Marking…" : "Confirm no-show"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ---------- t5: complete & report (completed, report stage) ---------- */
  if (stage === "report") {
    return (
      <div className="flex flex-col">
        <BackBar title={t("completeReport")} step="Step 5 of 5" />
        <main className="flex-1 space-y-6 px-5 pb-28 pt-2">
          <section aria-label="Session Summary" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">Session Summary</span>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">{sv.name} ({b.duration} min)</h2>
                <p className="font-body-md text-body-md text-on-surface-variant">{b.name} · {b.area}</p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container text-primary">
                <span className="material-symbols-outlined">physical_therapy</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-outline-variant/60 pt-3.5">
              <div className="flex items-center gap-2 text-on-surface-variant">
                <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
                <span className="font-body-sm text-body-sm tabular-nums">Duration: {b.duration}m · {pendingPay ? "Pay after service" : "Online Paid (UPI)"}</span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed/60 px-2 py-0.5 font-label-sm text-label-sm text-primary">
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                Verified
              </span>
            </div>
          </section>
          <section aria-label="Completion OTP" className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-container/10 text-primary-container">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>shield</span>
              </div>
              <div className="space-y-1">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">End OTP</h2>
                <p className="font-body-sm text-body-sm leading-relaxed text-on-surface-variant">Ask the customer for the 4-digit <strong>end</strong> code on their live booking screen (it is different from the arrival OTP) to close the visit. The session can only end with this code.</p>
              </div>
            </div>
            <div className="pt-1">
              <OtpDigits label="4-digit completion OTP" value={otp2} onChange={setOtp2} filled />
            </div>
          </section>
          <section aria-label="Session Report Form" className="space-y-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Session Report</h2>
              <span className="font-label-sm text-label-sm text-on-surface-variant">Auto-saved</span>
            </div>
            <div className="space-y-1.5">
              <label className="block font-label-lg text-label-lg text-on-surface" htmlFor="work-done">Work Done</label>
              <textarea id="work-done" rows={4} className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="Describe what was performed…" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="block font-label-lg text-label-lg text-on-surface" htmlFor="feedback-note">Customer Feedback Note</label>
              <input id="feedback-note" className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20" placeholder="e.g. Felt noticeable relief in lower back stiffness" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="block font-label-lg text-label-lg text-on-surface" htmlFor="followup-select">Follow-up Recommendation</label>
              <div className="relative">
                <select id="followup-select" value={followup} onChange={(e) => setFollowup(e.target.value)} className="w-full appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 pr-10 font-body-md text-body-md text-on-surface focus:border-primary-container focus:ring-2 focus:ring-primary-container/20">
                  <option value="3-days">Follow-up in 3 days</option>
                  <option value="7-days">Follow-up in 7 days</option>
                  <option value="14-days">Follow-up in 2 weeks</option>
                  <option value="completed">Program completed — no follow-up needed</option>
                </select>
                <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">expand_more</span>
              </div>
            </div>
            <div className="pt-1">
              <label className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/60 px-4 py-3.5 transition-colors hover:bg-surface-container-low active:scale-[0.99]">
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void pickPhotos(e.target.files)} />
                <span className="material-symbols-outlined text-primary-container">add_a_photo</span>
                <span className="font-label-lg text-label-lg text-on-surface">{photoBusy ? "Uploading…" : photos.length ? `${photos.length} photo(s) attached — tap to add more` : t("addPhoto")}</span>
              </label>
              {photos.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {photos.map((url, i) => (
                    <span key={`${url}-${i}`} className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-16 w-16 rounded-lg border border-outline-variant object-cover" />
                      <button aria-label="Remove photo" className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center rounded-full bg-inverse-surface text-sm text-inverse-on-surface shadow" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>✕</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>
        <div className="fixed bottom-0 left-0 right-0 z-[60] mx-auto max-w-[1400px] bg-surface/95 px-5 py-3.5 backdrop-blur-sm" style={{ paddingBottom: "calc(0.875rem + env(safe-area-inset-bottom))" }}>
          <button
            disabled={otp2.length !== 4 || checked.length === 0 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const geo = await tryGetGeo();
                await completeService(b.id, {
                  checklist: checked,
                  notes: notes || "Session completed without issues.",
                  otp: otp2,
                  collected: undefined,
                  photos: photos.length ? photos : undefined,
                  geo,
                });
                setStage(pendingPay ? "pay" : "flow");
                if (!pendingPay) await markDeparted(b.id);
                toast("Report submitted · service completed");
              } catch (e) {
                const msg = e instanceof Error ? e.message : "";
                toast(msg && msg !== "wrong_otp" ? msg : "Wrong or expired end OTP — ask the customer for the end code on their booking screen");
              } finally {
                setBusy(false);
              }
            }}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary shadow-sm transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-45"
          >
            <span>{busy ? "Submitting…" : "Submit Report & Continue"}</span>
            <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
          </button>
          {checked.length === 0 && <p className="mt-2 text-center text-[0.7rem] text-on-surface-variant">Select at least one checklist item.</p>}
        </div>
      </div>
    );
  }

  /* ---------- t6: payment collection (completed + pending) ---------- */
  if (stage === "pay" && pendingPay) {
    return (
      <div className="flex flex-col">
        <BackBar title={t("paymentCollection")} step="Step 6 of 6" />
        <main className="flex flex-1 flex-col gap-5 px-5 pb-28 pt-2">
          <section className="flex flex-col gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex flex-col gap-1">
              <span className="font-label-sm text-label-sm tracking-wider text-primary">SESSION COMPLETED</span>
              <h2 className="font-headline-md text-headline-md text-on-surface">{sv.name} ({b.duration} min)</h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{b.name} · {b.area}, Rourkela</p>
            </div>
            <div className="h-px w-full bg-outline-variant/60" />
            <div className="flex items-baseline justify-between">
              <span className="font-body-md text-body-md text-on-surface-variant">Session Total</span>
              <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{inr(b.price - b.discount)}</span>
            </div>
            <div className="flex flex-col gap-2 rounded-lg bg-surface-container-low p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-body-sm text-on-surface-variant">Your Share ({payPct}%)</span>
                <span className="font-label-lg text-label-lg font-bold tabular-nums text-primary">{inr(Math.round((b.price - b.discount) * (payPct / 100)))}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body-sm text-body-sm text-on-surface-variant">Platform & Ops ({100 - payPct}%)</span>
                <span className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">{inr(Math.round((b.price - b.discount) * ((100 - payPct) / 100)))}</span>
              </div>
            </div>
          </section>
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="font-label-lg text-label-lg text-on-surface">Pay After Service</h3>
              <span className="font-label-sm text-label-sm text-on-surface-variant">Select status</span>
            </div>
            <div aria-label="Payment Status" className="flex flex-col gap-3" role="radiogroup">
              <div className={cn("cursor-pointer rounded-xl bg-surface-container-lowest p-4 transition-all", payStatus === "collected" ? "border-2 border-primary-container" : "border border-outline-variant")} onClick={() => setPayStatus("collected")}>
                <div className="flex min-h-[32px] items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                    <span className="font-body-md text-body-md font-semibold text-on-surface">Collected</span>
                  </div>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-primary-container">
                    <span className={cn("h-2.5 w-2.5 rounded-full", payStatus === "collected" ? "bg-primary-container" : "bg-transparent")} />
                  </span>
                </div>
                {payStatus === "collected" && (
                  <div className="mt-3.5 flex flex-wrap gap-2 border-t border-outline-variant/50 pt-3">
                    {(["upi", "cash"] as const).map((m) => (
                      <button
                        key={m}
                        onClick={(e) => { e.stopPropagation(); setPayMethod(m); }}
                        className={cn("inline-flex min-h-11 items-center rounded-lg px-4 font-label-lg text-label-lg transition-colors", payMethod === m ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container")}
                      >
                        {m.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className={cn("flex min-h-[56px] cursor-pointer items-center justify-between rounded-xl bg-surface-container-lowest p-4 transition-all", payStatus === "pending" ? "border-2 border-tertiary-container" : "border border-outline-variant")} onClick={() => setPayStatus("pending")}>
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-tertiary">schedule</span>
                  <span className="font-body-md text-body-md font-medium text-on-surface">Pending (Escalate to Owner)</span>
                </div>
                <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-outline-variant">
                  <span className={cn("h-2.5 w-2.5 rounded-full", payStatus === "pending" ? "bg-tertiary-container" : "bg-transparent")} />
                </span>
              </div>
            </div>
            <div className="mt-1 flex items-start gap-2.5 rounded-lg border border-outline-variant/70 bg-surface-container-low px-3.5 py-3">
              <span className="material-symbols-outlined mt-0.5 shrink-0 text-[20px] text-surface-tint">info</span>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Online-paid visits (Razorpay/UPI) are auto-verified.</p>
            </div>
          </section>
        </main>
        <div className="fixed bottom-0 left-0 right-0 z-[60] bg-surface/95 px-5 py-4 backdrop-blur-sm" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
          <div className="mx-auto max-w-[1400px]">
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  if (payStatus === "collected") await markPaid(b.id, payMethod);
                  await markDeparted(b.id);
                  toast("Payment recorded · job finished");
                } catch {
                  toast("Could not record payment");
                } finally {
                  setBusy(false);
                }
              }}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-45"
            >
              <span>{busy ? "Recording…" : "Confirm Payment & Finish"}</span>
              <span className="material-symbols-outlined text-[20px]">check</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- done / departed ---------- */
  return (
    <div className="space-y-5 px-5 pb-36 pt-4">
      <BackBar title="Job Complete" />
      <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 text-center shadow-sm">
        <span className="material-symbols-outlined mx-auto text-[48px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        <h2 className="mt-2 font-headline-md text-headline-md text-on-surface">Job complete</h2>
        <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{sv.name} · {b.name}</p>
        <div className="mt-5 grid grid-cols-2 gap-3 text-center text-sm">
          <div className="rounded-xl bg-surface-container-low p-3">
            <p className="text-xs text-on-surface-variant">On site</p>
            <p className="font-semibold text-on-surface">{b.arrivedAt && b.departedAt ? `${Math.round((b.departedAt - b.arrivedAt) / 60000)} min` : "—"}</p>
          </div>
          <div className="rounded-xl bg-surface-container-low p-3">
            <p className="text-xs text-on-surface-variant">Earned (60%)</p>
            <p className="font-semibold text-on-surface">{inr(Math.round((b.price - b.discount) * 0.6))}</p>
          </div>
        </div>
        {b.payoutHold && (
          <p className="mt-4 rounded-xl bg-tertiary-fixed p-3 text-left text-sm text-on-tertiary-fixed-variant">
            Payout held for owner review{b.disputeFlag ? " — customer raised a concern" : ""}. The owner will release it after checking the session report.
          </p>
        )}
        {b.report && (
          <p className="mt-4 rounded-xl bg-surface-container-low p-3 text-left text-sm text-on-surface">“{b.report.notes}”</p>
        )}
        <div className="mt-4 flex gap-2">
          <Link href={`/review/${b.id}`} className="flex min-h-11 flex-1 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest px-4 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]">
            Preview feedback
          </Link>
          <Link href="/trainer/earnings" className="flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary-container px-4 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary active:scale-[0.98]">
            View earnings
          </Link>
        </div>
      </section>
    </div>
  );
}
