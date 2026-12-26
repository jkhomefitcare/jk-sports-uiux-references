"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import {
  createService,
  listAdminServices,
  toggleServiceActive,
  updateService,
  useAdminData,
  type AdminServiceRow,
} from "@/lib/api";
import { cn, inr } from "@/lib/utils";

const MODE_LABEL: Record<string, string> = { home: "Home", centre: "Centre", hospital: "Hospital" };

const EMPTY_FORM = {
  slug: "",
  name: "",
  tagline: "",
  emoji: "🌿",
  price: "",
  duration: "60",
  modes: ["home", "centre"] as string[],
  imageUrl: "",
  description: "",
  includes: [""] as string[],
  benefits: [""] as string[],
  checklist: [""] as string[],
  badge: "",
  active: true,
};

export default function AdminServices() {
  const s = useAdminData();
  const [services, setServices] = useState<AdminServiceRow[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [edit, setEdit] = useState<AdminServiceRow | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editBusy, setEditBusy] = useState(false);

  const load = useCallback(() => {
    listAdminServices()
      .then(setServices)
      .catch(() => setServices([]));
  }, []);

  useEffect(() => {
    let alive = true;
    listAdminServices()
      .then((p) => { if (alive) setServices(p); })
      .catch(() => { if (alive) setServices([]); });
    return () => { alive = false; };
  }, []);

  const toggleActive = async (svc: AdminServiceRow) => {
    const nextActive = !svc.active;
    // Optimistic flip; roll back on server error.
    setServices((prev) => (prev ?? []).map((s) => (s.id === svc.id ? { ...s, active: nextActive } : s)));
    setEditBusy(true);
    try {
      await toggleServiceActive(svc.id, nextActive);
      toast(svc.active ? "Service deactivated" : "Service activated");
    } catch {
      setServices((prev) => (prev ?? []).map((s) => (s.id === svc.id ? { ...s, active: svc.active } : s)));
      toast("Could not toggle service — reverted");
    } finally {
      setEditBusy(false);
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.price.trim() || !form.tagline.trim() || !form.description.trim()) {
      return toast("Name, tagline, price and description are required");
    }
    setBusy(true);
    try {
      await createService({
        slug: form.slug.trim() || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: form.name.trim(),
        tagline: form.tagline.trim(),
        emoji: form.emoji || "🌿",
        pricePaise: Math.round(parseFloat(form.price) * 100),
        durationMin: Math.max(5, parseInt(form.duration) || 60),
        modes: form.modes.filter(Boolean),
        imageUrl: form.imageUrl.trim() || "/images/services/placeholder.jpg",
        description: form.description.trim(),
        includes: form.includes.filter(Boolean),
        benefits: form.benefits.filter(Boolean),
        checklist: form.checklist.filter(Boolean),
        badge: form.badge.trim() || null,
        active: true,
      });
      toast("Service added");
      setOpen(false);
      setForm(EMPTY_FORM);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (svc: AdminServiceRow) => {
    setEdit(svc);
    setEditForm({
      slug: svc.slug,
      name: svc.name,
      tagline: svc.tagline,
      emoji: svc.emoji,
      price: String(svc.pricePaise / 100),
      duration: String(svc.durationMin),
      modes: svc.modes,
      imageUrl: svc.imageUrl,
      description: svc.description,
      includes: svc.includes,
      benefits: svc.benefits,
      checklist: svc.checklist,
      badge: svc.badge ?? "",
      active: svc.active,
    });
  };

  const saveEdit = async () => {
    if (!edit) return;
    if (!editForm.name.trim() || !editForm.price.trim() || !editForm.tagline.trim() || !editForm.description.trim()) {
      return toast("Name, tagline, price and description are required");
    }
    setEditBusy(true);
    try {
      await updateService(edit.id, {
        name: editForm.name.trim(),
        tagline: editForm.tagline.trim(),
        emoji: editForm.emoji || "🌿",
        pricePaise: Math.round(parseFloat(editForm.price) * 100),
        durationMin: Math.max(5, parseInt(editForm.duration) || 60),
        modes: editForm.modes.filter(Boolean),
        imageUrl: editForm.imageUrl.trim() || undefined,
        description: editForm.description.trim(),
        includes: editForm.includes.filter(Boolean),
        benefits: editForm.benefits.filter(Boolean),
        checklist: editForm.checklist.filter(Boolean),
        badge: editForm.badge.trim() || null,
        active: editForm.active,
      });
      toast("Service updated");
      setEdit(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed — try again");
    } finally {
      setEditBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";
  const chip = (active: boolean) =>
    active
      ? "rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant"
      : "rounded-full bg-error-container px-2.5 py-1 font-label-sm text-label-sm text-on-error-container";

  return (
    <>
      <PageHeader title="Services & prices" sub="Edit service catalogue and pricing. Changes go live on the website immediately.">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
          onClick={() => setOpen(true)}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>+ Add service
        </button>
      </PageHeader>

      <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="border-b border-outline-variant px-5 py-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Service catalogue ({services?.length ?? 0})</h2>
        </div>
        <table className="mt-0 w-full min-w-[700px] text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr>
              <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Service</th>
              <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Price</th>
              <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Modes</th>
              <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th>
              <th className="px-5 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {(services ?? []).map((svc) => (
              <tr key={svc.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-xl">{svc.emoji}</span>
                    <span className="min-w-0">
                      <b className="block truncate font-label-lg text-label-lg text-on-surface">{svc.name}</b>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">{svc.tagline}</span>
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3 font-label-lg text-label-lg text-on-surface tabular-nums">
                  {inr(svc.pricePaise / 100)}
                </td>
                <td className="px-5 py-3 font-body-sm text-body-sm text-on-surface-variant">
                  {svc.modes.map((m) => <span key={m} className="inline-block mr-1">{MODE_LABEL[m]}</span>)}
                </td>
                <td className="px-5 py-3">
                  <span className={chip(svc.active)}>{svc.active ? "Active" : "Inactive"}</span>
                </td>
                <td className="px-5 py-3 text-right">
                  <div className="flex items-center gap-1.5">
                    <button
                      className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low"
                      onClick={() => openEdit(svc)}
                    >
                      Edit
                    </button>
                    <button
                      className={cn("rounded-lg px-3 py-1.5 font-label-sm text-label-sm transition-colors", svc.active ? "bg-error-container text-on-error-container hover:bg-error" : "bg-tertiary-fixed text-on-tertiary-fixed-variant hover:bg-tertiary-fixed")}
                      onClick={() => toggleActive(svc)}
                      disabled={editBusy}
                    >
                      {svc.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {(services ?? []).length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">
                  No services yet — add your first one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Add service</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(false)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-container text-3xl">{form.emoji || "🌿"}</span>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) setForm({ ...form, imageUrl: URL.createObjectURL(f) }); }}
                  />
                  <button className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => (document.getElementById("svc-img-input") as HTMLInputElement)?.click()}>
                    <span className="material-symbols-outlined mr-1 align-middle text-[16px]">add_a_photo</span>Upload image
                  </button>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Fallback: /images/services/placeholder.jpg if empty.</p>
                  <input id="svc-img-input" type="file" accept="image/*" className="hidden" style={{ display: "none" }} />
                </div>
              </div>
              <div><label className={label} htmlFor="svc-slug">Slug *</label><input id="svc-slug" className={input} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. home-massage" /></div>
              <div><label className={label} htmlFor="svc-name">Name *</label><input id="svc-name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className={label} htmlFor="svc-tagline">Tagline *</label><input id="svc-tagline" className={input} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="svc-price">Price (₹) *</label><input id="svc-price" className={input} type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                <div><label className={label} htmlFor="svc-duration">Duration (min) *</label><input id="svc-duration" className={input} type="number" min="5" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {["home", "centre", "hospital"].map((m) => (
                  <label key={m} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.modes.includes(m)}
                      onChange={(e) => {
                        const next = e.target.checked ? [...form.modes, m] : form.modes.filter((x) => x !== m);
                        setForm({ ...form, modes: next });
                      }}
                      className="rounded border-primary-container text-primary-container bg-surface-container-low focus:ring-0"
                    />
                    {MODE_LABEL[m]}
                  </label>
                ))}
              </div>
              <div><label className={label} htmlFor="svc-description">Description *</label><textarea id="svc-description" className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
              <div><label className={label} htmlFor="svc-emoji">Emoji</label><input id="svc-emoji" className={input} value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} maxLength={8} /></div>
              <div><label className={label} htmlFor="svc-badge">Badge</label><input id="svc-badge" className={input} value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value })} placeholder="e.g. Most booked" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Includes (comma-separated)</label>
                  <input id="svc-includes" className={input} value={form.includes.join(",")} onChange={(e) => setForm({ ...form, includes: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Benefits (comma-separated)</label>
                  <input id="svc-benefits" className={input} value={form.benefits.join(",")} onChange={(e) => setForm({ ...form, benefits: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Checklist (comma-separated)</label>
                  <input id="svc-checklist" className={input} value={form.checklist.join(",")} onChange={(e) => setForm({ ...form, checklist: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={save}>
                  {busy ? "Saving…" : "Add service"}
                </button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {edit && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setEdit(null)} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Edit service</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setEdit(null)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-container text-3xl">{editForm.emoji}</span>
                <div>
                  {edit.imageUrl && (
                    <>
                      <img src={edit.imageUrl} alt="" className="h-16 w-16 rounded-xl border border-outline-variant object-cover" />
                      <button className="mt-2 rounded-lg border border-error/40 px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40" onClick={() => setEditForm({ ...editForm, imageUrl: "" })}>
                        Remove image
                      </button>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) setEditForm({ ...editForm, imageUrl: URL.createObjectURL(f) }); }}
                  />
                  <button className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => (document.getElementById("svc-img-edit-input") as HTMLInputElement)?.click()}>
                    <span className="material-symbols-outlined mr-1 align-middle text-[16px]">add_a_photo</span>{edit.imageUrl ? "Replace image" : "Upload image"}
                  </button>
                  <input id="svc-img-edit-input" type="file" accept="image/*" className="hidden" style={{ display: "none" }} />
                </div>
              </div>
              <div><label className={label} htmlFor="esv-slug">Slug</label><input id="esv-slug" className={input} value={editForm.slug} onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })} /></div>
              <div><label className={label} htmlFor="esv-name">Name *</label><input id="esv-name" className={input} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div><label className={label} htmlFor="esv-tagline">Tagline *</label><input id="esv-tagline" className={input} value={editForm.tagline} onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="esv-price">Price (₹) *</label><input id="esv-price" className={input} type="number" min="0" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} /></div>
                <div><label className={label} htmlFor="esv-duration">Duration (min) *</label><input id="esv-duration" className={input} type="number" min="5" value={editForm.duration} onChange={(e) => setEditForm({ ...editForm, duration: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {["home", "centre", "hospital"].map((m) => (
                  <label key={m} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.modes.includes(m)}
                      onChange={(e) => {
                        const next = e.target.checked ? [...editForm.modes, m] : editForm.modes.filter((x) => x !== m);
                        setEditForm({ ...editForm, modes: next });
                      }}
                      className="rounded border-primary-container text-primary-container bg-surface-container-low focus:ring-0"
                    />
                    {MODE_LABEL[m]}
                  </label>
                ))}
              </div>
              <div><label className={label} htmlFor="esv-description">Description *</label><textarea id="esv-description" className={input} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} /></div>
              <div><label className={label} htmlFor="esv-emoji">Emoji</label><input id="esv-emoji" className={input} value={editForm.emoji} onChange={(e) => setEditForm({ ...editForm, emoji: e.target.value })} maxLength={8} /></div>
              <div><label className={label} htmlFor="esv-badge">Badge</label><input id="esv-badge" className={input} value={editForm.badge} onChange={(e) => setEditForm({ ...editForm, badge: e.target.value })} /></div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Includes (comma-separated)</label>
                  <input id="esv-includes" className={input} value={editForm.includes.join(",")} onChange={(e) => setEditForm({ ...editForm, includes: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Benefits (comma-separated)</label>
                  <input id="esv-benefits" className={input} value={editForm.benefits.join(",")} onChange={(e) => setEditForm({ ...editForm, benefits: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
                <div>
                  <label className="mb-1 block font-label-lg text-label-lg text-on-surface">Checklist (comma-separated)</label>
                  <input id="esv-checklist" className={input} value={editForm.checklist.join(",")} onChange={(e) => setEditForm({ ...editForm, checklist: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.active}
                    onChange={(e) => setEditForm({ ...editForm, active: e.target.checked })}
                    className="rounded border-primary-container text-primary-container bg-surface-container-low focus:ring-0"
                  />
                  Active on website
                </label>
              </div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={editBusy} onClick={saveEdit}>
                  {editBusy ? "Saving…" : "Save changes"}
                </button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEdit(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
