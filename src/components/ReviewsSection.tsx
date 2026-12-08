"use client";

import { useEffect, useState } from "react";
import { getPublicReviews, type PublicReviews } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";
import { Stars } from "@/components/ui";

/**
 * Public "verified reviews" section — pulls real reviews from completed,
 * OTP-verified bookings (no PII). In demo mode it renders nothing (the demo
 * prototype has no real review data).
 */
export default function ReviewsSection() {
  const [data, setData] = useState<PublicReviews | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    getPublicReviews()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (dataMode() !== "http") return null;

  const reviews = data?.items ?? [];
  const total = data?.overall.count ?? 0;
  const avg = data?.overall.avg ?? 0;

  return (
    <section className="bg-surface-container-low py-12 lg:py-20" id="reviews">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-primary">Verified Reviews</p>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
              Real feedback from completed visits
            </h2>
          </div>
          {total > 0 && (
            <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-5 py-3">
              <span className="font-display-xl text-display-xl tabular-nums text-on-surface">{avg}</span>
              <div>
                <Stars value={Math.round(avg)} size={16} />
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {total} verified review{total === 1 ? "" : "s"}
                </p>
              </div>
            </div>
          )}
        </div>

        {error ? (
          <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center font-body-md text-body-md text-on-surface-variant">
            We couldn&apos;t load reviews right now — please check back shortly.
          </p>
        ) : total === 0 ? (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
            <span className="material-symbols-outlined text-[40px] text-primary">rate_review</span>
            <h3 className="mt-3 font-headline-sm text-headline-sm text-on-surface">No verified reviews yet</h3>
            <p className="mx-auto mt-1 max-w-md font-body-md text-body-md text-on-surface-variant">
              Every review here comes from a completed, OTP-verified visit. Be among the first to book and leave one.
            </p>
            <a
              href="/book"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-container px-6 py-3 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary"
            >
              Book a session
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 9).map((r, i) => (
              <article
                key={i}
                className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Stars value={r.rating} size={15} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed/60 px-2.5 py-1 font-label-sm text-label-sm text-primary">
                      <span className="material-symbols-outlined text-[14px]">verified_user</span> Verified booking
                    </span>
                  </div>
                  {r.text && <p className="mt-4 font-body-md text-body-md italic text-on-surface">“{r.text}”</p>}
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant">{r.serviceName}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
