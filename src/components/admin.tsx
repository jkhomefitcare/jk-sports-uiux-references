"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { Avatar, Drawer, Stars, StatusBadge, toast } from "./ui";
import { assignTrainer, cancelBooking, confirmBooking, dataMode, forceEndSession, listExercises, markPaid, setSessionPayoutHold, updateBookingPlan, upsertBookingWorkout, applyWorkoutPlanTemplate, listWorkoutPlanTemplates, useAdminData, type ExerciseRow, type WorkoutPlanTemplate } from "@/lib/api";
import { ExerciseVisual } from "@/components/ExerciseVisual";
import { rankTrainerCandidates } from "@/lib/trainer-candidates";
import { MODE_LABEL, TRAINERS } from "@/lib/data";
import { bookingTotal, getTrainer, serviceOf, trainerStatus, useNow } from "@/lib/store";
import { cn, fmtClock, fmtDate, fmtSlot, fmtTime, inr, whatsappLink } from "@/lib/utils";

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-headline-md text-headline-md text-on-surface">{title}</h1>
        {sub && <p className="mt-1 font-body-md text-body-md text-on-surface-variant">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Metric({ label, value, hint, tone = "default", icon }: { label: string; value: string | number; hint?: string; tone?: "default" | "alert" | "live" | "good"; icon?: ReactNode }) {
  return (
    <div className={cn("flex flex-col justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-4", tone === "alert" && "ring-1 ring-error", tone === "live" && "ring-1 ring-secondary")}>
      <div className="flex items-center justify-between text-on-surface-variant">
        <span className="font-label-sm text-label-sm">{label}</span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-container-low text-primary">{icon}</span>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{value}</span>
        {hint && <span className="font-label-sm text-label-sm text-on-surface-variant">{hint}</span>}
      </div>
    </div>
  );
}

export function LiveTimer({ startedAt, planned }: { startedAt: number; planned: number }) {
  const now = useNow(1000);
  const secs = now ? (now - startedAt) / 1000 : 0;
  const over = secs > planned * 60;
  const pct = Math.min(100, (secs / (planned * 60)) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className={cn("font-price-tabular text-price-tabular tabular-nums", over ? "text-error" : "text-on-surface")}>{fmtClock(secs)}</span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">of {planned} min planned{over ? " · overtime" : ""}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-surface-container-high"><div className={cn("h-2 rounded-full", over ? "bg-error" : "bg-primary")} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

function StatusPill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-label-sm text-label-sm", className)}>{children}</span>;
}

export function BookingDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const s = useAdminData();
  const [reassign, setReassign] = useState(false);
  const [planDraft, setPlanDraft] = useState<{ title: string; detail?: string }[]>([]);
  const [planBusy, setPlanBusy] = useState(false);
  const b = s.bookings.find((x) => x.id === id);

  // Sync the plan draft when the selected booking changes (adjust state during
  // render — avoids a setState-in-effect cascade).
  const [prevBookingId, setPrevBookingId] = useState(b?.id);
  type WorkoutDraftItem = { exerciseId?: string; name: string; category?: string; mediaUrl?: string | null; sets: string; reps: string; durationSec: string; restSec: string; cues: string };
  const [workoutDraft, setWorkoutDraft] = useState<WorkoutDraftItem[]>([]);
  const [workoutBusy, setWorkoutBusy] = useState(false);
  const [forceOpen, setForceOpen] = useState(false);
  const [forceReason, setForceReason] = useState("");
  const [forceBusy, setForceBusy] = useState(false);
  const [holdBusy, setHoldBusy] = useState(false);
  const [library, setLibrary] = useState<ExerciseRow[]>([]);
  const [pickId, setPickId] = useState("");
  const [templates, setTemplates] = useState<WorkoutPlanTemplate[]>([]);
  const [applyingTemplate, setApplyingTemplate] = useState<string | null>(null);
  useEffect(() => {
    if (!id) return;
    let alive = true;
    listExercises().then((rows) => { if (alive) setLibrary(rows); }).catch(() => {});
    listWorkoutPlanTemplates().then((rows) => { if (alive) setTemplates(rows); }).catch(() => {});
    return () => { alive = false; };
  }, [id]);
  if (prevBookingId !== b?.id) {
    setPrevBookingId(b?.id);
    setPlanDraft(b?.plan ?? []);
    setWorkoutDraft(
      b?.workout?.items?.length
        ? b.workout.items.map((i) => ({
            exerciseId: i.exerciseId ?? undefined,
            name: i.name,
            category: i.category,
            mediaUrl: i.mediaUrl ?? undefined,
            sets: i.sets != null ? String(i.sets) : "",
            reps: i.reps != null ? String(i.reps) : "",
            durationSec: i.durationSec != null ? String(i.durationSec) : "",
            restSec: i.restSec != null ? String(i.restSec) : "",
            cues: i.cues ?? "",
          }))
        : (b?.plan ?? []).map((p) => ({ name: p.title, category: "General", sets: "", reps: "", durationSec: "", restSec: "", cues: p.detail ?? "" })),
    );
  }
  const workoutLocked = Boolean(b?.workout?.items?.some((i) => i.trainerDoneAt || i.customerDoneAt));
  if (!b) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;
  const sv = serviceOf(b.service);
  const trRaw = s.trainers.find((x) => x.id === b.trainerId) ?? getTrainer(b.trainerId);
  const tr = trRaw ? { ...trRaw, color: (trRaw as { color?: string }).color ?? "#2f7563" } : undefined;
  const candSource = dataMode() === "http"
    ? s.trainers.filter((t) => t.status === "approved").map((t) => ({
        id: t.id, name: t.name, gender: t.gender, services: t.services, exp: t.exp,
        rating: t.rating ?? 0, reviews: t.reviews ?? 0, area: t.areas?.[0] ?? "Rourkela",
        areas: t.areas ?? [], color: "#2f7563", photo: t.photo,
      }))
    : TRAINERS.map((t) => ({ ...t, areas: [t.area] }));
  const cands = rankTrainerCandidates(b, candSource, s.bookings, s.offTrainers);
  const live = ["arrived", "in_service", "completed"].includes(b.status);

  const stPill = (st: "available" | "on_job" | "off") =>
    st === "available" ? "bg-primary-fixed text-on-primary-fixed-variant" : st === "on_job" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "bg-surface-container-high text-on-surface-variant";
  const stLabel = (st: "available" | "on_job" | "off") => (st === "available" ? "Available" : st === "on_job" ? "On a job" : "Off duty");

  return (
    <Drawer open={!!id} onClose={() => { setReassign(false); onClose(); }} title={`${b.id} · ${sv.name}`} width="max-w-2xl">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBadge status={b.status} />
          <span className="font-body-sm text-body-sm text-on-surface-variant">via {b.source} · {fmtTime(b.createdAt)}</span>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-headline-sm text-headline-sm text-on-surface">{b.name}</p>
              <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant tabular-nums">{b.phone}</p>
            </div>
            <div className="flex gap-2">
              <a className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" href={`tel:${b.phone.replace(/\s/g, "")}`}>
                <span className="material-symbols-outlined mr-1 align-[-4px] text-[16px]">call</span>Call
              </a>
              <a className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" target="_blank" rel="noreferrer" href={whatsappLink(b.phone, `Hi ${b.name.split(" ")[0]}, this is JK Home Fitcare regarding booking ${b.id}.`)}>
                <span className="material-symbols-outlined mr-1 align-[-4px] text-[16px]">chat</span>WhatsApp
              </a>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 font-body-md text-body-md">
            {[
              ["Date", `${fmtDate(b.date)}${b.sameDay ? " ⚡ same-day" : ""}`],
              ["Time", `${fmtSlot(b.time)} · ${b.duration} min`],
              ["Where", MODE_LABEL[b.mode]],
              ["Area", b.area],
              ["Therapist pref.", b.therapistPref === "any" ? "No preference" : b.therapistPref],
              ["Amount", `${inr(bookingTotal(b))}${b.coupon ? ` (${b.coupon})` : ""}`],
              ["Payment", b.payment.status === "paid" ? `Paid · ${b.payment.mode.toUpperCase()}` : "Pending"],
              ["Pain areas", b.painAreas.join(", ") || "—"],
            ].map(([k, v]) => (<div key={k}><dt className="font-label-sm text-label-sm text-on-surface-variant">{k}</dt><dd className="font-medium capitalize-first">{v}</dd></div>))}
            <div className="col-span-2"><dt className="font-label-sm text-label-sm text-on-surface-variant">Address</dt><dd className="font-medium">{b.address}</dd></div>
            {b.notes && <div className="col-span-2"><dt className="font-label-sm text-label-sm text-on-surface-variant">Customer notes</dt><dd className="rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm">{b.notes}</dd></div>}
          </dl>
        </div>

        {/* actions */}
        {b.status === "new" && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <p className="font-headline-sm text-headline-sm text-on-surface">Step 1 · Confirm this booking</p>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Call or WhatsApp the customer to confirm price, time and needs, then confirm.</p>
            <div className="mt-4 flex gap-2">
              <button className="rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary" onClick={() => { confirmBooking(b.id); toast("Confirmed · WhatsApp confirmation sent to customer"); }}>
                <span className="material-symbols-outlined mr-1 align-[-4px] text-[18px]">check</span>Confirm &amp; send WhatsApp
              </button>
              <button className="rounded-lg border border-outline-variant px-4 py-2 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => { cancelBooking(b.id); toast("Booking cancelled"); }}>Decline</button>
            </div>
          </div>
        )}

        {(b.status === "confirmed" || (b.status === "assigned" && reassign)) && (
          <div>
            <p className="mb-3 font-headline-sm text-headline-sm text-on-surface">{b.status === "confirmed" ? "Step 2 · Assign a trainer" : "Reassign trainer"}</p>
            <p className="-mt-2 mb-3 font-body-sm text-body-sm text-on-surface-variant">Trainers who offer {sv.name} first; others below marked “Not their service”.</p>
            {cands.length === 0 && (
              <p className="mb-3 rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-on-surface-variant">No approved trainers yet — approve an application in Care Team first, then they’ll appear here.</p>
            )}
            <div className="space-y-3">
              {cands.map(({ t, st, pref, load, areaMatch, serviceMatch }) => (
                <div key={t.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 transition-colors hover:border-primary-fixed-dim hover:bg-surface-container-low/40">
                  <div className="flex items-start gap-3.5">
                    <Avatar name={t.name} color={t.color ?? "#2f7563"} size={40} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-label-lg text-label-lg text-on-surface">{t.name} <span className="font-body-sm text-body-sm font-normal text-on-surface-variant">· {t.area}</span></p>
                        <span className="inline-flex items-center gap-1 font-label-lg text-label-lg text-on-surface tabular-nums">
                          <span className="material-symbols-outlined text-[16px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                          {t.rating}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                        <StatusPill className={stPill(st)}>{stLabel(st)}</StatusPill>
                        {!pref && <StatusPill className="bg-secondary-fixed text-on-secondary-fixed-variant">pref. mismatch</StatusPill>}
                        {!serviceMatch && <StatusPill className="bg-tertiary-fixed text-on-tertiary-fixed-variant">Not their service</StatusPill>}
                        {areaMatch && <StatusPill className="bg-primary-fixed text-on-primary-fixed-variant">Same area</StatusPill>}
                        <span className="text-on-surface-variant">· {t.exp} yrs · {t.reviews} reviews · {load} job{load === 1 ? "" : "s"} that day</span>
                      </div>
                      <div className="mt-2.5 flex justify-end">
                        <button className="rounded-lg bg-primary-container px-3.5 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" disabled={st === "off"} onClick={() => { assignTrainer(b.id, t.id); setReassign(false); toast(`${t.name} assigned · appears in their app now`); }}>Assign</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tr && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="flex items-center gap-3">
              <Avatar name={tr.name} color={tr.color} size={44} />
              <div><p className="font-label-sm text-label-sm text-on-surface-variant">Assigned trainer</p><p className="font-label-lg text-label-lg text-on-surface">{tr.name}</p><p className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">{tr.phone}</p></div>
            </div>
            <div className="flex gap-2">
              <a className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" target="_blank" rel="noreferrer" href={whatsappLink(tr.phone, `Hi ${tr.name.split(" ")[0]}, a new job has been assigned to you on JK Home Fitcare (booking ${b.id}). Open your Trainer App > Today for visit details. — JK Home Fitcare`)}>
                <span className="material-symbols-outlined mr-1 align-[-4px] text-[16px]">chat</span>WhatsApp trainer
              </a>
              {b.status === "assigned" && <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setReassign(!reassign)}>Reassign</button>}
              {["assigned", "arrived", "in_service", "completed"].includes(b.status) && <Link href={`/trainer?as=${tr.id}`} className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary">Open in Trainer App →</Link>}
            </div>
          </div>
        )}

        {["confirmed", "assigned", "arrived", "in_service"].includes(b.status) && (
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-semibold">Workout routine</p>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-primary">{workoutDraft.length} exercises{b.workout ? ` · form score ${b.workout.score.formScore}/100` : ""}</span>
            </div>
            <p className="mb-3 text-sm text-sage-600">Build the routine from the exercise library — sets/reps/duration/cues the trainer and customer will check off together. Saving converts any legacy session plan.</p>
            {workoutLocked && (
              <p className="mb-3 rounded-lg bg-tertiary-fixed/60 px-3 py-2 text-sm text-on-tertiary-fixed-variant">Workout already started (items checked off) — edits are locked.</p>
            )}
            {!workoutLocked && templates.length > 0 && (
              <div className="mb-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="font-label-sm text-label-sm text-on-surface">Apply a saved plan template</p>
                  <span className="text-xs text-on-surface-variant">Replaces the draft routine with the template’s exercises</span>
                </div>
                <div className="space-y-2">
                  {templates.map((t) => (
                    <div key={t.id} className="rounded-lg border border-outline-variant bg-surface-container-lowest p-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <p className="font-label-sm text-label-sm text-on-surface truncate">{t.name}</p>
                        <p className="text-xs text-on-surface-variant truncate">{t.category} · {t.dayCount} day{ t.dayCount === 1 ? "" : "s" }/wk{t.isActive ? "" : " · inactive"}</p>
                      </div>
                      <button
                        className="rounded-lg border border-outline-variant px-2 py-1 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low disabled:opacity-45"
                        disabled={applyingTemplate === t.id}
                        onClick={async () => {
                          setApplyingTemplate(t.id);
                          try {
                            await applyWorkoutPlanTemplate(b.id, t.id);
                            toast(`Applied “${t.name}” · refresh to see items`);
                            await s.refresh?.();
                          } catch (e) {
                            toast(e instanceof Error ? e.message : "Could not apply plan");
                          } finally { setApplyingTemplate(null); }
                        }}
                      >
                        {applyingTemplate === t.id ? "Applying…" : "Apply"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              {workoutDraft.map((item, i) => (
                <div key={i} className="rounded-xl border border-sage-100 p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-fixed font-label-sm text-label-sm text-primary">{i + 1}</span>
                    <ExerciseVisual mediaUrl={item.mediaUrl} category={item.category} name={item.name} imgClassName="h-11 w-16" className="w-16 shrink-0" />
                    <input className="input flex-1" value={item.name} disabled={workoutLocked} onChange={(e) => setWorkoutDraft(workoutDraft.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="Exercise name" />
                    {!workoutLocked && (
                      <>
                        <button className="btn btn-ghost btn-sm" aria-label="Move up" onClick={() => { if (i === 0) return; const n = [...workoutDraft]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; setWorkoutDraft(n); }}>↑</button>
                        <button className="btn btn-ghost btn-sm" aria-label="Move down" onClick={() => { if (i === workoutDraft.length - 1) return; const n = [...workoutDraft]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; setWorkoutDraft(n); }}>↓</button>
                        <button className="btn btn-ghost btn-sm" aria-label="Remove exercise" onClick={() => setWorkoutDraft(workoutDraft.filter((_, j) => j !== i))}>✕</button>
                      </>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {([["sets", "Sets"], ["reps", "Reps"], ["durationSec", "Dur (s)"], ["restSec", "Rest (s)"]] as const).map(([k, label]) => (
                      <label key={k} className="text-xs text-sage-600">{label}
                        <input type="number" min={0} className="input mt-1" disabled={workoutLocked} value={item[k]} onChange={(e) => setWorkoutDraft(workoutDraft.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} />
                      </label>
                    ))}
                  </div>
                  <input className="input mt-2" value={item.cues} disabled={workoutLocked} placeholder="Postural cues (optional)" onChange={(e) => setWorkoutDraft(workoutDraft.map((x, j) => (j === i ? { ...x, cues: e.target.value } : x)))} />
                </div>
              ))}
              {workoutDraft.length === 0 && <p className="text-sm text-sage-600">No exercises yet — add from the library below.</p>}
            </div>
            {!workoutLocked && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <select className="input max-w-xs flex-1" value={pickId} onChange={(e) => setPickId(e.target.value)} aria-label="Pick exercise from library">
                  <option value="">Pick from exercise library…</option>
                  {library.map((ex) => <option key={ex.id} value={ex.id}>{ex.category} · {ex.name}</option>)}
                </select>
                {pickId && (() => {
                  const picked = library.find((e) => e.id === pickId);
                  return picked ? <ExerciseVisual mediaUrl={picked.mediaUrl} category={picked.category} name={picked.name} subcategory={picked.subcategory} cues={picked.cues} imgClassName="h-14 w-24" className="w-24 shrink-0" /> : null;
                })()}
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    const ex = library.find((e) => e.id === pickId);
                    if (!ex) return toast("Pick an exercise first");
                    setWorkoutDraft([...workoutDraft, { exerciseId: ex.id, name: ex.name, category: ex.category, mediaUrl: ex.mediaUrl ?? undefined, sets: "", reps: "", durationSec: "", restSec: "", cues: ex.cues ?? "" }]);
                    setPickId("");
                  }}
                >
                  + Add exercise
                </button>
              </div>
            )}
            {!workoutLocked && (
              <div className="mt-3 flex gap-2">
                <button
                  className="btn btn-primary btn-sm flex-1"
                  disabled={workoutBusy}
                  onClick={async () => {
                    const items = workoutDraft.filter((x) => x.name.trim()).map((x) => ({
                      exerciseId: x.exerciseId || undefined,
                      mediaUrl: x.mediaUrl || undefined,
                      name: x.name.trim(),
                      sets: x.sets ? Number(x.sets) : null,
                      reps: x.reps ? Number(x.reps) : null,
                      durationSec: x.durationSec ? Number(x.durationSec) : null,
                      restSec: x.restSec ? Number(x.restSec) : null,
                      cues: x.cues.trim() || undefined,
                    }));
                    if (!items.length) return toast("Add at least one exercise");
                    setWorkoutBusy(true);
                    try {
                      await upsertBookingWorkout(b.id, { title: "Session workout", items });
                      toast("Workout saved — visible in trainer + customer apps");
                      await s.refresh?.();
                    } catch (e) {
                      toast(e instanceof Error ? e.message : "Could not save workout");
                    } finally {
                      setWorkoutBusy(false);
                    }
                  }}
                >
                  {workoutBusy ? "Saving…" : "Save workout"}
                </button>
              </div>
            )}
          </div>
        )}

        {b && ["assigned", "arrived", "in_service"].includes(b.status) && !b.workout && (
          <div className="card p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-semibold">Session plan · command lines</p>
              <span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-primary">{planDraft.filter((x) => x.title.trim()).length} steps</span>
            </div>
            <p className="mb-3 text-sm text-sage-600">What the trainer must tell / perform with this customer — shown step-by-step in their app during the session.</p>
            <div className="space-y-2">
              {planDraft.map((step, i) => (
                <div key={i} className="rounded-xl border border-sage-100 p-3">
                  <input
                    className="input mb-2"
                    placeholder="Step title — e.g. Warm-up + mobility"
                    value={step.title}
                    onChange={(e) => setPlanDraft(planDraft.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
                  />
                  <div className="flex gap-2">
                    <input
                      className="input flex-1"
                      placeholder="Detail / command line (optional)"
                      value={step.detail ?? ""}
                      onChange={(e) => setPlanDraft(planDraft.map((x, j) => (j === i ? { ...x, detail: e.target.value } : x)))}
                    />
                    <button className="btn btn-ghost btn-sm shrink-0" onClick={() => setPlanDraft(planDraft.filter((_, j) => j !== i))} aria-label="Remove step">✕</button>
                  </div>
                </div>
              ))}
            </div>
            <button
              className="btn btn-ghost btn-sm mt-3"
              onClick={() => setPlanDraft([...planDraft, { title: "" }])}
            >
              + Add step
            </button>
            <div className="mt-3 flex gap-2">
              <button
                className="btn btn-primary btn-sm flex-1"
                disabled={planBusy}
                onClick={async () => {
                  const steps = planDraft.filter((x) => x.title.trim()).map((x) => ({ title: x.title.trim(), detail: x.detail?.trim() || undefined }));
                  setPlanBusy(true);
                  try {
                    await updateBookingPlan(b.id, steps);
                    toast("Session plan saved — visible in trainer app");
                  } catch {
                    toast("Could not save plan");
                  } finally {
                    setPlanBusy(false);
                  }
                }}
              >
                Save plan
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPlanDraft(b.plan ?? [])}>Reset</button>
            </div>
          </div>
        )}

        {live && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <p className="mb-3 flex items-center gap-2 font-label-lg text-label-lg text-on-surface"><span className="live-dot" /> LIVE · {b.status === "in_service" ? "Service in progress" : b.status === "arrived" ? "Trainer on site, not started" : "Service done, awaiting departure"}</p>
            {b.status === "in_service" && b.startedAt && <LiveTimer startedAt={b.startedAt} planned={b.duration} />}
            <div className="mt-3 grid grid-cols-3 gap-2 text-center font-body-sm text-body-sm">
              {[["Arrived", b.arrivedAt], ["Started", b.startedAt], ["Completed", b.completedAt]].map(([l, v]) => (
                <div key={l as string} className="rounded-xl bg-surface-container-low p-2"><p className="text-on-surface-variant">{l as string}</p><p className="font-semibold text-on-surface">{v ? fmtTime(v as number) : "—"}</p></div>
              ))}
            </div>
            {(b.disputeFlag || b.payoutHold || b.customerConfirmedAt) && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {b.disputeFlag && <span className="rounded bg-error-container px-2 py-1 font-label-sm text-label-sm text-error">Customer dispute — payout held</span>}
                {!b.disputeFlag && b.payoutHold && <span className="rounded bg-tertiary-fixed px-2 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">Payout held for review</span>}
                {b.customerConfirmedAt && <span className="rounded bg-primary-fixed px-2 py-1 font-label-sm text-label-sm text-primary">Customer confirmed receipt</span>}
                {!b.customerConfirmedAt && ["completed", "departed"].includes(b.status) && <span className="rounded bg-surface-container px-2 py-1 font-label-sm text-label-sm text-on-surface-variant">Awaiting customer confirmation</span>}
              </div>
            )}
            {["arrived", "in_service", "completed"].includes(b.status) && (
              <div className="mt-4 border-t border-outline-variant/60 pt-4">
                {!forceOpen ? (
                  <button
                    className="rounded-lg border border-error/50 px-3 py-2 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40"
                    onClick={() => setForceOpen(true)}
                  >
                    Force end session (owner)
                  </button>
                ) : (
                  <div className="space-y-2">
                    <label className="block font-label-sm text-label-sm text-on-surface">Reason (required, audit-logged)</label>
                    <textarea
                      value={forceReason}
                      onChange={(e) => setForceReason(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body-sm text-body-sm text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
                      placeholder="e.g. Trainer unreachable at planned end, customer asked to end…"
                    />
                    <p className="font-body-xs text-body-xs text-on-surface-variant">Force-ending always holds payout — release it below only after review.</p>
                    <div className="flex gap-2">
                      <button className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low" onClick={() => { setForceOpen(false); setForceReason(""); }}>
                        Keep session
                      </button>
                      <button
                        disabled={forceBusy || forceReason.trim().length < 3}
                        className="rounded-lg bg-error px-3 py-2 font-label-sm text-label-sm text-on-error transition-colors hover:bg-error/90 disabled:opacity-45"
                        onClick={async () => {
                          setForceBusy(true);
                          try {
                            await forceEndSession(b.id, forceReason.trim());
                            toast("Session force-ended · payout held for review");
                            setForceOpen(false); setForceReason("");
                            await s.refresh?.();
                          } catch (e) {
                            toast(e instanceof Error ? e.message : "Could not force-end session");
                          } finally { setForceBusy(false); }
                        }}
                      >
                        {forceBusy ? "Ending…" : "Confirm force end"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            {["completed", "departed"].includes(b.status) && (
              <div className="mt-3">
                <button
                  disabled={holdBusy}
                  className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-45"
                  onClick={async () => {
                    setHoldBusy(true);
                    try {
                      await setSessionPayoutHold(b.id, !b.payoutHold, b.payoutHold ? "Owner reviewed — releasing hold" : "Owner review — holding payout");
                      toast(b.payoutHold ? "Payout hold released" : "Payout held");
                      await s.refresh?.();
                    } catch (e) {
                      toast(e instanceof Error ? e.message : "Could not update payout hold");
                    } finally { setHoldBusy(false); }
                  }}
                >
                  {holdBusy ? "Updating…" : b.payoutHold ? "Release payout hold (after review)" : "Hold payout"}
                </button>
              </div>
            )}
          </div>
        )}

        {b.report && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <p className="font-headline-sm text-headline-sm text-on-surface">Service report</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{b.report.checklist.map((c) => <span key={c} className="rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">✓ {c}</span>)}</div>
            <p className="mt-3 font-body-md text-body-md text-on-surface">“{b.report.notes}”</p>
            {b.arrivedAt && b.departedAt && (
              <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">On site {fmtTime(b.arrivedAt)} → {fmtTime(b.departedAt)} · <b>{Math.round((b.departedAt - b.arrivedAt) / 60000)} min</b> total · {b.endedBy === "owner" ? "force-ended by owner" : "end OTP verified"}{b.payoutHold ? " · payout held" : ""}</p>
            )}
          </div>
        )}

        {b.review && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <p className="flex items-center gap-2 font-label-lg text-label-lg text-on-surface">Customer review <Stars value={b.review.rating} /></p>
            <p className="mt-2 font-body-md text-body-md text-on-surface">{b.review.text || "No written feedback."}</p>
            <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">Punctuality {b.review.punctuality}/5 · Quality {b.review.quality}/5 · Behaviour {b.review.behaviour}/5</p>
          </div>
        )}

        {b.payment.status === "pending" && b.status !== "cancelled" && b.status !== "new" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div><p className="font-headline-sm text-headline-sm text-on-surface">Payment pending · {inr(bookingTotal(b))}</p><p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">Record a manual payment or send a reminder.</p></div>
            <div className="flex gap-2">
              <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => toast("WhatsApp payment reminder sent")}>Send reminder</button>
              <button className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => { markPaid(b.id, "upi"); toast("Marked paid (UPI)"); }}>Mark paid · UPI</button>
              <button className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => { markPaid(b.id, "cash"); toast("Marked paid (cash)"); }}>Cash</button>
            </div>
          </div>
        )}

        <div>
          <p className="mb-3 font-label-sm text-label-sm text-on-surface-variant">Activity log</p>
          <ol className="space-y-3 border-l-2 border-outline-variant pl-4">
            {b.timeline.map((t, i) => (
              <li key={i} className="relative font-body-sm text-body-sm text-on-surface"><span className="absolute -left-[1.4rem] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />{t.label}<span className="ml-2 text-on-surface-variant">{fmtTime(t.at)}</span></li>
            ))}
          </ol>
        </div>
      </div>
    </Drawer>
  );
}
