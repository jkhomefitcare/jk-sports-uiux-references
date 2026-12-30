import { Metadata } from "next";
import { db } from "@/db/index";
import { customers as customersTable, bookings as bookingsTable } from "@/db/schema";
import { getBookingDto } from "@/db/repo";
import { eq, desc } from "drizzle-orm";
import MyBookings from "./MyBookings";

export const metadata: Metadata = {
  title: "My Bookings — JK Home Fitcare",
  robots: { index: false, follow: false },
};

export default async function MyBookingsPage({ searchParams }: { searchParams: Promise<{ phone?: string }> }) {
  let phone = "";
  try {
    const params = await searchParams;
    phone = params?.phone ?? "";
  } catch {
    // Ignore searchParams parse errors — fall back to empty phone.
  }

  const rawPhone = phone;
  const digits = rawPhone.replace(/\D/g, "").slice(-10);
  const e164 = digits.length === 10 ? `+91${digits}` : "";

  // Bookings fetched by phone (indexed customer_phone_digits column — no
  // full-table scan). Wrapped in try/catch so a DB outage never 500s the page.
  let bookings: any[] = [];
  let customerRecord: any = null;
  let dbError: string | null = null;

  if (digits.length === 10) {
    try {
      // Customer record (matched by E164 phone).
      const [c] = await db
        .select()
        .from(customersTable)
        .where(eq(customersTable.phoneE164, e164))
        .limit(1);
      customerRecord = c ?? null;

      // Bookings — use the pre-computed customer_phone_digits column for an
      // indexed lookup instead of right(customerPhone, 10) which can't use
      // an index and does a full table scan (the likely cause of the 2.4s
      // timeout / 500 after Clerk handshake).
      // includeSensitive: true so the owner sees their QR code, OTP, address
      // and other booking details they need to track their session.
      const rows = await db
        .select()
        .from(bookingsTable)
        .where(eq(bookingsTable.customerPhoneDigits, digits))
        .orderBy(desc(bookingsTable.createdAt));
      const dtos = await Promise.all(
        rows.map((r) => getBookingDto(r.bookingNo, { includeSensitive: true })),
      );
      bookings = dtos.filter(Boolean);
    } catch (e) {
      console.error("[my-bookings] DB lookup failed:", e);
      dbError = e instanceof Error ? e.message : "Database lookup failed";
    }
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
      dbError={dbError}
    />
  );
}
