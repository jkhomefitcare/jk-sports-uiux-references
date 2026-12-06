import { Suspense } from "react";
import MyBookings from "./MyBookings";

export const metadata = { title: "Track my booking — JK Sports & Wellness" };

export default function Page() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <MyBookings />
    </Suspense>
  );
}
