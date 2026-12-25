"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookingDrawer, PageHeader } from "@/components/admin";
import { StatusBadge, toast } from "@/components/ui";
import { assignTrainer, dataMode, useAdminData } from "@/lib/api";
import { rankTrainerCandidates, type RankableTrainer } from "@/lib/trainer-candidates";
import { BStatus, TRAINERS } from "@/lib/data";
import { bookingTotal, getTrainer, serviceOf } from "@/lib/store";
import { cn, fmtDate, fmtSlot, inr } from "@/lib/utils";

const FILTERS: { key: string; label: string; match: (s: BStatus) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "new", label: "New", match: (s) => s === "new" },
  { key: "confirmed", label: "To assign", match: (s) => s === "confirmed" },
  { key: "assigned", label: "Assigned", match: (s) => s === "assigned" },
  { key: "live", label: "Live", match: (s) => ["arrived", "in_service", "completed"].includes(s) },
  { key: "done", label: "Completed", match: (s) => s === "departed" },
  { key: "cancelled", label: "Cancelled", match: (s) => s === "cancelled" },
];

export default function BookingsPage() {
  const s = useAdminData();
  const sp = useSearchParams();
  const router = useRouter();
  const f = sp.get("filter") ?? "all";
  const view = (sp.get("view") as "list" | "calendar") ?? "list";
  const setFilter = (key: string) => router.replace(`/admin/bookings?filter=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  const setView = (v: "list" | "calendar") => router.replace(`/admin/bookings?view=${v}${f !== "all" ? `&filter=${f}` : ""}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [open, setOpen] = useState<string | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const candTrainers: RankableTrainer[] = dataMode() === "http"
    ? s.trainers.filter((t) => t.status === "approved").map((t) => ({
        id: t.id, name: t.name, gender: t.gender, services: t.services, exp: t.exp,
        rating: t.rating ?? 0, reviews: t.reviews ?? 0, areas: t.areas ?? [], offDuty: t.offDuty,
      }))
    : TRAINERS.map((t) => ({ id: t.id, name: t.name, gender: t.gender, services: t.services, exp: t.exp, rating: t.rating, reviews: t.reviews, areas: [t.area], offDuty: t.offDuty }));

  const doAssign = async (bookingId: string, trainerId: string) => {
    if (!trainerId) return;
    const name = candTrainers.find((t) => t.id === trainerId)?.name ?? "Trainer";
    setAssigningId(bookingId);
    try {
      await assignTrainer(bookingId, trainerId);
      toast(`${name} assigned · notify from the booking`);
      await s.refresh?.();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Assignment failed — try again");
      await s.refresh?.().catch(() => {});
    } finally {
      setAssigningId(null);
    }
  };

  const list = useMemo(() => {
    const m = FILTERS.find((x) => x.key === f)!;
    return s.bookings.filter((b) => m.match(b.status) && (q === "" || `${b.name} ${b.id} ${b.phone}`.toLowerCase().includes(q.toLowerCase())));
  }, [s.bookings, f, q]);

  // calendar grouping: next days × trainers
  const dates = Array.from(new Set(s.bookings.map((b) => b.date))).sort();

  const pill = (active: boolean) =>
    cn("whitespace-nowrap rounded-full px-3.5 py-1.5 font-label-lg text-label-lg transition-colors", active ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low");

  return (
    <>
      <PageHeader title="Bookings Queue" sub="Owner confirms first, then assigns a trainer. Click any row to manage.">
        <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-lowest p-0.5">
          <button className={cn("rounded-md px-4 py-1.5 font-label-lg text-label-lg transition-colors", view === "list" ? "bg-primary-fixed text-on-primary-fixed" : "text-on-surface-variant hover:text-on-surface")} onClick={() => setView("list")}>List</button>
          <button className={cn("rounded-md px-4 py-1.5 font-label-lg text-label-lg transition-colors", view === "calendar" ? "bg-primary-fixed text-on-primary-fixed" : "text-on-surface-variant hover:text-on-surface")} onClick={() => setView("calendar")}>Calendar</button>
        </div>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((x) => {
          const c = s.bookings.filter((b) => x.match(b.status)).length;
          return <button key={x.key} onClick={() => setFilter(x.key)} className={pill(f === x.key)}>{x.label} <span className="ml-1 opacity-60 tabular-nums">{c}</span></button>;
        })}
        <div className="relative ml-auto max-w-56 flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search name, ID, phone" aria-label="Search bookings" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {view === "list" ? (
        <>
          {/* Desktop: table */}
          <div className="hidden overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest md:block">
            <table className="w-full min-w-[820px] text-left">
              <thead className="border-b border-outline-variant bg-surface-container-low">
                <tr><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Booking</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Customer</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">When</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Trainer</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Amount</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {list.map((b) => {
                  const t = s.trainers.find((x) => x.id === b.trainerId) ?? getTrainer(b.trainerId);
                  const cands = rankTrainerCandidates(b, candTrainers, s.bookings, s.offTrainers);
                  return (
                    <tr key={b.id} tabIndex={0} role="button" aria-label={`Open booking ${b.id}`} className="cursor-pointer transition-colors hover:bg-surface-container-low/60 focus-visible:outline-2 focus-visible:outline-offset--2" onClick={() => setOpen(b.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(b.id); } }}>
                      <td className="px-4 py-3"><p className="font-label-lg text-label-lg text-on-surface">{serviceOf(b.service).emoji} {serviceOf(b.service).name}</p><p className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{b.id}</p></td>
                      <td className="px-4 py-3"><p className="font-label-lg text-label-lg text-on-surface">{b.name}</p><p className="font-body-sm text-body-sm text-on-surface-variant">{b.area}</p></td>
                      <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface">{fmtDate(b.date)}<br /><span className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{fmtSlot(b.time)}{b.sameDay ? " · ⚡" : ""}</span></td>
                      <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface" onClick={(e) => e.stopPropagation()}>
                        {b.status === "confirmed" ? (
                          <select
                            aria-label={`Assign trainer for booking ${b.id}`}
                            className="w-full min-w-[170px] rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1.5 font-body-sm text-body-sm text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container disabled:opacity-50"
                            value=""
                            disabled={assigningId === b.id}
                            onChange={(e) => void doAssign(b.id, e.target.value)}
                          >
                            <option value="">{assigningId === b.id ? "Assigning…" : candTrainers.length === 0 ? "No approved trainers yet" : "Assign trainer…"}</option>
                            {cands.map(({ t: ct, st, load, areaMatch, serviceMatch }) => (
                              <option key={ct.id} value={ct.id} disabled={st === "off"}>
                                {ct.name}{st === "off" ? " (off duty)" : ""}{areaMatch ? " · same area" : ""}{serviceMatch ? "" : " · not their service"} · {load} that day
                              </option>
                            ))}
                          </select>
                        ) : t ? (
                          t.name
                        ) : (
                          <span className="text-secondary">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-label-lg text-label-lg text-on-surface tabular-nums">{inr(bookingTotal(b))}<br /><span className={cn("font-label-sm text-label-sm", b.payment.status === "paid" ? "text-on-surface-variant" : "text-tertiary")}>{b.payment.status === "paid" ? "Paid" : "Pending"}</span></td>
                      <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    </tr>
                  );
                })}
                {list.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No bookings match.</td></tr>}
              </tbody>
            </table>
          </div>
          {/* Mobile: stacked cards */}
          <div className="space-y-3 md:hidden">
            {list.map((b) => {
              const t = s.trainers.find((x) => x.id === b.trainerId) ?? getTrainer(b.trainerId);
              const cands = rankTrainerCandidates(b, candTrainers, s.bookings, s.offTrainers);
              return (
                <div key={b.id} role="button" tabIndex={0} aria-label={`Open booking ${b.id}`} onClick={() => setOpen(b.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(b.id); } }} className="block w-full cursor-pointer rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-label-lg text-label-lg text-on-surface">{serviceOf(b.service).emoji} {serviceOf(b.service).name}</p>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant tabular-nums">{b.id} · {b.name} · {b.area}</p>
                  <div className="mt-2 flex items-center justify-between font-body-md text-body-md">
                    <span className="text-on-surface-variant">{fmtDate(b.date)} · {fmtSlot(b.time)}{b.sameDay ? " ⚡" : ""}</span>
                    <span className="font-semibold text-on-surface tabular-nums">{inr(bookingTotal(b))} <span className={cn("font-label-sm text-label-sm font-normal", b.payment.status === "paid" ? "text-on-surface-variant" : "text-tertiary")}>{b.payment.status === "paid" ? "· Paid" : "· Pending"}</span></span>
                  </div>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{t ? `Trainer: ${t.name}` : "Unassigned"}</p>
                  {b.status === "confirmed" && (
                    <select
                      aria-label={`Assign trainer for booking ${b.id}`}
                      className="mt-2 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-2 font-body-sm text-body-sm text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container disabled:opacity-50"
                      value=""
                      disabled={assigningId === b.id}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => void doAssign(b.id, e.target.value)}
                    >
                      <option value="">{assigningId === b.id ? "Assigning…" : candTrainers.length === 0 ? "No approved trainers yet" : "Assign trainer…"}</option>
                      {cands.map(({ t: ct, st, load, areaMatch, serviceMatch }) => (
                        <option key={ct.id} value={ct.id} disabled={st === "off"}>
                          {ct.name}{st === "off" ? " (off duty)" : ""}{areaMatch ? " · same area" : ""}{serviceMatch ? "" : " · not their service"} · {load} that day
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              );
            })}
            {list.length === 0 && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-sm text-body-sm text-on-surface-variant">No bookings match.</p>}
          </div>
        </>
      ) : (
        <div className="space-y-5">
          {dates.map((d) => (
            <div key={d} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <h3 className="mb-3 font-headline-sm text-headline-sm text-on-surface">{fmtDate(d)}</h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.filter((b) => b.date === d).sort((a, b) => a.time.localeCompare(b.time)).map((b) => (
                  <button key={b.id} onClick={() => setOpen(b.id)} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3 text-left transition-colors hover:bg-surface-container-low">
                    <div className="flex items-center justify-between"><span className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{fmtSlot(b.time)}</span><StatusBadge status={b.status} /></div>
                    <p className="mt-1 font-label-lg text-label-lg text-on-surface">{serviceOf(b.service).name}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{b.name} · {s.trainers.find((x) => x.id === b.trainerId)?.name ?? getTrainer(b.trainerId)?.name ?? "Unassigned"}</p>
                  </button>
                ))}
                {list.filter((b) => b.date === d).length === 0 && <p className="font-body-sm text-body-sm text-on-surface-variant">—</p>}
              </div>
            </div>
          ))}
        </div>
      )}
      <BookingDrawer id={open} onClose={() => setOpen(null)} />
    </>
  );
}
