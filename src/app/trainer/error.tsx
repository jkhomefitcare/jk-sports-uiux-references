"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function TrainerError({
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
    <div className="rounded-xl border border-error bg-error-container/20 p-8 text-center">
      <span className="material-symbols-outlined text-[48px] text-error">error</span>
      <h2 className="mt-2 font-headline-md text-headline-md text-error">Unable to load this screen</h2>
      <p className="mx-auto mt-2 max-w-md font-body-sm text-body-sm text-error/70">
        {error.message ?? "An unexpected error occurred. Please try again."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary-container px-5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary active:scale-[0.98]"
      >
        <span className="material-symbols-outlined text-[18px]">refresh</span>
        Try again
      </button>
    </div>
  );
}
