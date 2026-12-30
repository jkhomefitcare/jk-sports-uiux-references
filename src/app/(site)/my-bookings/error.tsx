"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

/**
 * Route-level error boundary for /my-bookings. Catches client-side render
 * exceptions from any component within this route segment (BookingCard,
 * SiteNav, OfferBar, etc.) and shows a graceful fallback instead of the
 * full-page Next.js error overlay.
 */
export default function MyBookingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-14">
      <div className="rounded-xl border border-error bg-error-container/20 p-12 text-center">
        <span className="material-symbols-outlined text-[64px] text-error mb-4">error</span>
        <h2 className="font-headline-lg text-headline-lg text-error">Unable to load your bookings</h2>
        <p className="mt-2 font-body-md text-body-md text-error/70 max-w-md mx-auto">
          {error.message ?? "An unexpected error occurred while loading your bookings."}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
          >
            Try again
          </button>
          <a
            href="/book"
            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-5 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low"
          >
            Book a new session
          </a>
        </div>
      </div>
    </div>
  );
}
