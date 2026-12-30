"use client";

import Link from "next/link";
import { StatusBadge } from "@/components/ui";
import { useAdminData } from "@/lib/api";
import { MODE_LABEL } from "@/lib/data";
import { Booking, getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtDate, fmtSlot, inr, ymd } from "@/lib/utils";
import { useTrainerLang } from "./lang";

function NextVisitCard({ b }: { b: Booking }) {
  const { t } = useTrainerLang();
  const sv = serviceOf(b.service);
  const isToday = b.date === ymd(new Date());
  return (
    <section aria-label="Next Visit" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="font-label-sm text-label-sm text-on-surface-variant">{t("nextVisit")}</span>
        <StatusBadge status={b.status} />
      </div>
      <div className="mb-4">
        <h2 className="font-headline-md text-headline-md text-on-surface">{b.name}</h2>
        <div className="mt-1 flex items-center gap-1.5 text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-primary">location_on</span>
          <p className="font-body-md text-body-md">{b.area}, Rourkela</p>
        </div>
      </div>
      <div className="mb-5 space-y-2.5 rounded-lg border border-outline-variant/60 bg-surface-container-low p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">medical_services</span>
            <span className="font-body-md text-body-md font-medium text-on-surface">{sv.emoji} {sv.name} ({b.duration} min)</span>
          </div>
          <span className="font-label-sm text-label-sm tabular-nums text-on-surface-variant">{fmtDate(b.date)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
          <span className="font-body-sm text-body-sm tabular-nums text-on-surface">{fmtSlot(b.time)} · {fmtDate(b.date)}</span>
        </div>
        <div className="pt-1">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-surface-container-high px-2.5 py-1 font-label-sm text-label-sm text-primary">
            <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
            {b.payment.status === "paid" ? "Online Paid (UPI)" : `${MODE_LABEL[b.mode]} · Pay after service`}
          </span>
        </div>
      </div>
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            className="flex h-14 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.address}, ${b.area}, Rourkela`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">directions</span>
            {t("navigate")}
          </a>
          <a className="flex h-14 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]" href={`tel:${b.phone.replace(/\s/g, "")}`}>
            <span className="material-symbols-outlined text-[20px] text-primary">call</span>
            {t("call")}
          </a>
        </div>
        <Link href={`/trainer/job/${b.id}`} className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary shadow-sm transition-all hover:bg-primary active:scale-[0.98]">
          <span className="material-symbols-outlined text-[20px]">pin</span>
          {b.status === "assigned" ? (isToday ? t("arrivedOtp") : t("viewJob")) : t("continueJob")}
        </Link>
      </div>
    </section>
  );
}

export default function TrainerHome() {
  const { t } = useTrainerLang();
  const s = useAdminData();
  const today = ymd(new Date());
  const activeTrainerId = s.activeTrainerId;
  const prof = s.trainers.find((x) => x.id === activeTrainerId) ?? getTrainer(activeTrainerId);
  const pct = (prof as { commissionPct?: number } | undefined)?.commissionPct ?? 60;

  const mine = s.bookings.filter((b) => b.trainerId === activeTrainerId);
  const active = mine.filter((b) => ["arrived", "in_service", "completed"].includes(b.status));
  const queued = mine.filter((b) => b.status === "assigned" && b.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + a.time));
  const next = active[0] ?? queued[0];
  const orderedMine = [...mine].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const moreMine = orderedMine.filter((b) => b.id !== next?.id);
  const isOffDuty = !activeTrainerId || (prof?.offDuty ?? s.offTrainers.includes(activeTrainerId ?? ""));

  const todayJobs = mine.filter((b) => b.date === today && b.status !== "cancelled");
  const doneToday = todayJobs.filter((b) => ["completed", "departed"].includes(b.status));
  const earnedToday = doneToday.reduce((a, b) => a + Math.round((b.price - b.discount) * (pct / 100)), 0);

  return (
    <div className="space-y-5">
      {/* header */}
      <div>
        <p className="font-label-sm text-label-sm text-on-surface-variant">Today · {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
        <h1 className="mt-0.5 font-headline-lg-mobile text-headline-lg-mobile tracking-tight text-on-surface md:font-headline-lg">{activeTrainerId ? (prof?.name ?? getTrainer(activeTrainerId)?.name ?? "Trainer") : t("noTrainerSelected")}</h1>
      </div>

      {/* Availability banner */}
      <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Availability</p>
            <h2 className="font-headline-sm text-headline-sm text-on-surface">{isOffDuty ? t("offline") : t("available")}</h2>
          </div>
          {activeTrainerId && (
            <button
              type="button"
              onClick={() => void s.refresh?.()}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 font-label-sm text-label-sm transition-colors active:scale-95",
                isOffDuty
                  ? "bg-surface-container-high text-on-surface-variant"
                  : "bg-primary-container text-on-primary"
              )}
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              {t("refresh")}
            </button>
          )}
        </div>
        <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{activeTrainerId ? t("availabilityNote") : t("noTrainerSub")}</p>
      </section>

      <div className={cn("grid items-start gap-5", activeTrainerId && "lg:grid-cols-12")}>
        {/* Main card area */}
        <div className={activeTrainerId ? "lg:col-span-7" : undefined}>
          {activeTrainerId ? (
            <div>
              {next ? (
                <NextVisitCard b={next} />
              ) : (
                <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
                  <span className="material-symbols-outlined text-[40px] text-surface-variant">event_available</span>
                  <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">{t("noJobsYet")}</p>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t("noJobsSub")}</p>
                  <div className="mt-4 flex flex-col sm:flex-row gap-3">
                    <Link href="/trainer/jobs" className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
                      <span className="material-symbols-outlined text-[18px]">work_outline</span>
                      {t("browseJobs")}
                    </Link>
                    <button onClick={() => void s.refresh?.()} className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">
                      <span className="material-symbols-outlined text-[18px]">refresh</span>
                      {t("refresh")}
                    </button>
                  </div>
                </div>
              )}
              {/* Every other assigned job — the featured card above is only
                  the next one, so the rest must remain visible here. */}
              {moreMine.length > 0 && (
                <section aria-label="Assigned Jobs" className="mt-6">
                  <div className="flex items-center justify-between px-0.5 mb-3">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{t("allJobs")}</h3>
                    <span className="font-label-sm text-label-sm text-on-surface-variant">{mine.length} job{mine.length !== 1 ? "s" : ""}</span>
                  </div>
                  <div className="space-y-2.5">
                    {moreMine.map((b) => {
                      const sv = serviceOf(b.service);
                      return (
                        <Link key={b.id} href={`/trainer/job/${b.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 transition hover:bg-surface-container-low">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-label-sm text-label-sm tabular-nums text-primary">{fmtDate(b.date)} · {fmtSlot(b.time)}</span>
                              <StatusBadge status={b.status} />
                            </div>
                            <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{b.name} · {b.area}</p>
                            <p className="mt-0.5 truncate font-label-sm text-label-sm text-on-surface-variant">{sv.name} ({b.duration} min) · {MODE_LABEL[b.mode]}</p>
                          </div>
                          <span className="material-symbols-outlined shrink-0 text-[20px] text-on-surface-variant">chevron_right</span>
                        </Link>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>
          ) : null}
        </div>

        <div className="space-y-5 lg:col-span-5">
          {activeTrainerId ? (
            <>
              <section aria-label="Today Summary" className="grid grid-cols-3 divide-x divide-outline-variant rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                <div className="pr-2">
                  <p className="font-label-sm text-label-sm text-on-surface-variant">{t("today")}</p>
                  <p className="mt-0.5 font-headline-sm text-headline-sm tabular-nums text-on-surface">{todayJobs.length}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">jobs</p>
                </div>
                <div className="px-2.5">
                  <p className="font-label-sm text-label-sm text-on-surface-variant">{t("completed")}</p>
                  <p className="mt-0.5 font-headline-sm text-headline-sm tabular-nums text-on-surface">{doneToday.length}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">done</p>
                </div>
                <div className="pl-2.5">
                  <p className="font-label-sm text-label-sm text-on-surface-variant">{t("earnings")}</p>
                  <p className="mt-0.5 font-headline-sm text-headline-sm tabular-nums text-primary">{inr(earnedToday)}</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{pct}% share</p>
                </div>
              </section>
            </>
          ) : (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
              <span className="material-symbols-outlined text-[40px] text-surface-variant">person_off</span>
              <h2 className="mt-2 font-headline-sm text-headline-sm text-on-surface">{t("noTrainerSelected")}</h2>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t("noTrainerSub")}</p>
              <div className="mt-4 flex flex-col sm:flex-row gap-3">
                <button onClick={() => void s.refresh?.()} className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
                  <span className="material-symbols-outlined text-[18px]">refresh</span>
                  {t("refresh")}
                </button>
                <Link href="/trainer/jobs" className="flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-surface-container-lowest border border-outline-variant font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">
                  <span className="material-symbols-outlined text-[18px]">work_outline</span>
                  {t("browseJobs")}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
