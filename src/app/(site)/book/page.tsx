import type { Metadata } from "next";
import { Suspense } from "react";
import BookingWizard from "./BookingWizard";

import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Book a service — JK Home Fitcare",
  description:
    "Book a verified sports massage, physiotherapy or personal training session in Rourkela — at home, hospital or JK Centre. No account needed.",
  alternates: { canonical: `${SITE_URL}/book` },
};

export default function BookPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <BookingWizard />
    </Suspense>
  );
}
