"use client";

import Link from "next/link";
import { useState } from "react";
import { assignTrainer, claimJob, dataMode, useAdminData } from "@/lib/api";
import { serviceOf } from "@/lib/store";
import { cn, fmtDate, fmtSlot, inr } from "@/lib/utils";
import { useTrainerLang } from "../lang";

type Filter = "all" | "assigned" | "available" | "completed";

const STATUS_BADGE: Record<string, string> = {
  assigned: "bg-primary-fixed text-on-primary-fixed-variant",
  completed: "bg-surface-container text-on-surface-variant",
};

export default function TrainerJobs() {
  const { t } = useTrainerLang();
  const s = useAdminData();
  const [filter, setFilter] = useState<Filter>("all");
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeTrainerId = s.activeTrainerId;
  const myProf = s.trainers.find((x) => x.id === activeTrainerId) as { commissionPct?: number; offDuty?: boolean } | undefined;
  const pct = myProf?.commissionPct ?? 60;
  const payoutOf = (b: (typeof s.bookings)[number]) => Math.round((b.price - b.discount) * (pct / 100));
  const byWhen = (a: (typeof s.bookings)[number], b: (typeof s.bookings)[number]) =>
    (a.date + a.time).localeCompare(b.date + b.time);
  const isOffDuty = !activeTrainerId || (myProf?.offDuty ?? s.offTrainers.includes(activeTrainerId ?? ""));

  const mine = activeTrainerId ? s.bookings.filter((b) => b.trainerId === activeTrainerId) : [];
  // In HTTP mode the scoped trainer state already privacy-filters these rows.
  // In demo mode this mirrors expressTrainerInterest's eligible statuses.
  const claimable = s.bookings
    .filter((b) => (b.status === "new" || b.status === "confirmed") && !b.trainerId)
    .sort(byWhen);
  const assigned = mine.filter((b) => b.status === "assigned").sort(byWhen);
  const completed = mine.filter((b) => b.status === "departed" || b.status === "completed").sort(byWhen);

  const cards: { key: string; status: Filter | "done"; b: (typeof s.bookings)[number] }[] = [
    ...assigned.map((b) => ({ key: b.id, status: "assigned" as const, b })),
    ...claimable.map((b) => ({ key: b.id, status: "available" as const, b })),
    ...completed.map((b) => ({ key: b.id, status: "done" as const, b })),
  ];
  const visible = cards.filter((c) => filter === "all" || c.status === filter);

  const accept = async (b: (typeof s.bookings)[number]) => {
    if (b.interestStatus === "interested" || busyId) return;
    setBusyId(b.id);
    try {
      if (dataMode() === "demo") {
        await assignTrainer(b.id, activeTrainerId);
        setToast("Job accepted and moved to Assigned");
      } else {
        // HTTP claim records trainer interest only; the owner makes the
        // final assignment. Never imply the job is already assigned.
        await claimJob(b.id, activeTrainerId);
        setToast(t("interestSent"));
      }
      await s.refresh?.().catch(() => {});
      setTimeout(() => setToast(null), 2400);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not send availability right now");
      setTimeout(() => setToast(null), 3000);
    } finally {
      setBusyId(null);
    }
  };

  const count = (f: Filter) => f === "all" ? assigned.length + claimable.length + completed.length : f === "assigned" ? assigned.length : f === "available" ? claimable.length : completed.length;

  const statusPill = (status: string, b?: (typeof s.bookings)[number]) => {
    const interested = status === "available" && b?.interestStatus === "interested";
    return (
      <span className={cn("inline-flex min-h-7 items-center rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", interested ? "bg-surface-container-high text-on-surface-variant" : status === "available" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : STATUS_BADGE[status])}>
        {interested ? t("waitingForAdmin") : status === "available" ? t("availableToClaim") : status === "assigned" ? t("assigned") : t("completed")}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <div>
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-primary">JK Home Fitcare</p>
          <h1 className="mt-0.5 font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg">{t("jobs")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-3.5">
            <span className={cn("h-2 w-2 rounded-full", isOffDuty ? "bg-outline" : "bg-primary-container")} />
            <span className="font-label-sm text-label-sm whitespace-nowrap text-on-surface">{isOffDuty ? t("offline") : t("available")}</span>
          </span>
          <button type="button" onClick={() => void s.refresh?.()} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low active:scale-95">
            <span className="material-symbols-outlined text-[18px] text-primary">refresh</span>
            {t("refresh")}
          </button>
        </div>
      </div>

      <div aria-label="Job filters" className="hide-scroll -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-0.5" role="tablist">
        {([
          ["all", `All (${count("all")})`],
          ["assigned", `${t("assigned")} (${count("assigned")})`],
          ["available", `${t("availableToClaim")} (${count("available")})`],
          ["completed", `${t("completed")} (${count("completed")})`],
        ] as [Filter, string][]).map(([f, label]) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn("inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 font-label-lg text-label-lg transition-all duration-200 active:scale-95",
              filter === f ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container")}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 && (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
          <span className="material-symbols-outlined text-[40px] text-surface-variant">work_off</span>
          <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">{t("noJobsHere")}</p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t("tryAnother")}</p>
          <button type="button" onClick={() => void s.refresh?.()} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary-container px-4 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary active:scale-[0.98]">
            <span className="material-symbols-outlined text-[18px]">refresh</span>
            {t("refresh")}
          </button>
        </div>
      )}

      {/* Desktop: table */}
      {visible.length > 0 && (
      <div className="hidden overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest lg:block">
        <table className="w-full min-w-[820px] text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">When</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Customer</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Service</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Area</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Payout</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th>
              <th className="px-4 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visible.map(({ key, status, b }) => {
              const sv = serviceOf(b.service);
              return (
                <tr key={key} className="transition-colors hover:bg-surface-container-low/60">
                  <td className="px-4 py-3 font-body-sm text-body-sm tabular-nums text-on-surface">{fmtDate(b.date)}<br /><span className="text-on-surface-variant">{fmtSlot(b.time)}</span></td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface">{b.name}</td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface">{sv.emoji} {sv.name} <span className="text-on-surface-variant">({b.duration}m)</span></td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{b.area}</td>
                  <td className="px-4 py-3 font-label-lg text-label-lg font-bold tabular-nums text-primary">{inr(payoutOf(b))}</td>
                  <td className="px-4 py-3">{statusPill(status, b)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {status === "available" && (
                        <button disabled={busyId === b.id || b.interestStatus === "interested"} onClick={() => void accept(b)} className="inline-flex min-h-11 items-center rounded-lg bg-primary-container px-3.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary disabled:opacity-50">
                          {busyId === b.id ? t("loading") : b.interestStatus === "interested" ? t("interested") : t("expressInterest")}
                        </button>
                      )}
                      <Link href={`/trainer/job/${b.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-outline-variant px-3.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low">
                        {status === "assigned" ? "Open job" : t("viewJob")}
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}

      {/* Mobile: cards */}
      <div className="space-y-4 lg:hidden">
        {visible.map(({ key, status, b }) => {
          const sv = serviceOf(b.service);
          const payout = payoutOf(b);
          return (
            <article key={key} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-[0_8px_24px_rgba(25,53,47,0.04)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-label-sm text-label-sm tabular-nums text-on-surface-variant">{b.id}</span>
                    {statusPill(status, b)}
                  </div>
                  <h2 className="mt-1.5 font-headline-sm text-headline-sm text-on-surface">{sv.name}</h2>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-price-tabular text-price-tabular tabular-nums text-primary">{inr(payout)}</p>
                  <p className="font-label-sm text-label-sm text-on-surface-variant">{status === "done" ? "Earned" : "Payout"}</p>
                </div>
              </div>
              <div className="mt-4 space-y-2 border-t border-outline-variant/60 pt-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary">person</span>
                  <span className="font-body-md text-body-md text-on-surface">{b.name}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary">location_on</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">{b.area}, Rourkela</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
                  <span className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">{fmtDate(b.date)}, {fmtSlot(b.time)}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2.5">
                {status === "available" ? (
                  <>
                    <button disabled={busyId === b.id || b.interestStatus === "interested"} onClick={() => void accept(b)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary active:scale-[0.98] disabled:opacity-50">
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      {busyId === b.id ? t("loading") : b.interestStatus === "interested" ? t("interested") : t("expressInterest")}
                    </button>
                    <Link href={`/trainer/job/${b.id}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">{t("viewJob")}</Link>
                  </>
                ) : status === "assigned" ? (
                  <>
                    <Link href={`/trainer/job/${b.id}`} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary active:scale-[0.98]">
                      <span className="material-symbols-outlined text-[18px]">directions</span>
                      Start Navigation
                    </Link>
                    <Link href={`/trainer/job/${b.id}`} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">{t("viewJob")}</Link>
                  </>
                ) : (
                  <Link href={`/trainer/job/${b.id}`} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">{t("viewJob")}</Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-full bg-inverse-surface px-4 py-2.5 text-center font-label-lg text-label-lg text-inverse-on-surface shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
