"use client";

import { useMemo, useState } from "react";
import { Metric, PageHeader } from "@/components/admin";
import { useAdminData } from "@/lib/api";
import { bookingTotal, serviceOf } from "@/lib/store";
import { cn, inr } from "@/lib/utils";

const FILTERS = ["all", "Paid", "Pending"] as const;

export default function PaymentsPage() {
  const s = useAdminData();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [q, setQ] = useState("");

  const rows = useMemo(
    () =>
      [
        ...s.bookings.filter((b) => !["new", "cancelled"].includes(b.status)).map((b) => ({ id: b.id, at: b.createdAt, type: "Service", who: b.name, what: serviceOf(b.service).name, method: b.payment.status === "paid" ? b.payment.mode.toUpperCase() : "—", amount: bookingTotal(b), paid: b.payment.status === "paid" })),
        ...s.registrations.map((r) => ({ id: r.id, at: r.createdAt, type: "Event", who: r.name, what: "Event registration", method: r.method, amount: r.amount, paid: true })),
        ...s.orders.map((o) => ({ id: o.id, at: o.createdAt, type: "Store", who: o.name, what: `${o.items.length} item(s)`, method: o.payment, amount: o.total, paid: o.status === "delivered" })),
      ]
        .sort((a, b) => b.at - a.at)
        .filter((r) => {
          const matchesFilter = filter === "all" || (filter === "Paid" ? r.paid : !r.paid);
          const matchesQ = q === "" || `${r.id} ${r.who} ${r.what}`.toLowerCase().includes(q.toLowerCase());
          return matchesFilter && matchesQ;
        }),
    [s.bookings, s.registrations, s.orders, filter, q]
  );

  const collected = rows.filter((r) => r.paid).reduce((a, r) => a + r.amount, 0);
  const pending = rows.filter((r) => !r.paid).reduce((a, r) => a + r.amount, 0);
  const online = rows.filter((r) => r.paid && ["UPI", "CARD", "ONLINE", "NETBANKING"].includes(r.method.toUpperCase())).reduce((a, r) => a + r.amount, 0);
  const allRows = [
    ...s.bookings.filter((b) => !["new", "cancelled"].includes(b.status)).map((b) => ({ paid: b.payment.status === "paid", amount: bookingTotal(b), method: b.payment.mode })),
    ...s.registrations.map((r) => ({ paid: true, amount: r.amount, method: r.method })),
    ...s.orders.map((o) => ({ paid: o.status === "delivered", amount: o.total, method: o.payment })),
  ];
  const allCollected = allRows.filter((r) => r.paid).reduce((a, r) => a + r.amount, 0);
  const allPending = allRows.filter((r) => !r.paid).reduce((a, r) => a + r.amount, 0);
  const allOnline = allRows.filter((r) => r.paid && ["UPI", "CARD", "ONLINE", "NETBANKING"].includes((r.method ?? "").toUpperCase())).reduce((a, r) => a + r.amount, 0);

  const pill = (active: boolean) =>
    cn("whitespace-nowrap rounded-full px-4 py-2 font-label-lg text-label-lg transition-colors", active ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low");

  const statusChip = (paid: boolean) =>
    paid ? <span className="inline-flex items-center rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">Paid</span> : <span className="inline-flex items-center rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">Pending</span>;

  return (
    <>
      <PageHeader title="Payments" sub="Track collections, pending invoices, and store/event revenue in one ledger." />

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Metric icon={<span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>} label="Collected" value={inr(allCollected)} tone="good" />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">schedule</span>} label="Pending" value={inr(allPending)} tone={allPending ? "alert" : "default"} />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">qr_code_2</span>} label="Online share" value={inr(allOnline)} hint="Razorpay-verified" />
        <Metric icon={<span className="material-symbols-outlined text-[18px]">receipt_long</span>} label="Transactions" value={allRows.length} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => <button key={f} className={pill(filter === f)} onClick={() => setFilter(f)}>{f === "all" ? "All" : f}</button>)}
        <div className="relative ml-auto w-full max-w-64">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-low/50 py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search invoice or customer..." aria-label="Search ledger" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="flex flex-col gap-3 border-b border-outline-variant px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Transactions Ledger</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Showing <span className="font-semibold text-on-surface tabular-nums">{rows.length}</span> entries</p>
          </div>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/60">
                <th className="whitespace-nowrap px-6 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Invoice ID</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Type</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Customer</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">For</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Method</th>
                <th className="whitespace-nowrap px-4 py-3.5 text-right font-label-sm text-label-sm text-on-surface-variant">Amount (₹)</th>
                <th className="whitespace-nowrap px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/70">
              {rows.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-surface-container-low/40">
                  <td className="whitespace-nowrap px-6 py-4 font-label-lg text-label-lg text-primary tabular-nums">{r.id}</td>
                  <td className="whitespace-nowrap px-4 py-4"><span className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{r.type}</span></td>
                  <td className="whitespace-nowrap px-4 py-4 font-body-md text-body-md font-medium text-on-surface">{r.who}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-body-sm text-body-sm text-on-surface-variant">{r.what}</td>
                  <td className="whitespace-nowrap px-4 py-4 font-body-sm text-body-sm text-on-surface">{r.method}</td>
                  <td className="whitespace-nowrap px-4 py-4 text-right font-label-lg text-label-lg text-on-surface tabular-nums">{inr(r.amount)}</td>
                  <td className="whitespace-nowrap px-4 py-4">{statusChip(r.paid)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} className="px-6 py-12 text-center font-body-sm text-body-sm text-on-surface-variant">No transactions match.</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Mobile: stacked cards */}
        <div className="space-y-3 p-4 md:hidden">
          {rows.map((r) => (
            <div key={r.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label-sm text-label-sm text-primary tabular-nums">{r.id} · {r.type}</span>
                {statusChip(r.paid)}
              </div>
              <p className="mt-1 font-label-lg text-label-lg text-on-surface">{r.who}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{r.what} · {r.method}</p>
              <p className="mt-2 text-right font-price-tabular text-price-tabular text-on-surface tabular-nums">{inr(r.amount)}</p>
            </div>
          ))}
          {rows.length === 0 && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-sm text-body-sm text-on-surface-variant">No transactions match.</p>}
        </div>
      </section>
    </>
  );
}
