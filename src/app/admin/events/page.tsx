"use client";

import { useEffect, useState } from "react";
import { Metric, PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { IconCash, IconCheck, IconTimer, IconTicket } from "@/components/icons";
import { checkInRegistration, createEvent, listAdminEvents, useAdminData, type AdminEventRow } from "@/lib/api";
import { EVENTS as STATIC_EVENTS } from "@/lib/data";
import { cn, fmtDate, inr } from "@/lib/utils";

const EMPTY_FORM = { name: "", type: "Workshop", fee: "", date: "", deadline: "", venue: "", max: "40", description: "" };

export default function AdminEvents() {
  const s = useAdminData();
  const [events, setEvents] = useState<AdminEventRow[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    let alive = true;
    listAdminEvents()
      .then((evs) => {
        if (!alive) return;
        const list = evs.length
          ? evs
          : STATIC_EVENTS.map((e) => ({
              id: e.id,
              slug: e.id,
              name: e.name,
              type: e.type,
              feePaise: Math.round(e.fee * 100),
              date: e.date,
              deadline: e.deadline,
              venue: e.venue,
              maxParticipants: e.max,
              imageUrl: e.image ?? null,
              description: e.description ?? null,
              categories: e.categories ?? null,
              highlights: e.highlights ?? null,
              active: true,
            }));
        setEvents(list);
        if (list[0]) setSel((prev) => prev ?? list[0].id);
      })
      .catch(() => setEvents([]));
    return () => {
      alive = false;
    };
  }, []);

  const ev = events?.find((e) => e.id === sel) ?? events?.[0] ?? null;
  const regs = s.registrations.filter((r) => r.eventId === sel || r.eventId === ev?.slug);
  const total = (ev?.maxParticipants ? (ev.maxParticipants as number) : 0) ? (ev?.baseRegistrations ?? 0) + regs.length : regs.length;
  const fee = ev ? ev.feePaise / 100 : 0;

  const exportCsv = () => {
    if (!ev) return;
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

  const save = async () => {
    if (!form.name.trim() || !form.date || !form.deadline || !form.venue.trim() || !form.fee.trim()) return toast("Name, dates, venue and fee are required");
    setBusy(true);
    try {
      await createEvent({
        name: form.name.trim(),
        type: form.type,
        feePaise: Math.round(parseFloat(form.fee) * 100),
        date: form.date,
        deadline: form.deadline,
        venue: form.venue.trim(),
        maxParticipants: Math.max(1, parseInt(form.max) || 40),
        description: form.description.trim() || undefined,
      });
      toast("Event created");
      setOpen(false);
      setForm(EMPTY_FORM);
      listAdminEvents().then((evs) => { if (evs.length) { setEvents(evs); setSel(evs[0].id); } });
    } catch {
      toast("Save failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <>
      <PageHeader title="Events & registrations" sub="Competitions, workshops and paid registrations.">
        <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>+ Create event</button>
      </PageHeader>

      <div className="mb-6 grid gap-3 md:grid-cols-4">
        {(events ?? []).map((e) => (
          <button key={e.id} onClick={() => setSel(e.id)} className={cn("card p-4 text-left transition", sel === e.id && "ring-2 ring-sage-600")}>
            <p className="text-xs text-sage-500">{e.type} · {fmtDate(e.date)}</p>
            <p className="font-display mt-1 font-semibold leading-snug">{e.name}</p>
            <p className="mt-2 text-xs text-sage-600">{s.registrations.filter((r) => r.eventId === e.id || r.eventId === e.slug).length}/{e.maxParticipants} registered · {inr(e.feePaise / 100)}</p>
          </button>
        ))}
        {(events ?? []).length === 0 && <p className="card p-4 text-sm text-sage-500">No events yet — create your first one.</p>}
      </div>

      {ev && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Metric icon={<IconTicket className="h-4 w-4" />} label="Registered" value={total} hint={`of ${ev.maxParticipants} capacity`} />
            <Metric icon={<IconCash className="h-4 w-4" />} label="Revenue" value={inr(total * fee)} hint={`${inr(fee)} per head`} tone="good" />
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
      )}

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Create event</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(false)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-4">
              <div><label className={label} htmlFor="ev-name">Event name *</label><input id="ev-name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="ev-type">Type</label><select id="ev-type" className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option>Competition</option><option>Workshop</option><option>Fitness Run</option><option>Challenge</option></select></div>
                <div><label className={label} htmlFor="ev-fee">Fee (₹) *</label><input id="ev-fee" className={input} type="number" min="0" step="1" value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="ev-date">Date *</label><input id="ev-date" className={input} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
                <div><label className={label} htmlFor="ev-deadline">Registration deadline *</label><input id="ev-deadline" className={input} type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></div>
              </div>
              <div><label className={label} htmlFor="ev-venue">Venue *</label><input id="ev-venue" className={input} value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="ev-max">Capacity</label><input id="ev-max" className={input} type="number" min="1" value={form.max} onChange={(e) => setForm({ ...form, max: e.target.value })} /></div>
              </div>
              <div><label className={label} htmlFor="ev-desc">Description</label><textarea id="ev-desc" className={input} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={save}>{busy ? "Creating…" : "Create event"}</button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
