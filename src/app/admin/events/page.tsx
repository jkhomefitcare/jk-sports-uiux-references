"use client";

import { useState } from "react";
import { Metric, PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { IconCash, IconCheck, IconTimer, IconTicket } from "@/components/icons";
import { checkInRegistration, useAdminData } from "@/lib/api";
import { EVENTS } from "@/lib/data";
import { cn, fmtDate, inr } from "@/lib/utils";

export default function AdminEvents() {
  const s = useAdminData();
  const [sel, setSel] = useState("e1");
  const ev = EVENTS.find((e) => e.id === sel)!;
  const regs = s.registrations.filter((r) => r.eventId === sel);
  const total = ev.base + regs.length;

  const exportCsv = () => {
    const rows = [["ID", "Name", "Phone", "Category", "Amount", "Method", "Checked-in"], ...regs.map((r) => [r.id, r.name, r.phone, r.category, r.amount, r.method, r.checkedIn ? "Yes" : "No"])];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.name.replace(/\s+/g, "-")}-participants.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Participant list exported (CSV / Excel)");
  };

  return (
    <>
      <PageHeader title="Events & registrations" sub="Competitions, workshops and paid registrations with Razorpay.">
        <button className="btn btn-primary btn-sm" disabled title="Coming soon">+ Create event</button>
      </PageHeader>

      <div className="mb-6 grid gap-3 md:grid-cols-4">
        {EVENTS.map((e) => (
          <button key={e.id} onClick={() => setSel(e.id)} className={cn("card p-4 text-left transition", sel === e.id && "ring-2 ring-sage-600")}>
            <p className="text-xs text-sage-500">{e.type} · {fmtDate(e.date)}</p>
            <p className="font-display mt-1 font-semibold leading-snug">{e.name}</p>
            <p className="mt-2 text-xs text-sage-600">{e.base + s.registrations.filter((r) => r.eventId === e.id).length}/{e.max} registered · {inr(e.fee)}</p>
          </button>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Metric icon={<IconTicket className="h-4 w-4" />} label="Registered" value={total} hint={`of ${ev.max} capacity`} />
        <Metric icon={<IconCash className="h-4 w-4" />} label="Revenue" value={inr(total * ev.fee)} hint={`${inr(ev.fee)} per head`} tone="good" />
        <Metric icon={<IconCheck className="h-4 w-4" />} label="Checked in" value={regs.filter((r) => r.checkedIn).length} hint="QR check-in on event day" />
        <Metric icon={<IconTimer className="h-4 w-4" />} label="Deadline" value={fmtDate(ev.deadline)} hint="Registration closes" />
      </div>

      <div className="card overflow-x-auto">
        <div className="flex items-center justify-between border-b border-sage-100 px-5 py-4">
          <h2 className="font-display text-lg font-semibold">Participants · {ev.name}</h2>
          <button className="btn btn-ghost btn-sm" onClick={exportCsv}>⬇ Export Excel / CSV</button>
        </div>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-sage-50/60 text-xs uppercase tracking-wider text-sage-500"><tr><th className="px-5 py-3">Reg. ID</th><th className="px-5 py-3">Name</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Paid</th><th className="px-5 py-3">Check-in</th></tr></thead>
          <tbody className="divide-y divide-sage-100">
            {regs.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3 font-mono text-xs">{r.id}</td>
                <td className="px-5 py-3"><b>{r.name}</b><br /><span className="text-xs text-sage-500">{r.phone}</span></td>
                <td className="px-5 py-3">{r.category}</td>
                <td className="px-5 py-3">{inr(r.amount)} <span className="text-xs text-sage-500">· {r.method}</span></td>
                <td className="px-5 py-3"><button className={cn("btn btn-sm", r.checkedIn ? "btn-primary" : "btn-ghost")} onClick={() => checkInRegistration(r.id)}>{r.checkedIn ? "✓ Checked in" : "Check in"}</button></td>
              </tr>
            ))}
            {regs.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-sage-500">No registrations yet — register from the public Events page to see it here.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
