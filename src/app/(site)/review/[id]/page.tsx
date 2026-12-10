import type { Metadata } from "next";
import { Suspense } from "react";
import ReviewClient from "./ReviewClient";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function ReviewPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <ReviewClient />
    </Suspense>
  );
}
