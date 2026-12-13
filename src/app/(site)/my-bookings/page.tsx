import { Metadata } from "next";
import { db } from "@/db/index";
import { customers as customersTable, bookings as bookingsTable } from "@/db/schema";
import { getBookingDto } from "@/db/repo";
import { eq, desc, sql } from "drizzle-orm";
import MyBookings from "./MyBookings";

export const metadata: Metadata = {
  title: "My Bookings — JK Home Fitcare",
  robots: { index: false, follow: false },
};

export default async function MyBookingsPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  const { phone } = await searchParams;
  const rawPhone = phone ?? "";
  const digits = rawPhone.replace(/\D/g, "").slice(-10);
  const e164 = digits.length === 10 ? `+91${digits}` : "";

  // The customers table is keyed by phone (E164) — no email column, so match on phone only.
  let customerRecord = null;
  if (e164) {
    const [c] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.phoneE164, e164))
      .limit(1);
    customerRecord = c;
  }

  // Fetch bookings by phone digits via the shared DTO (correct service slugs,
  // trainer codes, timeline, report, visitToken + OTP for arrival QR/OTP).
  let bookings: any[] = [];
  if (digits.length === 10) {
    const rows = await db
      .select()
      .from(bookingsTable)
      .where(sql`right(${bookingsTable.customerPhone}, 10) = ${digits}`)
      .orderBy(desc(bookingsTable.createdAt));
    const dtos = await Promise.all(rows.map((r) => getBookingDto(r.bookingNo)));
    bookings = dtos.filter(Boolean);
  }

  const firstBooking = bookings[0] as any;
  return (
    <MyBookings
      bookings={bookings}
      user={{
        id: customerRecord?.id ?? firstBooking?.customerId ?? "",
        email: null,
        phone: e164 || null,
        name: customerRecord?.name ?? firstBooking?.customerName ?? null,
      }}
      customer={
        customerRecord
          ? {
              id: customerRecord.id,
              name: customerRecord.name,
              phoneE164: customerRecord.phoneE164,
              area: customerRecord.area ?? "",
              address: customerRecord.address ?? "",
              joinedAt: customerRecord.joinedAt,
            }
          : firstBooking
            ? {
                id: firstBooking.customerId ?? "",
                name: firstBooking.customerName,
                phoneE164: e164,
                area: firstBooking.area ?? "",
                address: firstBooking.address ?? "",
                joinedAt: null,
              }
            : null
      }
    />
  );
}
