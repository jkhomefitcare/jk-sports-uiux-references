import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBookingDto } from "@/db/repo";
import type { Booking } from "@/lib/api";
import { BookingDetailView } from "../MyBookings";

export const metadata: Metadata = {
  title: "Booking Details — JK Home Fitcare",
  robots: { index: false, follow: false },
};

/**
 * Single-booking detail (timeline, arrival QR + OTP, report).
 * Booking numbers are sequential, so the page only renders when the
 * ?phone= digits match the booking's customer phone.
 */
export default async function BookingDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingNo: string }>;
  searchParams: Promise<{ phone?: string }>;
}) {
  const { bookingNo } = await params;
  const { phone } = await searchParams;
  const digits = (phone ?? "").replace(/\D/g, "").slice(-10);

  const booking = await getBookingDto(bookingNo, { includeSensitive: true });
  if (!booking || digits.length !== 10) notFound();
  const bookingDigits = booking.customerPhone?.replace(/\D/g, "").slice(-10);
  if (bookingDigits !== digits) notFound();

  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-10">
      <BookingDetailView b={booking as unknown as Booking} />
    </div>
  );
}
