import { Suspense } from "react";
import BookingWizard from "./BookingWizard";

export const metadata = { title: "Book a service — JK Sports & Wellness" };

export default function BookPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <BookingWizard />
    </Suspense>
  );
}
