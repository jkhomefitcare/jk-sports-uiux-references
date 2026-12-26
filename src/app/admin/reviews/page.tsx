"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import {
  deleteReview,
  listAdminReviews,
  updateReview,
  type AdminReviewRow,
} from "@/lib/api";
import { cn, inr } from "@/lib/utils";

export default function AdminReviews() {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const load = useCallback(() => {
    setLoading(true);
    listAdminReviews()
      .then((rows) => { setReviews(rows); setLoading(false); })
      .catch(() => { setLoading(false); toast("Failed to load reviews"); });
  }, []);

  useEffect(() => { load(); }, [load]);

  const visible = useMemo(
    () => reviews.filter((r) =>
      `${r.customerName} ${r.serviceName} ${r.trainerName ?? ""} ${r.text}`.toLowerCase().includes(q.toLowerCase())
    ),
    [reviews, q]
  );

  const toggleFeatured = async (r: AdminReviewRow) => {
    const next = !r.isFeatured;
    setBusyIds((prev) => new Set([...prev, r.id]));
    try {
      await updateReview(r.id, { isFeatured: next });
      setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, isFeatured: next } : x)));
      toast(r.isFeatured ? "Unfeatured" : "Featured on homepage");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update review");
    } finally {
      setBusyIds((prev) => { const n = new Set(prev); n.delete(r.id); return n; });
    }
  };

  const setDisplayName = async (r: AdminReviewRow, name: string) => {
    setBusyIds((prev) => new Set([...prev, r.id]));
    try {
      await updateReview(r.id, { displayName: name || null });
      setReviews((prev) => prev.map((x) => (x.id === r.id ? { ...x, displayName: name || null } : x)));
      toast("Display name updated");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not update name");
    } finally {
      setBusyIds((prev) => { const n = new Set(prev); n.delete(r.id); return n; });
    }
  };

  const removeReview = async (r: AdminReviewRow) => {
    if (!window.confirm(`Delete review by ${r.customerName}? This cannot be undone.`)) return;
    setBusyIds((prev) => new Set([...prev, r.id]));
    try {
      await deleteReview(r.id);
      setReviews((prev) => prev.filter((x) => x.id !== r.id));
      toast("Review deleted");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not delete review");
    } finally {
      setBusyIds((prev) => { const n = new Set(prev); n.delete(r.id); return n; });
    }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1 block font-label-sm text-label-sm text-on-surface";
  const chip = (active: boolean) => active
    ? "rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant"
    : "rounded-full bg-error-container px-2.5 py-1 font-label-sm text-label-sm text-on-error-container";

  return (
    <>
      <PageHeader title="Customer Reviews" sub="Moderate reviews, add photos/videos, and feature your best on the homepage.">
        <div className="relative ml-auto max-w-56 flex-1">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search customer, service, trainer…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Total reviews</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-primary">{reviews.length}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Featured on homepage</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-primary">{reviews.filter((r) => r.isFeatured).length}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">With photo/video</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-primary">{reviews.filter((r) => r.customerImageUrl || r.videoUrl).length}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Avg rating</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-primary">
            {reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : 0}
          </p>
        </div>
      </div>

      {loading ? (
        <p className="card p-10 text-center text-on-surface-variant">Loading reviews…</p>
      ) : visible.length === 0 ? (
        <p className="card p-10 text-center text-on-surface-variant">No reviews match.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Customer</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Service</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Trainer</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Rating</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Media</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Homepage</th>
                <th className="px-4 py-3 font-label-sm text-label-sm text-on-surface-variant">Review</th>
                <th className="px-4 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {visible.map((r) => (
                <tr key={r.id} className="transition-colors hover:bg-surface-container-low/60">
                  <td className="px-4 py-3">
                    <p className="font-label-lg text-label-lg text-on-surface">{r.customerName}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">{r.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{r.serviceName}</td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant">{r.trainerName ?? "—"}</td>
                  <td className="px-4 py-3 font-label-lg text-label-lg text-on-surface tabular-nums">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span key={star} className={`text-sage-400 ${star <= r.rating ? "text-primary" : ""}`}>`★`</span>
                    ))}
                  </td>
                  <td className="px-4 py-3">
                    {r.customerImageUrl ? (
                      <div className="flex items-center gap-2">
                        <Image src={r.customerImageUrl} alt={r.customerName} width={32} height={32} className="rounded-full object-cover" />
                        <span className="text-xs text-on-surface-variant">Photo</span>
                      </div>
                    ) : r.videoUrl ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-clay px-2 py-1 text-[10px] font-bold text-white">Video</span>
                    ) : (
                      <span className="text-xs text-on-surface-variant/60">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={chip(r.isFeatured)}>{r.isFeatured ? "Featured" : "Not featured"}</span>
                  </td>
                  <td className="px-4 py-3 font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{r.text ?? "No text"}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        className={cn("rounded-lg px-3 py-1.5 font-label-sm text-label-sm transition-colors", r.isFeatured ? "bg-error-container text-on-error-container hover:bg-error" : "bg-tertiary-fixed text-on-tertiary-fixed-variant hover:bg-tertiary-fixed")}
                        disabled={busyIds.has(r.id)}
                        onClick={() => toggleFeatured(r)}
                      >
                        {busyIds.has(r.id) ? "…" : (r.isFeatured ? "Unfeature" : "Feature")}
                      </button>
                      <button
                        className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low"
                        disabled={busyIds.has(r.id)}
                        onClick={() => {
                          const name = window.prompt("Display name (leave blank to use customer name)", r.displayName ?? "");
                          if (name !== null) setDisplayName(r, name);
                        }}
                      >
                        Name
                      </button>
                      <button
                        className="rounded-lg border border-error/40 px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40"
                        disabled={busyIds.has(r.id)}
                        onClick={() => removeReview(r)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
