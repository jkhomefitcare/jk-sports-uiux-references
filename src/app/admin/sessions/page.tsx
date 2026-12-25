"use client";

import { useCallback, useEffect, useState } from "react";
import { Avatar, toast } from "@/components/ui";
import { forceEndSession } from "@/lib/api";
import { getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtTime } from "@/lib/utils";

interface LiveSession {
  id: string;
  bookingNo: string;
  customerName: string;
  serviceId: string;
  trainerId: string | null;
  startedAt: string | null;
  arrivedAt: string | null;
  plan: { title: string; detail?: string }[];
  stepsDone: number;
  workoutItems: { id: string; name: string; trainerDoneAt: string | null; customerDoneAt: string | null }[];
  trainerDone: number;
  customerDone: number;
  workoutTotal: number;
  qualityScore: number | null;
  qualityFlags: string[];
  plannedMin?: number;
  disputeFlag?: boolean;
  payoutHold?: boolean;
}

function fmtElapsed(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<LiveSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<string | null>(null);
  const [forceReason, setForceReason] = useState("");
  const [forceBusy, setForceBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/sessions", { cache: "no-store" });
      if (!res.ok) throw new Error("unauthorized");
      const j = await res.json();
      setSessions(j.sessions ?? []);
      setError(null);
    } catch {
      setError("Live feed unavailable — refresh to retry.");
    } finally {
      setLoaded(true);
    }
  }, []);

  // SSE: initial payload arrives immediately, heartbeats keep it alive.
  useEffect(() => {
    const es = new EventSource("/api/admin/sessions/stream");
    let tick = 0;
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (data.sessions) {
          setSessions(data.sessions);
          setError(null);
          setLoaded(true);
        }
        // On each heartbeat (every few ticks), do a fresh fetch to capture
        // any changes that happened server-side since the last push.
        tick += 1;
        if (tick % 3 === 0) void load();
      } catch {
        // ignore malformed frames
      }
    };
    es.onerror = () => {
      setError("Live feed disconnected — using manual refresh.");
      es.close();
    };
    return () => {
      es.close();
    };
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const live = sessions.filter((s) => s.startedAt);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Live Sessions</h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
            In-service visits · timer ticks live · SSE push enabled
          </p>
        </div>
        <div className="flex items-center gap-4 font-label-sm text-label-sm">
          <span className={cn("inline-flex items-center gap-1.5 text-secondary", loaded ? "" : "opacity-50")}>
            <span className="live-dot" /> LIVE · {live.length} session{live.length === 1 ? "" : "s"}
          </span>
          <button
            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low"
            onClick={() => void load()}
          >
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-error/30 bg-error-container/30 px-4 py-3 font-body-sm text-body-sm text-on-error-container">
          {error}
        </div>
      )}

      {loaded && live.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
          <p className="text-4xl"><span className="material-symbols-outlined text-[44px] text-on-surface-variant">sensors</span></p>
          <p className="mt-3 font-headline-sm text-headline-sm text-on-surface">No live sessions</p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            When a trainer scans a customer&apos;s QR, the session appears here with a live timer.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {live.map((s) => {
            const svc = serviceOf(s.serviceId) ?? { name: "Service" };
            const tr = s.trainerId ? getTrainer(s.trainerId) : null;
            const started = s.startedAt ? new Date(s.startedAt).getTime() : null;
            const elapsed = started !== null ? now - started : 0;
            const total = s.plan.length;
            const done = Math.min(s.stepsDone, total);
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const current = total > 0 && done < total ? s.plan[done] : null;
            const qScore = s.qualityScore ?? null;
            const qBad = qScore !== null && qScore < 60;
            return (
              <div
                key={s.id}
                className={cn(
                  "flex flex-col gap-4 rounded-xl border p-5",
                  qBad ? "border-error bg-error-container/20" : "border-outline-variant bg-surface-container-lowest",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full">
                      {qBad ? (
                        <span className="material-symbols-outlined text-[16px] text-error">warning</span>
                      ) : (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-primary-container" />
                      )}
                    </div>
                    {tr ? (
                      <Avatar name={tr.name} color={tr.color} size={42} />
                    ) : (
                      <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
                        <span className="material-symbols-outlined text-[20px]">person</span>
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-label-lg text-label-lg text-on-surface">{tr ? tr.name : "Unassigned"}</p>
                      <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{s.customerName} · {s.bookingNo}</p>
                    </div>
                  </div>
                  <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 font-label-sm text-label-sm", qBad ? "bg-error-container text-on-error-container" : "bg-secondary/15 text-secondary")}>
                    <span className="live-dot" /> Serving
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-4 py-3">
                  <div>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Elapsed{s.plannedMin ? ` of ${s.plannedMin} min planned` : ""}</p>
                    <p className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{fmtElapsed(elapsed)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-label-sm text-label-sm text-on-surface-variant">Started</p>
                    <p className="font-label-lg text-label-lg text-on-surface tabular-nums">{started !== null ? fmtTime(started) : "—"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg bg-surface-container-low px-3 py-2.5">
                  <span className="material-symbols-outlined shrink-0 text-[18px] text-primary-container">fitness_center</span>
                  <span className="truncate font-label-lg text-label-lg text-on-surface">{svc.name}</span>
                  {current && (
                    <span className="ml-auto shrink-0 rounded bg-primary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">
                      Step {done + 1}/{total}
                    </span>
                  )}
                </div>

                {total > 0 && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between font-label-sm text-label-sm">
                      <span className="text-on-surface-variant">Plan progress</span>
                      <span className="tabular-nums text-on-surface">{done}/{total} steps · {pct}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-surface-container-low">
                      <div
                        className="h-full rounded-full bg-primary-container transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {current && (
                      <p className="mt-2 truncate font-body-sm text-body-sm text-on-surface-variant">
                        <span className="font-semibold text-on-surface">Now:</span> {current.title}
                      </p>
                    )}
                  </div>
                )}

                {s.workoutTotal > 0 && (
                  <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container-low p-3">
                    <div className="mb-1.5 flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
                      <span>Workout items</span>
                      <span className="tabular-nums text-on-surface">
                        {s.trainerDone} trainer · {s.customerDone} customer / {s.workoutTotal}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1 h-2 overflow-hidden rounded-full bg-surface-container-low">
                        <div
                          className="h-full rounded-full bg-primary-container transition-all duration-700"
                          style={{ width: `${s.workoutTotal > 0 ? Math.round((s.trainerDone / s.workoutTotal) * 100) : 0}%` }}
                        />
                      </div>
                      <div className="flex-1 h-2 overflow-hidden rounded-full bg-surface-container-low">
                        <div
                          className="h-full rounded-full bg-secondary-container transition-all duration-700"
                          style={{ width: `${s.workoutTotal > 0 ? Math.round((s.customerDone / s.workoutTotal) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-body-xs text-body-xs text-on-surface-variant">
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-primary-container" /> Trainer done</span>
                      <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-secondary-container" /> Customer done</span>
                    </div>
                  </div>
                )}

                {qScore !== null && (
                  <div className="mt-3 rounded-lg border px-3 py-2.5">
                    <div className="flex items-center justify-between font-label-sm text-label-sm">
                      <span className={cn(qBad ? "text-error" : "text-on-surface-variant")}>Session quality</span>
                      <span className={cn("tabular-nums font-semibold", qBad ? "text-error" : "text-on-surface")}>{qScore}/100</span>
                    </div>
                    {s.qualityFlags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1 font-body-xs text-body-xs">
                        {s.qualityFlags.map((f) => (
                          <span key={f} className="rounded-full border border-error/40 px-2 py-0.5 text-error/90">
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <button
                  className="mt-auto rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low"
                  onClick={() => setOpen(s.id)}
                >
                  Open booking
                </button>
              </div>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-on-surface/50 backdrop-blur-sm sm:items-center" onClick={() => setOpen(null)}>
          <div className="w-full max-w-lg rounded-t-2xl bg-surface p-6 shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Live session</h3>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(null)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Session {sessions.find((x) => x.id === open)?.bookingNo ?? ""} — see the full booking, plan and timeline in Bookings.
            </p>
            <div className="mt-4 space-y-2 border-t border-outline-variant/60 pt-4">
              <label className="block font-label-sm text-label-sm text-on-surface">Force end this session (owner)</label>
              <textarea
                value={forceReason}
                onChange={(e) => setForceReason(e.target.value)}
                rows={2}
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body-sm text-body-sm text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
                placeholder="Reason required — e.g. Trainer unreachable, customer asked to end…"
              />
              <p className="font-body-xs text-body-xs text-on-surface-variant">Force-ending always holds payout for review in Bookings.</p>
              <button
                disabled={forceBusy || forceReason.trim().length < 3}
                className="w-full rounded-lg bg-error px-4 py-3 font-label-lg text-label-lg text-on-error transition-colors hover:bg-error/90 disabled:opacity-45"
                onClick={async () => {
                  const target = sessions.find((x) => x.id === open);
                  if (!target) return;
                  setForceBusy(true);
                  try {
                    await forceEndSession(target.id, forceReason.trim());
                    toast("Session force-ended · payout held for review");
                    setForceReason("");
                    setOpen(null);
                    await load();
                  } catch (e) {
                    toast(e instanceof Error ? e.message : "Could not force-end session");
                  } finally { setForceBusy(false); }
                }}
              >
                {forceBusy ? "Ending…" : "Force end & hold payout"}
              </button>
            </div>
            <a
              href={`/admin/bookings?q=${encodeURIComponent(sessions.find((x) => x.id === open)?.bookingNo ?? "")}`}
              className={cn("mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-3 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary")}
            >
              Go to Bookings
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
