"use client";

import { useEffect, useState } from "react";
import { BookingDrawer } from "@/components/admin";
import { Avatar, StatusBadge } from "@/components/ui";
import { useAdminData } from "@/lib/api";
import { TRAINERS } from "@/lib/data";
import { getTrainer, serviceOf, trainerStatus } from "@/lib/store";
import { cn, fmtSlot, ymd } from "@/lib/utils";

const OPEN = 7 * 60; // 07:00
const HOUR_PX = 64;

function timeToMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function fmtEnd(t: string, duration: number) {
  const total = timeToMin(t) + duration;
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return fmtSlot(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
}

export default function LivePage() {
  const s = useAdminData();
  const [open, setOpen] = useState<string | null>(null);
  const [today, setToday] = useState("");

  useEffect(() => {
    const update = () => setToday(ymd(new Date()));
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, []);

  const todays = s.bookings.filter((b) => b.date === today && b.status !== "cancelled").sort((a, b) => a.time.localeCompare(b.time));

  const trainersWithBookings = TRAINERS.filter((t) => todays.some((b) => b.trainerId === t.id));
  const unassigned = todays.filter((b) => !b.trainerId);
  const columns = [...trainersWithBookings.map((t) => ({ t, bookings: todays.filter((b) => b.trainerId === t.id) })), { t: null as null, bookings: unassigned }];

  const blockStyle = (status: string, unassignedBlock = false) => {
    if (unassignedBlock) return "border-2 border-dashed border-tertiary-fixed-dim bg-tertiary-fixed/30";
    if (status === "arrived" || status === "in_service") return "border border-secondary-fixed-dim bg-secondary-fixed/50";
    if (status === "completed" || status === "departed") return "border border-primary-fixed-dim bg-surface-container-high";
    return "border border-outline-variant bg-surface-container-low";
  };

  const chipFor = (status: string) => {
    if (status === "in_service") return <span className="rounded bg-secondary px-1.5 py-0.5 font-label-sm text-label-sm text-on-secondary">In progress</span>;
    if (status === "arrived") return <span className="rounded bg-primary-fixed px-1.5 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">OTP verified</span>;
    if (status === "completed" || status === "departed") return <span className="rounded bg-primary-container px-1.5 py-0.5 font-label-sm text-label-sm text-on-primary">Completed</span>;
    if (status === "assigned") return <span className="rounded bg-primary-fixed px-1.5 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">Assigned</span>;
    return <span className="rounded bg-primary-container px-1.5 py-0.5 font-label-sm text-label-sm text-on-primary">Confirmed</span>;
  };

  const hours = Array.from({ length: 15 }, (_, i) => 7 + i);
  const hoursMarkup = (
    <div className="border-r border-outline-variant bg-surface-container-low/40">
      {hours.map((h) => (
        <div key={h} className="h-16 border-b border-outline-variant/60 px-2 pt-1 text-right font-label-sm text-label-sm text-on-surface-variant tabular-nums">{String(h).padStart(2, "0")}:00</div>
      ))}
      <div className="h-16 px-2 pt-1 text-right font-label-sm text-label-sm text-on-surface-variant tabular-nums">21:00</div>
    </div>
  );

  const colMarkup = (col: (typeof columns)[number]) => (
    <div className="relative border-r border-outline-variant bg-surface-container-lowest">
      {hours.map((h) => <div key={h} className="h-16 border-b border-outline-variant/40" />)}
      <div className="h-16" />
      {col.bookings.map((b) => {
        const top = Math.max(0, (timeToMin(b.time) - OPEN) / 60) * HOUR_PX;
        const height = Math.max(32, (b.duration / 60) * HOUR_PX);
        const un = !col.t;
        return (
          <button
            key={b.id}
            onClick={() => setOpen(b.id)}
            className={cn("absolute left-1.5 right-1.5 overflow-hidden rounded-lg p-2 text-left transition-colors hover:brightness-105", blockStyle(b.status, un))}
            style={{ top, height }}
          >
            <div className="flex items-start justify-between gap-1">
              <p className="truncate font-label-lg text-label-lg text-on-surface">{b.name}</p>
              {un ? (
                <button type="button" className="shrink-0 rounded bg-tertiary-container px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-container">Assign</button>
              ) : (
                chipFor(b.status)
              )}
            </div>
            <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{serviceOf(b.service).name} · {b.area}</p>
            <p className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{fmtSlot(b.time)} – {fmtEnd(b.time, b.duration)}</p>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface">Schedule</h1>
          <p className="mt-1 font-body-md text-body-md text-on-surface-variant">Today, {fmtSlot("07:00")} to {fmtSlot("21:00")} · Live studio &amp; court timeline</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-label-sm text-label-sm">
          <span className="inline-flex items-center gap-1.5 text-on-surface"><span className="h-2.5 w-2.5 rounded-full bg-primary-container" /> Confirmed</span>
          <span className="inline-flex items-center gap-1.5 text-on-surface"><span className="h-2.5 w-2.5 rounded-full bg-secondary" /> In progress</span>
          <span className="inline-flex items-center gap-1.5 text-on-surface"><span className="h-2.5 w-2.5 rounded-sm border border-dashed border-tertiary bg-tertiary-fixed" /> Unassigned</span>
        </div>
      </div>

      {todays.length === 0 ? (
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
          <p className="text-4xl"><span className="material-symbols-outlined text-[44px] text-on-surface-variant">calendar_month</span></p>
          <p className="mt-3 font-headline-sm text-headline-sm text-on-surface">No bookings today</p>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Confirmed and assigned sessions will appear here on the day.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
          {/* sticky trainer headers */}
          <div className="sticky top-0 z-20 grid border-b border-outline-variant bg-surface-container-lowest" style={{ gridTemplateColumns: `76px repeat(${columns.length}, minmax(180px, 1fr))` }}>
            <div className="flex items-end justify-center border-r border-outline-variant p-3">
              <span className="font-label-sm text-label-sm text-on-surface-variant">IST</span>
            </div>
            {columns.map((col, i) => (
              <div key={i} className={cn("flex items-center justify-between gap-2 border-r border-outline-variant p-3", !col.t && "bg-tertiary-fixed/20")}>
                <div className="min-w-0">
                  {col.t ? (
                    <>
                      <p className="truncate font-label-lg text-label-lg text-on-surface">{col.t.name}</p>
                      <p className="truncate font-body-sm text-body-sm text-on-surface-variant">{col.t.role} · {col.bookings.length} sessions</p>
                    </>
                  ) : (
                    <>
                      <p className="truncate font-label-lg text-label-lg text-tertiary">Unassigned Queue</p>
                      <p className="truncate font-body-sm text-body-sm text-on-tertiary-fixed-variant">{col.bookings.length} pending</p>
                    </>
                  )}
                </div>
                {col.t && (
                  <span className={cn("h-2 w-2 shrink-0 rounded-full", trainerStatus(s, col.t.id) === "available" ? "bg-primary-container" : trainerStatus(s, col.t.id) === "on_job" ? "bg-secondary" : "bg-outline")} title={trainerStatus(s, col.t.id)} />
                )}
              </div>
            ))}
          </div>
          {/* grid body */}
          <div className="grid" style={{ gridTemplateColumns: `76px repeat(${columns.length}, minmax(180px, 1fr))` }}>
            {hoursMarkup}
            {columns.map((col, i) => <div key={i}>{colMarkup(col)}</div>)}
          </div>
        </div>
      )}

      <h2 className="mb-3 mt-10 font-headline-sm text-headline-sm text-on-surface">Trainer availability</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TRAINERS.map((t) => {
          const st = trainerStatus(s, t.id);
          const next = s.bookings.filter((b) => b.trainerId === t.id && b.status === "assigned").sort((a, b) => a.time.localeCompare(b.time))[0];
          return (
            <div key={t.id} className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
              <Avatar name={t.name} color={t.color} size={38} />
              <div className="min-w-0">
                <p className="truncate font-label-lg text-label-lg text-on-surface">{t.name}</p>
                <p className={cn("font-label-sm text-label-sm", st === "available" ? "text-on-surface-variant" : st === "on_job" ? "text-secondary" : "text-on-surface-variant")}>
                  ● {st === "available" ? "Available" : st === "on_job" ? "On a job" : "Off duty"}
                </p>
                {next && <p className="truncate font-body-sm text-body-sm text-on-surface-variant">Next {fmtSlot(next.time)} · {serviceOf(next.service).name}</p>}
              </div>
            </div>
          );
        })}
      </div>
      <BookingDrawer id={open} onClose={() => setOpen(null)} />
    </>
  );
}
