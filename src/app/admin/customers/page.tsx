"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { Drawer, Stars, StatusBadge, ConfirmDialog, toast } from "@/components/ui";
import { createCustomer, useAdminData, removeCustomer, updateCustomer } from "@/lib/api";
import { bookingTotal, getTrainer, serviceOf, useNow } from "@/lib/store";
import { fmtDate, fmtSlot, inr, whatsappLink } from "@/lib/utils";
import { cn } from "@/lib/utils";

const SEGMENTS: { key: string; label: string; match: (state: { total: number; active: number; home: number }) => boolean }[] = [
  { key: "all", label: "All Patients", match: () => true },
  { key: "active", label: "Active Rehab", match: ({ active }) => active > 0 },
  { key: "home", label: "Home Visit", match: ({ home }) => home > 0 },
  { key: "repeat", label: "Frequent", match: ({ total }) => total >= 2 },
];

export default function CustomersPage() {
  const s = useAdminData();
  const now = useNow(60000);
  const [q, setQ] = useState("");
  const [seg, setSeg] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<{ id: string; name: string } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [newBusy, setNewBusy] = useState(false);
  const [newForm, setNewForm] = useState({ name: "", phone: "", area: "", address: "" });

  const rows = useMemo(
    () =>
      s.customers
        .map((c) => {
          const bs = s.bookings.filter((b) => b.customerId === c.id);
          const active = bs.filter((b) => b.status !== "cancelled").length;
          const home = bs.filter((b) => b.mode === "home" && b.status !== "cancelled").length;
          return { c, bs, total: bs.length, active, home, spent: bs.filter((b) => b.payment.status === "paid").reduce((a, b) => a + bookingTotal(b), 0) };
        })
        .filter((r) => {
          const segm = SEGMENTS.find((x) => x.key === seg)!;
          return segm.match(r) && `${r.c.name} ${r.c.phone} ${r.c.area}`.toLowerCase().includes(q.toLowerCase());
        }),
    [s.customers, s.bookings, q, seg]
  );

  const sel = s.customers.find((c) => c.id === open);
  const selBookings = s.bookings.filter((b) => b.customerId === open);

  const activePlans = s.customers.filter((c) => s.bookings.some((b) => b.customerId === c.id && b.status !== "cancelled")).length;
  const repeatRate = s.customers.length ? Math.round((s.customers.filter((c) => s.bookings.filter((b) => b.customerId === c.id).length >= 2).length / s.customers.length) * 100) : 0;
  const followUps = s.bookings.filter((b) => b.status === "departed" && now && now - b.createdAt < 48 * 3600000).length;

  const handleRemove = async () => {
    if (!confirmTarget) return;
    setConfirmBusy(true);
    try {
      await removeCustomer(confirmTarget.id);
      toast(`${confirmTarget.name} removed`);
      setOpen(null);
      setConfirmOpen(false);
      setConfirmTarget(null);
    } catch {
      toast("Remove failed — try again");
    } finally {
      setConfirmBusy(false);
    }
  };

  const pill = (active: boolean) =>
    cn("whitespace-nowrap rounded-full px-4 py-2 font-label-lg text-label-lg transition-colors", active ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low");

  const initials = (name: string) => name.split(" ").map((p) => p[0]).slice(0, 2).join("");

  const segmentChip = (active: number, home: number) =>
    active === 0 ? <span className="rounded-full bg-surface-container-high px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">Inactive</span> : home > 0 ? <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-tertiary-fixed-variant">Home Visit</span> : <span className="rounded-full bg-primary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-primary-fixed-variant">Active Rehab</span>;

  return (
    <>
      <PageHeader title="Customers" sub="Patient directory, active care plans &amp; clinical records across Rourkela.">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
          onClick={() => setNewOpen(true)}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>+ New Patient
        </button>
      </PageHeader>

      <section className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="relative w-full md:max-w-sm">
          <span className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search name, locality, phone..." aria-label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {SEGMENTS.map((x) => <button key={x.key} className={pill(seg === x.key)} onClick={() => setSeg(x.key)}>{x.label}</button>)}
        </div>
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div><p className="font-label-sm text-label-sm text-on-surface-variant">Total Patients</p><p className="mt-1.5 font-price-tabular text-price-tabular text-on-surface tabular-nums">{s.customers.length}</p><p className="mt-1 flex items-center gap-1 font-body-sm text-body-sm text-primary"><span className="material-symbols-outlined text-[16px]">trending_up</span>Across all sectors</p></div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-low text-primary"><span className="material-symbols-outlined">groups</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div><p className="font-label-sm text-label-sm text-on-surface-variant">Active Care Plans</p><p className="mt-1.5 font-price-tabular text-price-tabular text-on-surface tabular-nums">{activePlans}</p><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Having live bookings</p></div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed-variant"><span className="material-symbols-outlined">clinical_notes</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div><p className="font-label-sm text-label-sm text-on-surface-variant">Repeat Rate</p><p className="mt-1.5 font-price-tabular text-price-tabular text-on-surface tabular-nums">{repeatRate}%</p><p className="mt-1 flex items-center gap-1 font-body-sm text-body-sm text-primary"><span className="material-symbols-outlined text-[16px]">verified</span>Booking again</p></div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-low text-primary"><span className="material-symbols-outlined">verified</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div><p className="font-label-sm text-label-sm text-on-surface-variant">Recent Follow-ups</p><p className="mt-1.5 font-price-tabular text-price-tabular text-on-surface tabular-nums">{followUps}</p><p className="mt-1 font-body-sm text-body-sm text-secondary">Completed in 48 hrs</p></div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-tertiary-fixed text-on-tertiary-fixed-variant"><span className="material-symbols-outlined">notifications_active</span></div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Patient Directory</h2>
          <span className="font-label-sm text-label-sm text-on-surface-variant tabular-nums">Showing {rows.length} patients</span>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-6 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Patient Name</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Phone / Locality</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Services</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Last Session</th>
                <th className="px-4 py-3.5 text-right font-label-sm text-label-sm text-on-surface-variant">Bookings</th>
                <th className="px-6 py-3.5 text-right font-label-sm text-label-sm text-on-surface-variant">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {rows.map(({ c, bs, active, home, spent }) => {
                const last = [...bs].sort((a, b) => (a.date > b.date ? -1 : 1))[0];
                return (
                  <tr key={c.id} tabIndex={0} role="button" aria-label={`Open customer ${c.name}`} onClick={() => setOpen(c.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(c.id); } }} className="cursor-pointer transition-colors hover:bg-surface-container-low/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-fixed font-label-lg text-label-lg text-on-primary-fixed-variant">{initials(c.name)}</span>
                        <div>
                          <p className="font-label-lg text-label-lg text-on-surface">{c.name}</p>
                          <div className="mt-0.5">{segmentChip(active, home)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-body-sm text-body-sm text-on-surface tabular-nums">{c.phone}</p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">{c.area}</p>
                    </td>
                    <td className="px-4 py-4 font-body-md text-body-md text-on-surface">{bs.length ? serviceOf([...bs].sort((a, b) => (a.date > b.date ? -1 : 1))[0].service).name : "—"}</td>
                    <td className="px-4 py-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums">{last ? fmtDate(last.date) : "—"}</td>
                    <td className="px-4 py-4 text-right font-label-lg text-label-lg text-on-surface tabular-nums">{bs.length}</td>
                    <td className="px-6 py-4 text-right">
                      <button className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-1.5 font-label-lg text-label-lg text-primary transition-colors hover:bg-surface-container-low" onClick={(e) => { e.stopPropagation(); setOpen(c.id); }}>View Record</button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={6} className="px-6 py-12 text-center"><span className="material-symbols-outlined text-4xl text-on-surface-variant">person_search</span><p className="mt-2 font-headline-sm text-headline-sm text-on-surface">No matching patients found</p><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Try adjusting your search or segment filter.</p></td></tr>}
            </tbody>
          </table>
        </div>

        {/* Mobile: stacked cards */}
        <div className="space-y-3 p-4 md:hidden">
          {rows.map(({ c, bs, active, home, spent }) => (
            <button key={c.id} onClick={() => setOpen(c.id)} className="block w-full rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="font-label-lg text-label-lg text-on-surface">{c.name}</p>
                {segmentChip(active, home)}
              </div>
              <p className="mt-1 font-label-sm text-label-sm text-on-surface-variant tabular-nums">{c.id} · {c.phone}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{c.area}</p>
              <div className="mt-2 flex items-center justify-between font-body-md text-body-md">
                <span className="text-on-surface-variant">Total paid</span>
                <span className="font-semibold text-on-surface tabular-nums">{inr(spent)}</span>
              </div>
              {c.notes && <p className="mt-2 truncate rounded-lg bg-surface-container-low p-2 font-body-sm text-body-sm text-on-surface">{c.notes}</p>}
            </button>
          ))}
          {rows.length === 0 && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-sm text-body-sm text-on-surface-variant">No matching patients found.</p>}
        </div>
      </section>

      <Drawer open={!!sel} onClose={() => setOpen(null)} title={sel?.name ?? ""} width="max-w-xl">
        {sel && (
          <div className="space-y-5">
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <p className="font-label-sm text-label-sm text-on-surface-variant">{sel.id} · customer since {fmtDate(new Date(sel.joined).toISOString().slice(0, 10))}</p>
              <p className="mt-2 font-label-lg text-label-lg text-on-surface tabular-nums">{sel.phone}</p>
              <p className="font-body-md text-body-md text-on-surface-variant">{sel.address}, {sel.area}</p>
              {editingNotes ? (
                <div className="mt-3">
                  <textarea className="input" rows={3} aria-label="Customer notes" autoFocus value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                  <div className="mt-2 flex gap-2">
                    <button className="rounded-lg bg-primary-container px-3.5 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" disabled={savingNotes} onClick={async () => { setSavingNotes(true); try { await updateCustomer(sel.id, { notes: noteDraft }); toast("Notes saved"); setEditingNotes(false); } catch { toast("Could not save notes"); } finally { setSavingNotes(false); } }}>{savingNotes ? "Saving…" : "Save"}</button>
                    <button className="rounded-lg border border-outline-variant px-3.5 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => { setEditingNotes(false); setNoteDraft(sel.notes); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <p className="mt-3 rounded-xl bg-surface-container-low p-3 font-body-sm text-body-sm text-on-surface">{sel.notes || "No special notes."}</p>
              )}
              <div className="mt-4 flex gap-2">
                <a className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" target="_blank" rel="noreferrer" href={whatsappLink(sel.phone, `Hi ${sel.name.split(" ")[0]}, greetings from JK Sports & Wellness!`)}>WhatsApp</a>
                {!editingNotes && <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => { setNoteDraft(sel.notes); setEditingNotes(true); }}>Edit notes</button>}
                <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container" onClick={() => { setConfirmTarget({ id: sel.id, name: sel.name }); setConfirmOpen(true); }}>Remove customer</button>
              </div>
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">History ({selBookings.length})</h3>
            {selBookings.map((b) => (
              <div key={b.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                <div className="flex items-center justify-between"><b className="font-label-lg text-label-lg text-on-surface">{serviceOf(b.service).name}</b><StatusBadge status={b.status} /></div>
                <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant tabular-nums">{b.id} · {fmtDate(b.date)} · {fmtSlot(b.time)} · {getTrainer(b.trainerId)?.name ?? "Unassigned"}</p>
                <p className="mt-1 font-body-md text-body-md text-on-surface">{inr(bookingTotal(b))} · {b.payment.status === "paid" ? "Paid" : "Pending"}</p>
                {b.review && <p className="mt-2 flex items-center gap-2 font-body-sm text-body-sm text-on-surface"><Stars value={b.review.rating} size={12} /> “{b.review.text}”</p>}
              </div>
            ))}
          </div>
        )}
      </Drawer>
      <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)} onConfirm={handleRemove} busy={confirmBusy} />

      {newOpen && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setNewOpen(false)} />
          <div className="absolute left-1/2 top-1/2 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Add new patient</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setNewOpen(false)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-4">
              <div><label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="np-name">Full name *</label><input id="np-name" className="input" value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} /></div>
              <div><label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="np-phone">Mobile *</label><input id="np-phone" className="input" type="tel" inputMode="numeric" value={newForm.phone} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value.replace(/[^\d ]/g, "") })} placeholder="98765 43210" /></div>
              <div><label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="np-area">Locality</label><input id="np-area" className="input" value={newForm.area} onChange={(e) => setNewForm({ ...newForm, area: e.target.value })} /></div>
              <div><label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="np-address">Address</label><input id="np-address" className="input" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} /></div>
              <div className="flex gap-2 pt-2">
                <button
                  className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45"
                  disabled={newBusy || !newForm.name.trim() || newForm.phone.replace(/\D/g, "").length < 10}
                  onClick={async () => {
                    setNewBusy(true);
                    try {
                      await createCustomer(newForm);
                      toast("Patient added");
                      setNewOpen(false);
                      setNewForm({ name: "", phone: "", area: "", address: "" });
                    } catch (e) {
                      toast(e instanceof Error ? e.message : "Could not add patient");
                    } finally {
                      setNewBusy(false);
                    }
                  }}
                >
                  {newBusy ? "Adding…" : "Add patient"}
                </button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setNewOpen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
