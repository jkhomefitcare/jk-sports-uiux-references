"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookingDrawer, Metric, PageHeader } from "@/components/admin";
import { StatusBadge } from "@/components/ui";
import { useAdminData } from "@/lib/api";
import { TRAINERS } from "@/lib/data";
import { bookingTotal, getTrainer, serviceOf, trainerStatus } from "@/lib/store";
import { ago, cn, fmtSlot, inr, ymd } from "@/lib/utils";

const KIND_ICON: Record<string, string> = { booking: "event_note", assign: "person", arrive: "location_on", start: "play_circle", complete: "check_circle", review: "star", complaint: "report_problem", payment: "account_balance_wallet", event: "celebration", message: "campaign", order: "receipt_long" };

export default function AdminDashboard() {
  const s = useAdminData();
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const today = ymd(new Date(now));

  const todays = s.bookings.filter((b) => b.date === today && b.status !== "cancelled").sort((a, b) => a.time.localeCompare(b.time));
  const newB = s.bookings.filter((b) => b.status === "new");
  const live = s.bookings.filter((b) => ["arrived", "in_service", "completed"].includes(b.status));
  const completed = s.bookings.filter((b) => b.status === "departed").length;
  const pendingAmt = s.bookings.filter((b) => b.payment.status === "pending" && !["new", "cancelled"].includes(b.status)).reduce((a, b) => a + bookingTotal(b), 0);
  const openComp = s.complaints.filter((c) => c.status !== "resolved" && c.status !== "closed").length;
  const available = TRAINERS.filter((t) => trainerStatus(s, t.id) === "available").length;

  const paidToday = s.bookings.filter((b) => b.payment.status === "paid" && b.date === today).reduce((a, b) => a + bookingTotal(b), 0);
  const evToday = s.registrations.filter((r) => now && now - r.createdAt < 86400000).reduce((a, r) => a + r.amount, 0);
  const ordToday = s.orders.filter((o) => now && now - o.createdAt < 86400000).reduce((a, o) => a + o.total, 0);
  const todayRev = paidToday + evToday + ordToday;
  // revenue histogram: actual daily paid totals for the last 6 completed days
  const hist = Array.from({ length: 6 }, (_, i) => {
    const day = ymd(new Date(now - (6 - i) * 86400000));
    return s.bookings.filter((b) => b.payment.status === "paid" && b.date === day).reduce((a, b) => a + bookingTotal(b), 0);
  });
  const bars = [...hist, todayRev];
  const max = Math.max(...bars) * 1.15;
  const labels = Array.from({ length: 7 }, (_, i) => new Date(now - (6 - i) * 86400000).toLocaleDateString("en-IN", { weekday: "short" }));

  const needs = [...newB, ...s.bookings.filter((b) => b.status === "confirmed")];

  const chipFor = (status: string) =>
    status === "new" ? <span className="rounded bg-tertiary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-tertiary-fixed">Awaiting confirmation</span> : <span className="rounded bg-primary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">Trainer assignment</span>;

  return (
    <>
      <PageHeader title="Good day, Jay" sub="Here's what's happening at JK Sports & Wellness right now.">
        <Link href="/book" className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
          <span className="material-symbols-outlined text-[18px]">add</span>+ New booking (public form)
        </Link>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Metric icon={<span className="material-symbols-outlined text-[18px]">inbox</span>} label="New enquiries" value={newB.length} hint="Awaiting confirmation" tone={newB.length ? "alert" : "default"} />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">check_circle</span>} label="Today's bookings" value={todays.length} hint={`${todays.filter((b) => b.status === "departed").length} done`} />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">timelapse</span>} label="Active services" value={live.length} hint="On site right now" tone={live.length ? "live" : "default"} />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">badge</span>} label="Trainers available" value={`${available}/${TRAINERS.length}`} hint="Ready to assign" />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">groups</span>} label="Total customers" value={s.customers.length} hint="In your CRM" />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">task_alt</span>} label="Completed services" value={completed} hint="All time" />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>} label="Pending payments" value={inr(pendingAmt)} hint="Unpaid after service" tone={pendingAmt ? "alert" : "default"} />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">error</span>} label="Open complaints" value={openComp} hint="Need resolution" tone={openComp ? "alert" : "default"} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* needs attention */}
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Needs Attention</h2>
              <span className="rounded-full bg-error-container px-2 py-0.5 font-label-sm text-label-sm text-on-error-container tabular-nums">{needs.length} items</span>
            </div>
            {needs.length === 0 ? (
              <p className="py-8 text-center font-body-sm text-body-sm text-on-surface-variant">All caught up — no pending enquiries.</p>
            ) : (
              <div className="divide-y divide-outline-variant">
                {needs.map((b) => (
                  <div key={b.id} className="space-y-2 p-4">
                    <div className="flex items-center justify-between gap-3">
                      {chipFor(b.status)}
                      <span className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">{b.id}</span>
                    </div>
                    <div className="font-label-lg text-label-lg text-on-surface">{b.name} — {serviceOf(b.service).name}</div>
                    <div className="font-body-sm text-body-sm text-on-surface-variant">{fmtSlot(b.time)} · {b.area} · {b.source === "whatsapp" ? "WhatsApp" : "Website"}</div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => setOpen(b.id)}>{b.status === "new" ? "Review & confirm" : "Assign trainer"}</button>
                      <a className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" href={`tel:${b.phone.replace(/\s/g, "")}`}>Call</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* revenue */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface">Revenue · last 7 days</h2>
                <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">Bookings, event registrations and store orders</p>
              </div>
              <div className="text-right"><p className="font-label-sm text-label-sm text-on-surface-variant">Today so far</p><p className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{inr(todayRev)}</p></div>
            </div>
            <div className="flex h-44 items-end gap-2 sm:gap-3">
              {bars.map((v, i) => (
                <div key={i} className="min-w-0 flex flex-1 flex-col items-center gap-1.5">
                  <span className="max-w-full truncate font-label-sm text-label-sm text-on-surface-variant tabular-nums">{inr(v)}</span>
                  <div className={cn("w-full min-w-0 rounded-t-xl transition-all duration-500", i === 6 ? "bg-primary" : "bg-primary-fixed-dim")} style={{ height: `${(v / max) * 100}%` }} />
                  <span className="max-w-full truncate font-body-sm text-body-sm text-on-surface-variant">{labels[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* today's schedule */}
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            <h2 className="mb-3 font-headline-sm text-headline-sm text-on-surface">Today&apos;s schedule</h2>
            {todays.length === 0 ? <p className="font-body-sm text-body-sm text-on-surface-variant">No bookings today.</p> : (
              <div className="space-y-2">
                {todays.map((b) => {
                  const t = getTrainer(b.trainerId);
                  return (
                    <button key={b.id} onClick={() => setOpen(b.id)} className="flex w-full items-center gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 text-left transition-colors hover:bg-surface-container-low">
                      <span className="w-20 shrink-0 font-label-sm text-label-sm text-on-surface-variant tabular-nums">{fmtSlot(b.time)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-label-lg text-label-lg text-on-surface">{serviceOf(b.service).name}</span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant"> · {b.name}</span>
                        <br /><span className="font-body-sm text-body-sm text-on-surface-variant">{t ? `with ${t.name}` : "Unassigned"}</span>
                      </span>
                      <StatusBadge status={b.status} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* live activity */}
        <div className="h-fit rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Live activity</h2>
            <span className="flex items-center gap-1.5 font-label-sm text-label-sm text-secondary"><span className="live-dot" /> LIVE</span>
          </div>
          <ol className="space-y-4">
            {s.activity.slice(0, 12).map((a) => {
              const icon = KIND_ICON[a.kind] ?? "event";
              return (
                <li key={a.id} className="flex gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-container-low text-primary"><span className="material-symbols-outlined text-[18px]">{icon}</span></span>
                  <div><p className="font-body-sm text-body-sm leading-snug text-on-surface">{a.text}</p><p className="font-label-sm text-label-sm text-on-surface-variant">{now ? ago(a.at, now) : ""}</p></div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <BookingDrawer id={open} onClose={() => setOpen(null)} />
    </>
  );
}
