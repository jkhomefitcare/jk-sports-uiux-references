"use client";

import { useState } from "react";
import { PageHeader, Metric } from "@/components/admin";
import { Stars, toast } from "@/components/ui";
import { IconAlert, IconCheck, IconStar, IconTimer } from "@/components/icons";
import { updateComplaint, useAdminData } from "@/lib/api";
import { Complaint, getTrainer, serviceOf, useNow } from "@/lib/store";
import { ago, cn } from "@/lib/utils";

const FLOW: Complaint["status"][] = ["new", "review", "assigned", "resolved", "closed"];
const LABEL: Record<Complaint["status"], string> = { new: "New", review: "Under review", assigned: "Assigned", resolved: "Resolved", closed: "Closed" };
const TONE: Record<Complaint["status"], string> = { new: "bg-amber-100 text-amber-800", review: "bg-sky-100 text-sky-800", assigned: "bg-indigo-100 text-indigo-800", resolved: "bg-sage-100 text-sage-800", closed: "bg-stone-200 text-stone-600" };

export default function FeedbackPage() {
  const s = useAdminData();
  const now = useNow(60000);
  const [tab, setTab] = useState<"complaints" | "reviews">("complaints");
  const [resolution, setResolution] = useState<Record<string, string>>({});
  const reviews = s.bookings.filter((b) => b.review).sort((a, b) => b.review!.at - a.review!.at);
  const avg = reviews.length ? reviews.reduce((a, b) => a + b.review!.rating, 0) / reviews.length : 0;

  return (
    <>
      <PageHeader title="Reviews & complaints" sub="Complaint flow: New → Under review → Assigned → Resolved → Closed." />
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Metric icon={<IconStar className="h-4 w-4" />} label="Average rating" value={avg.toFixed(1)} hint={`${reviews.length} recent reviews`} />
        <Metric icon={<IconAlert className="h-4 w-4" />} label="Open complaints" value={s.complaints.filter((c) => !["resolved", "closed"].includes(c.status)).length} tone="alert" />
        <Metric icon={<IconCheck className="h-4 w-4" />} label="Resolved" value={s.complaints.filter((c) => ["resolved", "closed"].includes(c.status)).length} />
        <Metric icon={<IconTimer className="h-4 w-4" />} label="Avg. punctuality" value={(reviews.reduce((a, b) => a + b.review!.punctuality, 0) / Math.max(1, reviews.length)).toFixed(1)} hint="out of 5" />
      </div>

      <div className="mb-4 inline-flex rounded-full bg-white p-1 text-sm font-semibold shadow-sm">
        <button className={cn("rounded-full px-5 py-1.5", tab === "complaints" ? "bg-primary text-white" : "text-sage-700")} onClick={() => setTab("complaints")}>Complaints ({s.complaints.length})</button>
        <button className={cn("rounded-full px-5 py-1.5", tab === "reviews" ? "bg-primary text-white" : "text-sage-700")} onClick={() => setTab("reviews")}>Reviews ({reviews.length})</button>
      </div>

      {tab === "complaints" ? (
        <div className="space-y-4">
          {s.complaints.map((c) => (
            <div key={c.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3"><span className="font-mono text-xs text-sage-500">{c.id}</span><b>{c.category}</b><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", TONE[c.status])}>{LABEL[c.status]}</span></div>
                <span className="text-xs text-sage-500">{now ? ago(c.createdAt, now) : ""}</span>
              </div>
              <p className="mt-2 text-sm text-sage-800">“{c.text}”</p>
              <p className="mt-1 text-xs text-sage-600">{c.name} · {c.phone}{c.bookingId && ` · ${c.bookingId} (${serviceOf(s.bookings.find((b) => b.id === c.bookingId)?.service ?? "home-massage").name}, ${getTrainer(s.bookings.find((b) => b.id === c.bookingId)?.trainerId)?.name ?? "—"})`}</p>
              {c.resolution && <p className="mt-2 rounded-xl bg-sage-50 p-3 text-sm">✔ Resolution: {c.resolution}</p>}
              {c.status !== "closed" && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-sage-100 pt-4">
                  {c.status === "new" && <button className="btn btn-ghost btn-sm" onClick={() => updateComplaint(c.id, { status: "review" })}>Start review</button>}
                  {(c.status === "new" || c.status === "review") && <button className="btn btn-ghost btn-sm" onClick={() => { updateComplaint(c.id, { status: "assigned", assignee: "Owner" }); toast("Assigned to Owner"); }}>Assign to me</button>}
                  {c.status === "assigned" && (
                    <>
                      <input className="input max-w-xs" placeholder="Resolution note…" aria-label="Resolution note" value={resolution[c.id] ?? ""} onChange={(e) => setResolution({ ...resolution, [c.id]: e.target.value })} />
                      <button className="btn btn-primary btn-sm" onClick={() => { updateComplaint(c.id, { status: "resolved", resolution: resolution[c.id] || "Resolved with the customer." }); toast("Marked resolved"); }}>Resolve</button>
                    </>
                  )}
                  {c.status === "review" && <button className="btn btn-primary btn-sm" onClick={() => updateComplaint(c.id, { status: "resolved", resolution: "Spoke to customer, trainer counselled." })}>Resolve</button>}
                  {c.status === "resolved" && <button className="btn btn-primary btn-sm" onClick={() => updateComplaint(c.id, { status: "closed" })}>Close</button>}
                  {c.assignee && <span className="ml-auto text-xs text-sage-500">Owner: {c.assignee}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((b) => (
            <div key={b.id} className="card p-5">
              <div className="flex items-center justify-between"><Stars value={b.review!.rating} /><span className="text-xs text-sage-500">{b.id}</span></div>
              <p className="mt-2 text-sm text-sage-800">“{b.review!.text || "No comment"}”</p>
              <p className="mt-2 text-xs text-sage-600">{b.name} · {serviceOf(b.service).name} · {getTrainer(b.trainerId)?.name}</p>
              <p className="mt-1 text-xs text-sage-500">Punctuality {b.review!.punctuality} · Quality {b.review!.quality} · Behaviour {b.review!.behaviour}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
