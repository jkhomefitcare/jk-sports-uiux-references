"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { createExercise, deactivateExercise, listExercises, updateExerciseRow, type ExerciseRow } from "@/lib/api";
import { ExerciseCategoryIcon, ExerciseVisual } from "@/components/ExerciseVisual";
import { uploadToStorage } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const EMPTY = { name: "", category: "Warmup", subcategory: "", targetAreas: "", description: "", cues: "", commonErrors: "", difficulty: "beginner", mediaUrl: "" };

export default function AdminWorkouts() {
  const [rows, setRows] = useState<ExerciseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    listExercises()
      .then((r) => { setRows(r); setError(null); })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load exercises"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let alive = true;
    listExercises()
      .then((r) => { if (alive) { setRows(r); setError(null); } })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : "Failed to load exercises"); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const categories = useMemo(() => ["all", ...Array.from(new Set(rows.map((r) => r.category)))], [rows]);
  const visible = rows.filter(
    (r) => (cat === "all" || r.category === cat) && `${r.name} ${r.subcategory ?? ""} ${(r.targetAreas ?? []).join(" ")}`.toLowerCase().includes(q.toLowerCase()),
  );

  const openCreate = () => { setEditId(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (r: ExerciseRow) => {
    setEditId(r.id);
    setForm({
      name: r.name, category: r.category, subcategory: r.subcategory ?? "",
      targetAreas: (r.targetAreas ?? []).join(", "), description: r.description ?? "",
      cues: r.cues ?? "", commonErrors: (r.commonErrors ?? []).join(", "),
      difficulty: r.difficulty || "beginner", mediaUrl: r.mediaUrl ?? "",
    });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.category.trim()) return toast("Name and category are required");
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      category: form.category.trim(),
      subcategory: form.subcategory.trim() || undefined,
      targetAreas: form.targetAreas.split(",").map((x) => x.trim()).filter(Boolean),
      description: form.description.trim() || undefined,
      cues: form.cues.trim() || undefined,
      commonErrors: form.commonErrors.split(",").map((x) => x.trim()).filter(Boolean),
      difficulty: form.difficulty,
      mediaUrl: form.mediaUrl.trim() || undefined,
    };
    try {
      if (editId) await updateExerciseRow(editId, payload);
      else await createExercise(payload);
      toast(editId ? "Exercise updated" : "Exercise added to library");
      setOpen(false);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <>
      <PageHeader title="Exercise Library" sub="Reusable exercises for workout builder. Variants (e.g. push-up levels) live here; routines are built per booking in the booking drawer.">
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary" onClick={openCreate}>
          <span className="material-symbols-outlined text-[18px]">add</span>+ Add exercise
        </button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {categories.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={cn("whitespace-nowrap rounded-full px-3.5 py-1.5 font-label-sm text-label-sm transition-colors", cat === c ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
            {c === "all" ? "All" : c}
          </button>
        ))}
        <div className="relative ml-auto max-w-56 flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search exercises…" aria-label="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-error/40 bg-error-container/40 p-4 text-center">
          <p className="font-body-md text-body-md text-on-surface">{error}</p>
          <button className="btn btn-primary mt-3" onClick={load}>Retry</button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Exercise</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Illustration</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Category</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Targets</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Difficulty</th><th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th><th className="px-5 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {visible.map((r) => (
              <tr key={r.id} className="transition-colors hover:bg-surface-container-low/60">
                <td className="px-5 py-3">
                  <p className="font-label-lg text-label-lg text-on-surface">{r.name}</p>
                  {r.subcategory && <p className="font-body-sm text-body-sm text-on-surface-variant">{r.subcategory}</p>}
                </td>
                <td className="px-4 py-3">
                  {r.mediaUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.mediaUrl} alt={`${r.name} illustration`} loading="lazy" className="h-11 w-[72px] rounded-md border border-outline-variant bg-surface-container-lowest object-contain" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-tertiary-fixed-dim bg-tertiary-fixed/50 px-2 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">
                      <ExerciseCategoryIcon category={r.category} className="h-4 w-4" />
                      Missing
                    </span>
                  )}
                </td>
                <td className="px-4 py-3"><span className="rounded-full bg-surface-container px-2.5 py-1 font-label-sm text-label-sm text-on-surface-variant">{r.category}</span></td>
                <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{(r.targetAreas ?? []).join(", ") || "—"}</td>
                <td className="px-4 py-3 font-body-sm text-body-sm capitalize text-on-surface-variant">{r.difficulty}</td>
                <td className="px-4 py-3">{r.active ? <span className="text-primary">Active</span> : <span className="text-on-surface-variant">Inactive</span>}</td>
                <td className="px-5 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low" onClick={() => openEdit(r)}>Edit</button>
                    {r.active && (
                      <button className="rounded-lg border border-error/40 px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40" onClick={async () => { if (!window.confirm(`Deactivate ${r.name}? It will no longer appear in the builder.`)) return; try { await deactivateExercise(r.id); toast(`${r.name} deactivated`); load(); } catch (e) { toast(e instanceof Error ? e.message : "Failed"); } }}>Deactivate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {loading && <tr><td colSpan={7} className="px-5 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">Loading exercises…</td></tr>}
            {!loading && visible.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No exercises match — add your first one.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{editId ? "Edit exercise" : "Add exercise"}</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(false)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-4">
              <div><label className={label} htmlFor="ex-name">Name *</label><input id="ex-name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Incline Push-up" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label} htmlFor="ex-cat">Category *</label>
                  <input id="ex-cat" className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} list="exercise-categories" placeholder="Warmup / Pushup / Rehab…" />
                  <datalist id="exercise-categories">
                    {["Warmup", "Mobility", "Strength", "Pushup", "Rehab", "Balance", "Breathing", "Cool-down"].map((c) => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div><label className={label} htmlFor="ex-sub">Variant / subcategory</label><input id="ex-sub" className={input} value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} placeholder="e.g. Wall" /></div>
              </div>
              <div><label className={label} htmlFor="ex-targets">Target areas (comma separated)</label><input id="ex-targets" className={input} value={form.targetAreas} onChange={(e) => setForm({ ...form, targetAreas: e.target.value })} placeholder="Chest, Shoulders, Triceps" /></div>
              <div><label className={label} htmlFor="ex-cues">Form cues</label><textarea id="ex-cues" rows={2} className={input} value={form.cues} onChange={(e) => setForm({ ...form, cues: e.target.value })} placeholder="Postural cues the trainer repeats…" /></div>
              <div><label className={label} htmlFor="ex-errors">Common errors (comma separated)</label><input id="ex-errors" className={input} value={form.commonErrors} onChange={(e) => setForm({ ...form, commonErrors: e.target.value })} placeholder="Sagging hips, Half reps" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label} htmlFor="ex-diff">Difficulty</label>
                  <select id="ex-diff" className={input} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                    <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
                  </select>
                </div>
                <div><label className={label} htmlFor="ex-media">Image / video URL</label><input id="ex-media" className={input} value={form.mediaUrl} onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })} placeholder="https://… or /exercises/wall-pushup.svg" /></div>
              </div>
              <div>
                <span className={label}>Illustration (start → end poses)</span>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-outline-variant bg-surface-container-low/60 px-4 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadBusy(true);
                      try {
                        const url = await uploadToStorage(file, "exercises");
                        setForm((f) => ({ ...f, mediaUrl: url }));
                        toast("Illustration uploaded — preview below");
                      } catch (err) {
                        toast(err instanceof Error ? err.message : "Upload failed");
                      } finally {
                        setUploadBusy(false);
                        e.target.value = "";
                      }
                    }}
                  />
                  <span className="material-symbols-outlined text-primary">upload</span>
                  {uploadBusy ? "Uploading…" : form.mediaUrl ? "Replace illustration" : "Upload illustration"}
                </label>
                {form.mediaUrl ? (
                  <ExerciseVisual mediaUrl={form.mediaUrl} category={form.category} name={form.name || "Exercise"} subcategory={form.subcategory} cues={form.cues} expandable imgClassName="h-36" className="mt-2" />
                ) : (
                  <p className="mt-1.5 font-body-xs text-body-xs text-on-surface-variant">No illustration yet — trainer/customer see the category icon placeholder until one is added.</p>
                )}
              </div>
              <div><label className={label} htmlFor="ex-desc">Description</label><textarea id="ex-desc" rows={2} className={input} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : editId ? "Save changes" : "Add exercise"}</button>
                <button className="rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
