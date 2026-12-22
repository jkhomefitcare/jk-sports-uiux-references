"use client";

import { useEffect, useState } from "react";
import { Avatar, toast } from "@/components/ui";
import { getTrainer } from "@/lib/store";
import { cn, fmtDate, fmtTime, inr } from "@/lib/utils";
import { getFollowUps, markFollowUpDone, type FollowUpRow } from "@/lib/api";

export default function FollowUpsPage() {
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [loadedAt, setLoadedAt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneBusy, setDoneBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getFollowUps()
      .then((rows) => { if (alive) { setFollowUps(Array.isArray(rows) ? rows : []); setLoadedAt(Date.now()); setLoaded(true); } })
      .catch(() => { if (alive) { setError("Could not load follow-ups."); setLoadedAt(Date.now()); setLoaded(true); } });
    return () => { alive = false; };
  }, []);

  const markDone = async (id: string) => {
    setDoneBusy(id);
    try {
      await markFollowUpDone(id);
      setFollowUps((prev) => prev.filter((f) => f.id !== id));
    } catch {
      toast("Could not mark follow-up done");
    } finally {
      setDoneBusy(null);
    }
  };

  if (!loaded) {
    return (
      <div className="mx-auto w-full max-w-4xl px-6 py-10">
        <div className="flex h-64 items-center justify-center font-body-md text-body-md text-on-surface-variant">Loading follow-ups…</div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Follow-ups</h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
            Sessions due for a scheduled follow-up. Mark complete after you&apos;ve checked in with the customer.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-error/30 bg-error-container/30 px-4 py-3 font-body-sm text-body-sm text-on-error-container">
          {error}
        </div>
      )}

      {followUps.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-16 text-center">
          <p className="text-4xl"><span className="material-symbols-outlined text-[44px] text-on-surface-variant">schedule</span></p>
          <h2 className="mt-3 font-headline-sm text-headline-sm text-on-surface">No pending follow-ups</h2>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            All scheduled follow-ups are up to date.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {followUps.map((f) => {
            const tr = f.trainerId ? getTrainer(f.trainerId) : null;
            const overdue = f.followUpAt ? new Date(f.followUpAt).getTime() < loadedAt : false;
            return (
              <div
                key={f.id}
                className={cn(
                  "flex items-start justify-between gap-3 rounded-xl border p-4",
                  overdue ? "border-error bg-error-container/20" : "border-outline-variant bg-surface-container-lowest",
                )}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-low">
                    <span className="material-symbols-outlined text-[18px] text-on-surface-variant">person</span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-label-lg text-label-lg text-on-surface">{f.customerName}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      {tr ? tr.name : "Unassigned trainer"} · {f.customerPhone}
                    </p>
                    <p className="mt-1 font-label-lg text-label-lg tabular-nums text-on-surface">
                      {f.bookingNo} · {f.status}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Due{overdue ? " (overdue)" : ""}: {f.followUpAt ? fmtDate(String(f.followUpAt).slice(0, 10)) : "—"}
                      {f.rating !== null && ` · ${f.rating}★ review`}
                    </p>
                  </div>
                </div>
                <button
                  disabled={doneBusy === f.id}
                  onClick={() => void markDone(f.id)}
                  className={cn("shrink-0 rounded-lg px-3 py-2 font-label-sm text-label-sm transition-colors", doneBusy === f.id ? "opacity-50" : "bg-primary-container text-on-primary hover:bg-primary")}
                >
                  {doneBusy === f.id ? "Done…" : "Mark done"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
