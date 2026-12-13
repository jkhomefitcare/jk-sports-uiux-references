"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge, toast } from "@/components/ui";
import { dataMode, toggleTrainerOff, updateTrainerProfile, useAdminData } from "@/lib/api";
import { MODE_LABEL } from "@/lib/data";
import { Booking, getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtDate, fmtSlot, ymd } from "@/lib/utils";
import { useTrainerLang } from "./lang";

function NextVisitCard({ b }: { b: Booking }) {
  const { t } = useTrainerLang();
  const sv = serviceOf(b.service);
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">medical_services</span>
            <span className="font-body-md text-body-md font-medium text-on-surface">{sv.emoji} {sv.name} ({b.duration} min)</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-primary">schedule</span>
            <span className="font-body-md text-body-md tabular-nums text-on-surface">{fmtSlot(b.time)} · {fmtDate(b.date)}</span>
          </div>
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
            className="flex h-14 items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.address}, ${b.area}, Rourkela`)}`}
            target="_blank"
            rel="noreferrer"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">directions</span>
            {t("navigate")}
          </a>
          <a className="flex h-14 items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low active:scale-[0.98]" href={`tel:${b.phone.replace(/\s/g, "")}`}>
            <span className="material-symbols-outlined text-[20px] text-primary">call</span>
            {t("call")}
          </a>
        </div>
        <Link href={`/trainer/job/${b.id}`} className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary shadow-sm transition-all hover:bg-primary active:scale-[0.98]">
          <span className="material-symbols-outlined text-[20px]">pin</span>
          {b.status === "assigned" ? t("arrivedOtp") : t("continueJob")}
        </Link>
      </div>
    </section>
  );
}

function JobRow({ b }: { b: Booking }) {
  const sv = serviceOf(b.service);
  return (
    <Link href={`/trainer/job/${b.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 transition hover:bg-surface-container-low">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-label-lg text-label-lg tabular-nums text-primary">{fmtSlot(b.time)}</span>
          <span className="text-outline-variant">·</span>
          <span className="font-body-md text-body-md font-semibold text-on-surface">{b.area}</span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">{b.name} · {sv.name} ({b.duration} min)</p>
      </div>
      <span className="material-symbols-outlined text-[20px] text-on-surface-variant">chevron_right</span>
    </Link>
  );
}

export default function TrainerHome() {
  const { t } = useTrainerLang();
  const s = useAdminData();
  const today = ymd(new Date());
  const prof = s.trainers.find((x) => x.id === s.activeTrainerId) ?? getTrainer(s.activeTrainerId);
  const isOff = prof?.offDuty ?? s.offTrainers.includes(s.activeTrainerId);
  const [available, setAvailable] = useState(true);
  const [prevOff, setPrevOff] = useState(isOff);
  if (isOff !== prevOff) { setPrevOff(isOff); setAvailable(!isOff); }

  const toggleAvail = async () => {
    const next = !available;
    setAvailable(next);
    try {
      if (dataMode() === "demo") await toggleTrainerOff(s.activeTrainerId);
      else await updateTrainerProfile(s.activeTrainerId, { offDuty: !next });
    } catch {
      setAvailable(!next);
      toast("Could not update availability — try again");
    }
  };

  const mine = s.bookings.filter((b) => b.trainerId === s.activeTrainerId);
  const active = mine.filter((b) => ["arrived", "in_service", "completed"].includes(b.status));
  // Next upcoming assigned jobs: today onward (not only today), soonest first.
  const queued = mine.filter((b) => b.status === "assigned" && b.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const next = active[0] ?? queued[0];
  const rest = queued.filter((b) => b.id !== next?.id);

  return (
    <div className="space-y-5 px-5 pb-36 pt-2">
      {/* header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-label-sm text-label-sm text-on-surface-variant">Today · {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</p>
          <h1 className="mt-0.5 font-headline-lg-mobile text-headline-lg-mobile tracking-tight text-on-surface">{prof?.name ?? getTrainer(s.activeTrainerId)?.name ?? "Trainer"}</h1>
        </div>
        <button
          aria-pressed={available}
          onClick={() => void toggleAvail()}
          className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 shadow-sm transition-all active:scale-95", available ? "bg-primary-container text-on-primary" : "bg-surface-container-high text-on-surface-variant")}
        >
          <span className={cn("h-2.5 w-2.5 rounded-full", available ? "animate-pulse bg-primary-fixed" : "bg-outline")} />
          <span className="font-label-sm text-label-sm">{available ? t("available") : t("offline")}</span>
        </button>
      </div>

      {next ? (
        <NextVisitCard b={next} />
      ) : (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
          <span className="material-symbols-outlined text-[40px] text-surface-variant">event_available</span>
          <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">{t("noJobsYet")}</p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t("noJobsSub")}</p>
        </div>
      )}

      {rest.length > 0 && (
        <section aria-label="Upcoming Visits" className="space-y-3">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">{next?.date === today ? t("upcomingToday") : t("comingUp")}</h3>
            <span className="font-label-sm text-label-sm text-on-surface-variant">{rest.length} visit{rest.length > 1 ? "s" : ""} left</span>
          </div>
          <div className="space-y-3">{rest.map((b) => <JobRow key={b.id} b={b} />)}</div>
        </section>
      )}
    </div>
  );
}
