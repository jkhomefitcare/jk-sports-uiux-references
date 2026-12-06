"use client";

import { useState } from "react";
import { useAdminData } from "@/lib/api";
import { getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtDate, inr } from "@/lib/utils";
import { TRAINERS } from "@/lib/data";

const SHARE = 0.6;

export default function Earnings() {
  const s = useAdminData();
  const [period, setPeriod] = useState<"week" | "month">("week");
  const t = getTrainer(s.activeTrainerId) ?? TRAINERS[0];
  const done = s.bookings.filter((b) => b.trainerId === t.id && b.status === "departed" && b.service && b.payment);
  const earned = (b: (typeof done)[number]) => Math.round((b.price - b.discount) * SHARE);

  const weekTotal = done.reduce((a, b) => a + earned(b), 0);
  const monthTotal = done.reduce((a, b) => a + earned(b), 0);
  const billed = done.reduce((a, b) => a + (b.price - b.discount), 0);

  const summaryAmount = period === "week" ? weekTotal : monthTotal;
  const summaryLabel = period === "week"
    ? "WEEKLY EARNINGS (7 DAYS)"
    : "MONTHLY EARNINGS (30 DAYS)";
  const summarySubrow = `${done.length} completed visits · Total billed ${inr(billed)}`;

  const paidOut = done.filter((b) => b.payment.status === "paid").length;
  const pending = done.length - paidOut;

  return (
    <div className="flex flex-col pb-24">
      {/* header */}
      <div className="px-5 pb-4 pt-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">Earnings</h1>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t.name} · 60% commission</p>
          </div>
          <button aria-label="Download statement" className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface transition-transform active:scale-95">
            <span className="material-symbols-outlined text-[20px] text-on-surface">download</span>
          </button>
        </div>
        <div aria-label="Earnings period" className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-outline-variant bg-surface-container-low p-1" role="tablist">
          <button
            aria-selected={period === "week"}
            onClick={() => setPeriod("week")}
            className={cn("rounded-lg px-3 py-2 font-label-lg text-label-lg transition-all duration-200 active:scale-98", period === "week" ? "bg-primary-container text-on-primary" : "text-on-surface-variant hover:text-on-surface")}
            role="tab"
            type="button"
          >
            This Week
          </button>
          <button
            aria-selected={period === "month"}
            onClick={() => setPeriod("month")}
            className={cn("rounded-lg px-3 py-2 font-label-lg text-label-lg transition-all duration-200 active:scale-98", period === "month" ? "bg-primary-container text-on-primary" : "text-on-surface-variant hover:text-on-surface")}
            role="tab"
            type="button"
          >
            This Month
          </button>
        </div>
      </div>

      <main className="flex-1 space-y-5 px-5">
        {/* summary card */}
        <section aria-label="Earnings Summary" className="rounded-xl bg-inverse-surface p-5 text-inverse-on-surface shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm tracking-wider text-inverse-primary" id="summary-label">{summaryLabel}</span>
            <span className="material-symbols-outlined text-[20px] text-inverse-primary">account_balance_wallet</span>
          </div>
          <div className="mt-2">
            <p className="font-display-xl-mobile text-display-xl-mobile tabular-nums text-on-primary" id="summary-amount">{inr(summaryAmount)}</p>
          </div>
          <p className="mt-1 font-body-sm text-body-sm tabular-nums text-inverse-on-surface/80" id="summary-subrow">{summarySubrow}</p>
          <div className="mt-4 flex items-center justify-between border-t border-on-primary/10 pt-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1.5 font-label-sm text-label-sm text-on-primary-fixed">
              <span className="material-symbols-outlined" style={{ fontSize: 15 }}>schedule</span>
              Payout Scheduled · Mon
            </span>
          </div>
        </section>

        {/* month-to-date strip */}
        <section aria-label="Month-to-Date Summary" className="grid grid-cols-3 divide-x divide-outline-variant rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
          <div className="pr-2">
            <p className="font-label-sm text-label-sm text-on-surface-variant">May Total</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-on-surface">{inr(monthTotal)}</p>
          </div>
          <div className="px-2.5">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Pending</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-primary">{inr(pending * (billed / Math.max(1, done.length)) * SHARE)}</p>
          </div>
          <div className="pl-2.5">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Paid Out</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-on-surface">{paidOut} visits</p>
          </div>
        </section>

        {/* completed visits */}
        <section aria-label="Completed Visits">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Completed Visits</h2>
            <span className="font-label-sm text-label-sm text-primary">View all</span>
          </div>
          {done.length === 0 ? (
            <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 text-center font-body-sm text-body-sm text-on-surface-variant">
              Complete a job to see it here.
            </p>
          ) : (
            <div className="space-y-2.5">
              {done.map((b) => (
                <article key={b.id} className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
                  <div className="min-w-0">
                    <h3 className="truncate font-label-lg text-label-lg text-on-surface">{(serviceOf(b.service) ?? { name: "Service" }).name} ({b.duration}m)</h3>
                    <p className="mt-0.5 truncate font-body-sm text-body-sm text-on-surface-variant">{b.name} · {fmtDate(b.date)}</p>
                    <p className="mt-1 font-label-sm text-label-sm tabular-nums text-outline">{inr(b.price - b.discount)} billed</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end">
                    <span className="font-label-lg text-label-lg tabular-nums text-primary-container">+{inr(earned(b))}</span>
                    <span className={cn("mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", b.payment.status === "paid" ? "bg-primary-fixed text-on-primary-fixed" : "bg-tertiary-fixed text-on-tertiary-fixed")}>
                      {b.payment.status === "paid" ? "Paid Out" : "Pending"}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
