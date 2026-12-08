"use client";

import { useEffect, useState } from "react";
import { getPublicReviews, type PublicReviews } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";

/**
 * Warmth block backed by real verified reviews. Renders nothing in demo mode
 * (no real data) or when there are no written reviews yet.
 */
export default function TestimonialCarousel() {
  const [data, setData] = useState<PublicReviews | null>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    getPublicReviews()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (dataMode() !== "http") return null;

  const reviews = (data?.items ?? []).filter((r) => r.text.trim());
  if (reviews.length === 0) return null;

  const t = reviews[idx % reviews.length];

  return (
    <div className="relative z-10 mx-auto max-w-4xl px-6 text-center">
      <span className="mb-4 block font-display-xl text-display-xl leading-none text-secondary">“</span>
      <blockquote className="font-headline-md text-headline-md italic text-on-surface md:font-headline-lg md:text-headline-lg">{t.text}</blockquote>
      <p className="mt-6 font-label-lg text-label-lg text-on-surface-variant">
        Verified review · {t.serviceName} · {t.rating}★
      </p>
      <div className="mt-8 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setIdx((idx - 1 + reviews.length) % reviews.length)}
          className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low"
        >
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => setIdx((idx + 1) % reviews.length)}
          className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
