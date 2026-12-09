"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import posthog from "posthog-js";
import { Avatar, StarInput, toast } from "@/components/ui";
import { IconCheck, IconMail } from "@/components/icons";
import { dataMode, fileComplaint, httpGet, submitReview } from "@/lib/api";
import type { Booking } from "@/lib/api";
import { getSnapshotState, getTrainer, serviceOf } from "@/lib/store";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Late arrival", "Trainer behaviour", "Service quality", "Billing", "Safety concern", "Other"];

function Inner() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const [b, setB] = useState<Booking | null>(null);
  const [busyLoad, setBusyLoad] = useState(true);
  const [tab, setTab] = useState<"review" | "complaint">(sp.get("tab") === "complaint" ? "complaint" : "review");
  const [rating, setRating] = useState(0);
  const [pun, setPun] = useState(5);
  const [qual, setQual] = useState(5);
  const [beh, setBeh] = useState(5);
  const [text, setText] = useState("");
  const [cat, setCat] = useState("");
  const [ctext, setCtext] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"" | "review" | "complaint">("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (dataMode() === "http") {
          const dto = await httpGet<Booking>(`/api/bookings/${encodeURIComponent(id)}`);
          if (alive) setB(dto);
        } else {
          const s = getSnapshotState();
          const demoBooking = s.bookings.find((x) => x.id === id) ?? null;
          if (alive) setB(demoBooking as Booking | null);
        }
      } catch {
        if (alive) setB(null);
      } finally {
        if (alive) setBusyLoad(false);
      }
    })();
    return () => { alive = false; };
  }, [id]);

  if (busyLoad) return <div className="p-20 text-center text-sage-600">Loading…</div>;
  if (!b) return <div className="p-20 text-center text-sage-600">Booking not found.</div>;
  const tr = getTrainer(b.trainerId);
  const sv = serviceOf(b.serviceId) ?? { name: "Service" };

  if (done || (b.review && tab === "review")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="card p-10">
          <p className="text-5xl text-primary">{done === "complaint" ? <IconMail className="mx-auto h-12 w-12" /> : <IconCheck className="mx-auto h-12 w-12" />}</p>
          <h1 className="font-display mt-4 text-3xl font-semibold">{done === "complaint" ? "Complaint received" : "Thank you!"}</h1>
          <p className="mt-2 text-sage-700">
            {done === "complaint" ? "Our owner has been notified and will contact you within 24 hours. Track it in the Owner CRM → Feedback." : "Your feedback helps us keep quality high for everyone."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/admin/feedback" className="btn btn-clay">See it in Owner CRM</Link>
            <Link href="/" className="btn btn-ghost">Home</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-4">
          {tr && <Avatar name={tr.name} color={tr.color} size={56} />}
          <div>
            <p className="text-xs uppercase tracking-wider text-sage-500">{b.id} · {sv.name}</p>
            <h1 className="font-display text-2xl font-semibold">How was your session{tr ? ` with ${tr.name.split(" ")[0]}` : ""}?</h1>
          </div>
        </div>

        <div className="mt-6 inline-flex rounded-full bg-sage-100 p-1 text-sm font-semibold">
          <button onClick={() => setTab("review")} className={cn("rounded-full px-5 py-2", tab === "review" ? "bg-white shadow" : "text-sage-600")}>Rate</button>
          <button onClick={() => setTab("complaint")} className={cn("rounded-full px-5 py-2", tab === "complaint" ? "bg-white shadow" : "text-sage-600")}>Report a problem</button>
        </div>

        {tab === "review" ? (
          <div className="mt-6 space-y-5">
            <div className="text-center">
              <StarInput value={rating} onChange={setRating} size={44} />
              <p className="mt-1 text-xs text-sage-500">{rating ? ["", "Poor", "Fair", "Good", "Very good", "Excellent!"][rating] : "Tap a star — 1 tap is enough"}</p>
            </div>
            {rating > 0 && (
              <>
                {[["Punctuality", pun, setPun], ["Service quality", qual, setQual], ["Trainer behaviour", beh, setBeh]].map(([l, v, f]) => (
                  <div key={l as string} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-sage-800">{l as string}</span>
                    <StarInput value={v as number} onChange={f as (n: number) => void} size={22} />
                  </div>
                ))}
                <textarea className="input" rows={3} aria-label="Tell us more (optional)" placeholder="Tell us more (optional)" value={text} onChange={(e) => setText(e.target.value)} />
                <button
                  className="btn btn-primary w-full py-3"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await submitReview(b.id, { rating, punctuality: pun, quality: qual, behaviour: beh, text });
                      posthog.capture("review_submitted", {
                        booking_id: b.id,
                        service_id: b.serviceId,
                        rating,
                        punctuality: pun,
                        quality: qual,
                        behaviour: beh,
                        has_text: text.trim().length > 0,
                      });
                      setDone("review");
                      toast("Review submitted");
                    } catch (e) {
                      toast(e instanceof Error ? e.message : "Could not submit review");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy ? "Submitting…" : "Submit review"}
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => <button key={c} onClick={() => setCat(c)} className={cn("chip", cat === c && "chip-on")}>{c}</button>)}
            </div>
            <textarea className="input" rows={4} aria-label="Describe the problem" placeholder="What went wrong? We take every complaint seriously." value={ctext} onChange={(e) => setCtext(e.target.value)} />
            <label className="btn btn-ghost w-full cursor-pointer">
              {photoUrl ? "Photo attached ✓" : "Attach photo (optional)"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const { uploadToStorage } = await import("@/lib/supabase");
                    const url = await uploadToStorage(f, "complaints");
                    setPhotoUrl(url);
                    toast("Photo attached — will be sent with your complaint");
                  } catch {
                    toast("Photo upload failed — try a smaller image");
                  }
                }}
              />
            </label>
            {photoUrl && <p className="truncate rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-on-surface-variant">{photoUrl}</p>}
            <button
              className="btn btn-clay w-full py-3"
              disabled={!cat || ctext.trim().length < 5 || busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const text = photoUrl ? `${ctext}\n\n[Attached photo]: ${photoUrl}` : ctext;
                  await fileComplaint({ bookingId: b.id, name: b.customerName, phone: b.customerPhone, category: cat, text });
                  posthog.capture("complaint_filed", { booking_id: b.id, category: cat, has_photo: Boolean(photoUrl) });
                  setDone("complaint");
                } catch (e) {
                  toast(e instanceof Error ? e.message : "Could not send complaint");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Sending…" : "Send complaint to owner"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <Inner />
    </Suspense>
  );
}
