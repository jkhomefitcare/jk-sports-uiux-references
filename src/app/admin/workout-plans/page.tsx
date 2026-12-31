"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import {
  createWorkoutPlanTemplate,
  deleteWorkoutPlanTemplate,
  getWorkoutPlanTemplate,
  listWorkoutPlanTemplates,
  upsertWorkoutPlanItems,
  updateWorkoutPlanTemplate,
  type WorkoutPlanItem,
  type WorkoutPlanTemplate,
} from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import { cn, inr } from "@/lib/utils";

const DEFAULT_CATEGORIES = ["Warmup", "Mobility", "Strength", "Rehab", "Cool-down", "General", "Cardio", "Balance"];

const EMPTY_TEMPLATE = {
  name: "",
  category: "General",
  description: "",
  dayCount: 1,
  isActive: true,
  coverImageUrl: "",
  sourcePdfUrl: "",
};

const EMPTY_ITEM: Partial<WorkoutPlanItem> = {
  name: "",
  category: "General",
  subcategory: "",
  exerciseId: null,
  sets: null,
  reps: null,
  durationSec: null,
  restSec: null,
  cues: "",
  targetAreas: [],
  mediaUrl: null,
  dayOfWeek: null,
  isWarmup: false,
  isCoolDown: false,
};

type LocalItem = WorkoutPlanItem & { mediaFile?: File };

export default function AdminWorkoutPlans() {
  const [templates, setTemplates] = useState<WorkoutPlanTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] = useState(EMPTY_TEMPLATE);
  const [items, setItems] = useState<LocalItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [itemBusy, setItemBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    listWorkoutPlanTemplates(true)
      .then((rows) => { setTemplates(rows); setLoading(false); })
      .catch(() => { setLoading(false); toast("Failed to load plans"); });
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleActive = async (t: WorkoutPlanTemplate) => {
    const next = !t.isActive;
    setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, isActive: next } : x)));
    setItemBusy(true);
    try {
      await updateWorkoutPlanTemplate(t.id, { isActive: next });
      toast(t.isActive ? "Plan deactivated" : "Plan activated");
    } catch (e) {
      setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, isActive: t.isActive } : x)));
      toast("Could not toggle plan — reverted");
    } finally { setItemBusy(false); }
  };

  // Drop fully-blank rows, reject half-filled rows without a name, upload any
  // newly picked images, and never persist blob: URLs.
  const prepareSave = async () => {
    const isBlank = (it: LocalItem) =>
      !it.name?.trim() && !it.cues?.trim() && !(it.targetAreas?.length) &&
      it.sets == null && it.reps == null && it.durationSec == null && it.restSec == null &&
      !it.mediaUrl && !it.mediaFile;
    const cleaned = items.filter((it) => !isBlank(it));
    const badIdx = cleaned.findIndex((it) => !it.name?.trim());
    if (badIdx >= 0) {
      toast(`Exercise row ${badIdx + 1} needs a name — fill it in or remove it`);
      return null;
    }
    setUploadBusy(true);
    try {
      const coverUrl = coverFile
        ? await uploadToStorage(coverFile, "exercises")
        : templateForm.coverImageUrl.trim() && !templateForm.coverImageUrl.startsWith("blob:")
          ? templateForm.coverImageUrl.trim()
          : null;
      const pdfUrl = templateForm.sourcePdfUrl.trim() && !templateForm.sourcePdfUrl.startsWith("blob:")
        ? templateForm.sourcePdfUrl.trim()
        : null;
      const payload = await Promise.all(cleaned.map(async (it) => ({
        name: it.name.trim(),
        category: it.category || "General",
        subcategory: it.subcategory || undefined,
        exerciseId: it.exerciseId || undefined,
        sets: it.sets != null ? Number(it.sets) : null,
        reps: it.reps != null ? Number(it.reps) : null,
        durationSec: it.durationSec != null ? Number(it.durationSec) : null,
        restSec: it.restSec != null ? Number(it.restSec) : null,
        cues: it.cues || undefined,
        targetAreas: it.targetAreas ?? [],
        mediaUrl: it.mediaFile
          ? await uploadToStorage(it.mediaFile, "exercises")
          : it.mediaUrl && !it.mediaUrl.startsWith("blob:") ? it.mediaUrl : undefined,
        dayOfWeek: it.dayOfWeek != null ? Number(it.dayOfWeek) : null,
        isWarmup: it.isWarmup,
        isCoolDown: it.isCoolDown,
      })));
      return { coverUrl, pdfUrl, payload };
    } finally { setUploadBusy(false); }
  };

  const resetEditor = () => {
    setOpen(false);
    setEditId(null);
    setTemplateForm(EMPTY_TEMPLATE);
    setItems([]);
    setCoverFile(null);
  };

  const saveTemplate = async () => {
    if (!templateForm.name.trim()) return toast("Plan name is required");
    if (busy) return;
    setBusy(true);
    try {
      const prepared = await prepareSave();
      if (!prepared) return;
      const row = await createWorkoutPlanTemplate({
        name: templateForm.name.trim(),
        category: templateForm.category,
        description: templateForm.description.trim() || undefined,
        dayCount: Math.max(1, Number(templateForm.dayCount) || 1),
        isActive: templateForm.isActive,
        coverImageUrl: prepared.coverUrl,
        sourcePdfUrl: prepared.pdfUrl,
      });
      await upsertWorkoutPlanItems(row.id, prepared.payload);
      toast("Workout plan saved");
      resetEditor();
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed");
    } finally { setBusy(false); }
  };

  const openEdit = async (t: WorkoutPlanTemplate) => {
    setItemBusy(true);
    try {
      const dto = await getWorkoutPlanTemplate(t.id);
      if (!dto) {
        toast("Plan not found — it may have been deleted");
        load();
        return;
      }
      setEditId(t.id);
      setTemplateForm({
        name: t.name,
        category: t.category,
        description: t.description ?? "",
        dayCount: t.dayCount,
        isActive: t.isActive,
        coverImageUrl: t.coverImageUrl ?? "",
        sourcePdfUrl: t.sourcePdfUrl ?? "",
      });
      setItems(dto.items.map((it) => ({ ...it })));
      setCoverFile(null);
      setOpen(true);
    } catch {
      toast("Could not load plan exercises — edit cancelled so nothing is overwritten");
    } finally { setItemBusy(false); }
  };

  const saveEdit = async () => {
    if (!editId) return;
    if (!templateForm.name.trim()) return toast("Plan name is required");
    if (itemBusy) return;
    setItemBusy(true);
    try {
      const prepared = await prepareSave();
      if (!prepared) return;
      await updateWorkoutPlanTemplate(editId, {
        name: templateForm.name.trim(),
        category: templateForm.category,
        description: templateForm.description.trim() || undefined,
        dayCount: Math.max(1, Number(templateForm.dayCount) || 1),
        isActive: templateForm.isActive,
        coverImageUrl: prepared.coverUrl,
        sourcePdfUrl: prepared.pdfUrl,
      });
      await upsertWorkoutPlanItems(editId, prepared.payload);
      toast("Plan updated");
      resetEditor();
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed");
    } finally { setItemBusy(false); }
  };

  const deleteTemplate = async (t: WorkoutPlanTemplate) => {
    if (!window.confirm(`Delete "${t.name}"? This cannot be undone.`)) return;
    setItemBusy(true);
    try {
      await deleteWorkoutPlanTemplate(t.id);
      toast("Plan deleted");
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Delete failed");
    } finally { setItemBusy(false); }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";
  const categoryFor = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes("warm")) return "Warmup";
    if (n.includes("cool")) return "Cool-down";
    if (n.includes("stretch") || n.includes("mobility")) return "Mobility";
    if (n.includes("strength") || n.includes("push") || n.includes("squat")) return "Strength";
    return "General";
  };

  const chip = (active: boolean) => active
    ? "rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant"
    : "rounded-full bg-error-container px-2.5 py-1 font-label-sm text-label-sm text-on-error-container";

  const visibleTemplates = templates.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q);
  });

  return (
    <>
      <PageHeader title="Workout Plan Templates" sub="Reusable exercise plans admins can apply to bookings in one click.">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
          onClick={() => { setEditId(null); setTemplateForm(EMPTY_TEMPLATE); setItems([]); setCoverFile(null); setOpen(true); }}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>+ New plan template
        </button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative ml-auto max-w-56 flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search plans…" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
        <table className="w-full min-w-[860px] text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Plan</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Category</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Days / wk</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Items</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th>
              <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">PDF</th>
              <th className="px-5 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visibleTemplates.map((t) => {
              return (
                <tr key={t.id} className="transition-colors hover:bg-surface-container-low/60">
                  <td className="px-4 py-3">
                    <p className="font-label-lg text-label-lg text-on-surface">{t.name}</p>
                    {t.description && <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-1">{t.description}</p>}
                  </td>
                  <td className="px-4 py-3"><span className={chip(true)}>{t.category}</span></td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant tabular-nums">{t.dayCount}</td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{t.itemCount ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className={chip(t.isActive)}>{t.isActive ? "Active" : "Inactive"}</span>
                  </td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{t.sourcePdfUrl ? "Uploaded" : "—"}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low"
                        disabled={itemBusy}
                        onClick={() => openEdit(t)}
                      >
                        Edit
                      </button>
                      <button
                        className={cn("rounded-lg px-3 py-1.5 font-label-sm text-label-sm transition-colors", t.isActive ? "bg-error-container text-on-error-container hover:bg-error" : "bg-tertiary-fixed text-on-tertiary-fixed-variant hover:bg-tertiary-fixed")}
                        disabled={itemBusy}
                        onClick={() => toggleActive(t)}
                      >
                        {t.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40"
                        disabled={itemBusy}
                        onClick={() => deleteTemplate(t)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {loading && <tr><td colSpan={7} className="px-4 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">Loading plans…</td></tr>}
            {!loading && templates.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No plans yet — create your first workout plan template.</td></tr>}
            {!loading && templates.length > 0 && visibleTemplates.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No plans match “{searchQuery}”.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 top-1/2 max-h-[95vh] w-full max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{editId ? "Edit plan" : "New plan"}</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(false)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-5">
              {/* Template header */}
              <div>
                <div><label className={label} htmlFor="wp-name">Plan name *</label><input id="wp-name" className={input} value={templateForm.name} onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder="e.g. Beginner Weight Loss" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={label} htmlFor="wp-category">Category</label>
                    <select id="wp-category" className={input} value={templateForm.category} onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}>
                      {DEFAULT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={label} htmlFor="wp-days">Days per week</label>
                    <input id="wp-days" className={input} type="number" min="1" max="30" value={String(templateForm.dayCount)} onChange={(e) => setTemplateForm({ ...templateForm, dayCount: Math.max(1, Number(e.target.value) || 1) })} />
                  </div>
                </div>
                <div className="mt-2">
                  <label className={label} htmlFor="wp-desc">Description</label>
                  <textarea id="wp-desc" className={input} rows={2} value={templateForm.description} onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })} placeholder="What this plan covers…" />
                </div>
                <div className="mt-2 grid grid-cols-2 gap-4">
                  <div>
                    <label className={label} htmlFor="wp-cover-input">Cover image</label>
                    <input
                      id="wp-cover-input"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0] ?? null; setCoverFile(f); e.target.value = ""; }}
                    />
                    <button type="button" className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => document.getElementById("wp-cover-input")?.click()}>
                      <span className="material-symbols-outlined mr-1 align-middle text-[16px]">image</span>Upload cover
                    </button>
                    {coverFile && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{coverFile.name} (uploads on save)</p>}
                    {!coverFile && templateForm.coverImageUrl && !templateForm.coverImageUrl.startsWith("blob:") && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Current cover saved</p>}
                  </div>
                  <div>
                    <label className={label} htmlFor="wp-pdf">Pre-built PDF link (optional)</label>
                    <input id="wp-pdf" className={input} type="url" value={templateForm.sourcePdfUrl} onChange={(e) => setTemplateForm({ ...templateForm, sourcePdfUrl: e.target.value })} placeholder="https://…/plan.pdf" />
                    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Direct file upload for PDF is not supported yet — host the PDF and paste its link here.</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={templateForm.isActive}
                      onChange={(e) => setTemplateForm({ ...templateForm, isActive: e.target.checked })}
                      className="rounded border-primary-container text-primary-container bg-surface-container-low focus:ring-0"
                    />
                    Active on bookings
                  </label>
                </div>
              </div>

              {/* Items */}
              <div className="border-t border-outline-variant pt-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-label-lg text-label-lg text-on-surface">Plan items (exercises · sets · reps · day)</p>
                  <button
                    className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low"
                    onClick={() => setItems((prev) => [...prev, { ...EMPTY_ITEM, id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, category: categoryFor("") } as unknown as LocalItem])}
                  >
                    <span className="material-symbols-outlined mr-1 align-middle text-[16px]">add</span>Add exercise
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <div key={item.id || `row-${i}`} className="rounded-xl border border-sage-100 p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-fixed font-label-sm text-label-sm text-primary">{i + 1}</span>
                        <span className="font-label-sm text-label-sm text-on-surface font-semibold">{item.name}</span>
                        {item.isWarmup && <span className="ml-2 rounded-full bg-clay px-2 py-0.5 text-[10px] font-bold text-white">Warm-up</span>}
                        {item.isCoolDown && <span className="ml-2 rounded-full bg-tertiary-fixed px-2 py-0.5 text-[10px] font-bold text-on-tertiary-fixed-variant">Cool-down</span>}
                        <button className="ml-auto rounded-lg border border-outline-variant px-2 py-1 font-label-sm text-label-sm text-error hover:bg-error-container/40" onClick={() => setItems(items.filter((_, j) => j !== i))}>✕</button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <label className="text-xs text-sage-600">Name
                          <input className="input mt-1" value={item.name} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder="e.g. Wall push-up" />
                        </label>
                        <label className="text-xs text-sage-600">Category
                          <select className="input mt-1" value={item.category} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)))}>
                            {DEFAULT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </label>
                        <label className="text-xs text-sage-600">Day of week
                          <select className="input mt-1" value={item.dayOfWeek ?? ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, dayOfWeek: e.target.value ? Number(e.target.value) : null } : x)))}>
                            <option value="">Any day</option>
                            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, idx) => <option key={d} value={String(idx + 1)}>{d}</option>)}
                          </select>
                        </label>
                        <label className="text-xs text-sage-600">Sets · Reps
                          <div className="flex gap-1 mt-1">
                            <input className="input w-[60px]" type="number" min="0" value={item.sets != null ? String(item.sets) : ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, sets: e.target.value ? Number(e.target.value) : null } : x)))} placeholder="sets" />
                            <input className="input w-[60px]" type="number" min="0" value={item.reps != null ? String(item.reps) : ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, reps: e.target.value ? Number(e.target.value) : null } : x)))} placeholder="reps" />
                          </div>
                        </label>
                      </div>
                      <div className="grid grid-cols-4 gap-2 mt-2">
                        <label className="text-xs text-sage-600">Dur (s)
                          <input className="input mt-1" type="number" min="0" value={item.durationSec != null ? String(item.durationSec) : ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, durationSec: e.target.value ? Number(e.target.value) : null } : x)))} />
                        </label>
                        <label className="text-xs text-sage-600">Rest (s)
                          <input className="input mt-1" type="number" min="0" value={item.restSec != null ? String(item.restSec) : ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, restSec: e.target.value ? Number(e.target.value) : null } : x)))} />
                        </label>
                        <label className="text-xs text-sage-600">Image
                          <input id={`wp-img-${i}`} type="file" accept="image/*" className="hidden" onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setItems(items.map((x, j) => (j === i ? { ...x, mediaFile: f } : x)));
                            e.target.value = "";
                          }} />
                          <button type="button" className="rounded-lg border border-outline-variant px-3 py-1 font-label-sm text-label-sm text-on-surface" onClick={() => document.getElementById(`wp-img-${i}`)?.click()}>Upload</button>
                          {(item.mediaFile || (item.mediaUrl && !item.mediaUrl.startsWith("blob:"))) && <span className="mt-1 block truncate text-[11px] text-on-surface-variant">{item.mediaFile ? item.mediaFile.name : "Image saved"}</span>}
                        </label>
                        <label className="text-xs text-sage-600">Cues
                          <input className="input mt-1" value={item.cues ?? ""} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, cues: e.target.value } : x)))} placeholder="Postural cues" />
                        </label>
                      </div>
                      <div className="mt-2">
                        <label className="text-xs text-sage-600">Target areas</label>
                        <input className="input" value={item.targetAreas.join(",")} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, targetAreas: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : x)))} placeholder="Chest, Shoulders" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45"
                  disabled={busy || itemBusy || uploadBusy}
                  onClick={editId ? saveEdit : saveTemplate}
                >
                  {busy || itemBusy || uploadBusy ? "Saving…" : "Save plan"}
                </button>
                <button className="rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
