"use client";

import { useState } from "react";
import { useAdminData } from "@/lib/api";
import { getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtDate, inr } from "@/lib/utils";
import { TRAINERS } from "@/lib/data";
import { useTrainerLang } from "../lang";

export default function Earnings() {
  const { t: tr } = useTrainerLang();
  const s = useAdminData();
  const [period, setPeriod] = useState<"week" | "month">("week");
  const t = s.trainers.find((x) => x.id === s.activeTrainerId) ?? getTrainer(s.activeTrainerId) ?? TRAINERS[0];
  const pct = (t as { commissionPct?: number }).commissionPct ?? 60;
  const SHARE = pct / 100;
  const done = s.bookings.filter((b) => b.trainerId === t.id && b.status === "departed" && b.service && b.payment);
  const earned = (b: (typeof done)[number]) => Math.round((b.price - b.discount) * SHARE);

  const ymdLocal = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const cutoff = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1));
    return ymdLocal(d);
  };
  const weekDone = done.filter((b) => b.date >= cutoff(7));
  const monthDone = done.filter((b) => b.date >= cutoff(30));
  const periodDone = period === "week" ? weekDone : monthDone;
  const sumEarned = (list: typeof done) => list.reduce((a, b) => a + earned(b), 0);

  const weekTotal = sumEarned(weekDone);
  const monthTotal = sumEarned(monthDone);
  const billedPeriod = periodDone.reduce((a, b) => a + (b.price - b.discount), 0);
  const pendingRs = sumEarned(periodDone.filter((b) => b.payment.status !== "paid"));
  const paidRs = sumEarned(periodDone.filter((b) => b.payment.status === "paid"));

  const summaryAmount = period === "week" ? weekTotal : monthTotal;
  const summaryLabel = period === "week"
    ? "WEEKLY EARNINGS (7 DAYS)"
    : "MONTHLY EARNINGS (30 DAYS)";
  const summarySubrow = `${periodDone.length} completed visits · Total billed ${inr(billedPeriod)}`;

  const monthName = new Date().toLocaleString("en-IN", { month: "short" });
  const nextMonday = (() => {
    const d = new Date();
    const offset = (8 - d.getDay()) % 7 || 7;
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  })();

  const downloadCsv = () => {
    const rows = [
      ["Date", "Service", "Customer", "Billed (INR)", "Your share (INR)", "Payment"],
      ...done.map((b) => [
        b.date,
        serviceOf(b.service)?.name ?? b.service,
        b.name,
        String(b.price - b.discount),
        String(earned(b)),
        b.payment.status === "paid" ? "Paid out" : "Pending",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "jk-earnings-statement.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col">
      {/* header */}
      <div className="pb-4 pt-2">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">{tr("earnings")}</h1>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t.name} · {pct}% commission</p>
          </div>
          <button aria-label="Download statement" onClick={downloadCsv} className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface transition-transform active:scale-95">
            <span className="material-symbols-outlined text-[20px] text-on-surface">download</span>
          </button>
        </div>
        <div aria-label="Earnings period" className="mt-4 grid grid-cols-2 gap-1 rounded-lg border border-outline-variant bg-surface-container-low p-1" role="tablist">
          <button
            aria-selected={period === "week"}
            onClick={() => setPeriod("week")}
            className={cn("inline-flex min-h-11 items-center justify-center rounded-lg px-3 font-label-lg text-label-lg transition-all duration-200 active:scale-98", period === "week" ? "bg-primary-container text-on-primary" : "text-on-surface-variant hover:text-on-surface")}
            role="tab"
            type="button"
          >
            {tr("thisWeek")}
          </button>
          <button
            aria-selected={period === "month"}
            onClick={() => setPeriod("month")}
            className={cn("inline-flex min-h-11 items-center justify-center rounded-lg px-3 font-label-lg text-label-lg transition-all duration-200 active:scale-98", period === "month" ? "bg-primary-container text-on-primary" : "text-on-surface-variant hover:text-on-surface")}
            role="tab"
            type="button"
          >
            {tr("thisMonth")}
          </button>
        </div>
      </div>

      <main className="flex-1 space-y-5">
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
              Payout Scheduled · {nextMonday}
            </span>
          </div>
        </section>

        {/* month-to-date strip */}
        <section aria-label="Month-to-Date Summary" className="grid grid-cols-3 divide-x divide-outline-variant rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
          <div className="pr-2">
            <p className="font-label-sm text-label-sm text-on-surface-variant">{monthName} Total</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-on-surface">{inr(monthTotal)}</p>
          </div>
          <div className="px-2.5">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Pending</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-primary">{inr(pendingRs)}</p>
          </div>
          <div className="pl-2.5">
            <p className="font-label-sm text-label-sm text-on-surface-variant">Paid Out</p>
            <p className="mt-0.5 font-label-lg text-label-lg tabular-nums text-on-surface">{inr(paidRs)}</p>
          </div>
        </section>

        {/* completed visits */}
        <section aria-label="Completed Visits">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">{tr("completedVisits")}</h2>
            <span className="font-label-sm text-label-sm tabular-nums text-on-surface-variant">{periodDone.length} visit{periodDone.length !== 1 ? "s" : ""}</span>
          </div>
          {periodDone.length === 0 ? (
            <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 text-center font-body-sm text-body-sm text-on-surface-variant">
              Complete a job to see it here.
            </p>
          ) : (
            <>
            <div className="hidden overflow-x-auto rounded-xl border border-outline-variant lg:block">
              <table className="w-full min-w-[680px] text-left">
                <thead className="border-b border-outline-variant bg-surface-container-low">
                  <tr>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Date</th>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Service</th>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Customer</th>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Billed</th>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Your share</th>
                    <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {periodDone.map((b) => (
                    <tr key={b.id} className="transition-colors hover:bg-surface-container-low/60">
                      <td className="px-4 py-3 font-body-sm text-body-sm tabular-nums text-on-surface-variant">{fmtDate(b.date)}</td>
                      <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface">{(serviceOf(b.service) ?? { name: "Service" }).name} ({b.duration}m)</td>
                      <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{b.name}</td>
                      <td className="px-4 py-3 font-body-sm text-body-sm tabular-nums text-on-surface-variant">{inr(b.price - b.discount)}</td>
                      <td className="px-4 py-3 font-label-lg text-label-lg font-bold tabular-nums text-primary">+{inr(earned(b))}</td>
                      <td className="px-4 py-3">
                        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", b.payment.status === "paid" ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-tertiary-fixed text-on-tertiary-fixed-variant")}>
                          {b.payment.status === "paid" ? "Paid Out" : "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-2.5 lg:hidden">
              {periodDone.map((b) => (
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
            </>
          )}
        </section>
      </main>
    </div>
  );
}
