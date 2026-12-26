"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { getPublicReviews, type PublicReviews } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";

/**
 * Testimonial carousel backed by real verified reviews.
 * Shows customer photo and optional video testimonials.
 * Renders nothing in demo mode (no real data) or when there are no reviews yet.
 */
export default function TestimonialCarousel() {
  const [data, setData] = useState<PublicReviews | null>(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    getPublicReviews(true)
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (dataMode() !== "http") return null;

  const reviews = (data?.items ?? []).filter((r) => r.text.trim() || r.customerImageUrl || r.videoUrl);
  if (reviews.length === 0) return null;

  const t = reviews[idx % reviews.length];

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
      <span className="mb-4 block font-display-xl text-display-xl leading-none text-secondary">“</span>

      {/* Media: photo or video testimonial */}
      <div className="mb-6 rounded-3xl overflow-hidden border border-outline-variant bg-surface-container-lowest aspect-video">
        {t.videoUrl ? (
          <video
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
            poster={t.customerImageUrl}
          >
            <source src={t.videoUrl} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        ) : t.customerImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={t.customerImageUrl}
            alt={`Testimonial photo — ${t.displayName ?? t.serviceName}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface-container-low rounded-3xl text-on-surface-variant font-label-sm text-label-sm">
            Verified customer testimonial
          </div>
        )}
      </div>

      <blockquote className="mb-4 font-headline-md text-headline-md italic text-on-surface md:font-headline-lg md:text-headline-lg">
        {t.text}
      </blockquote>
      <p className="mt-4 font-label-lg text-label-lg text-on-surface-variant">
        Verified review · {t.displayName ?? t.serviceName} · {t.rating}★
      </p>

      <div className="mt-10 flex items-center justify-center gap-4">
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
