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

  const mine = s.bookings.filter((b) => b.trainerId === s.activeTrainerId);
  const claimable = s.bookings.filter(
    (b) => b.status === "confirmed" && serviceOf(b.service).id && !b.trainerId
  );
  const assigned = mine.filter((b) => b.status === "assigned");
  const completed = mine.filter((b) => b.status === "departed" || b.status === "completed");

  const cards: { key: string; status: Filter | "done"; b: (typeof s.bookings)[number] }[] = [
    ...assigned.map((b) => ({ key: b.id, status: "assigned" as const, b })),
    ...claimable.map((b) => ({ key: b.id, status: "available" as const, b })),
    ...completed.slice(0, 4).map((b) => ({ key: b.id, status: "done" as const, b })),
  ];
  const visible = cards.filter((c) => filter === "all" || c.status === filter);

  const accept = async (b: (typeof s.bookings)[number]) => {
    try {
      if (dataMode() === "demo") await assignTrainer(b.id, s.activeTrainerId);
      else await claimJob(b.id, s.activeTrainerId);
      setToast("Job accepted and moved to Assigned");
      setTimeout(() => setToast(null), 2400);
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not accept job right now");
      setTimeout(() => setToast(null), 3000);
    }
  };

  const count = (f: Filter) => f === "all" ? assigned.length + claimable.length + completed.length : f === "assigned" ? assigned.length : f === "available" ? claimable.length : completed.length;

  return (
    <div className="flex flex-col">
      {/* header */}
      <header className="sticky top-0 z-40 bg-surface-container-low/95 px-5 pb-0 pt-5 shadow-[0_4px_20px_rgba(25,53,47,0.04)] backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-label-sm text-label-sm uppercase tracking-wider text-primary">JK Home Fitcare</p>
            <h1 className="mt-0.5 font-headline-lg-mobile text-headline-lg-mobile text-on-surface">{t("jobs")}</h1>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-primary-container" />
            <span className="font-label-sm text-label-sm whitespace-nowrap text-on-surface">Available for Home Visits</span>
          </div>
        </div>
        <div aria-label="Job filters" className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 pt-4" role="tablist">
          {([
            ["all", `All (${count("all")})`],
            ["assigned", t("assigned")],
            ["available", t("availableToClaim")],
            ["completed", t("completed")],
          ] as [Filter, string][]).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn("shrink-0 rounded-full px-3.5 py-1.5 font-label-lg text-label-lg transition-all duration-200 active:scale-95",
                filter === f ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container")}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* jobs */}
      <main className="flex-1 space-y-4 px-5 pb-28 pt-4">
        {visible.length === 0 && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
            <span className="material-symbols-outlined text-[40px] text-surface-variant">work_off</span>
            <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">{t("noJobsHere")}</p>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t("tryAnother")}</p>
          </div>
        )}
        {visible.map(({ key, status, b }) => {
          const sv = serviceOf(b.service);
          const myProf = s.trainers.find((x) => x.id === s.activeTrainerId) as { commissionPct?: number } | undefined;
          const payout = Math.round((b.price - b.discount) * ((myProf?.commissionPct ?? 60) / 100));
          return (
            <article key={key} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-[0_8px_24px_rgba(25,53,47,0.04)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-label-sm text-label-sm tabular-nums text-on-surface-variant">{b.id}</span>
                    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", status === "available" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : STATUS_BADGE[status])}>
                      {status === "available" ? t("availableToClaim") : status === "assigned" ? t("assigned") : t("completed")}
                    </span>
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
                    <button onClick={() => accept(b)} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary active:scale-[0.98]">
                      <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      {t("acceptJob")}
                    </button>
                    <Link href={`/trainer/job/${b.id}`} className="inline-flex items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">View Details</Link>
                  </>
                ) : status === "assigned" ? (
                  <>
                    <Link href={`/trainer/job/${b.id}`} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary active:scale-[0.98]">
                      <span className="material-symbols-outlined text-[18px]">directions</span>
                      Start Navigation
                    </Link>
                    <Link href={`/trainer/job/${b.id}`} className="inline-flex items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">View Details</Link>
                  </>
                ) : (
                  <Link href={`/trainer/job/${b.id}`} className="inline-flex w-full items-center justify-center rounded-lg border border-outline-variant bg-transparent px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low active:scale-[0.98]">View Details</Link>
                )}
              </div>
            </article>
          );
        })}
      </main>

      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-full bg-inverse-surface px-4 py-2.5 font-label-lg text-label-lg text-inverse-on-surface shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
