import { Metadata } from "next";
import { db } from "@/db/index";
import { customers as customersTable, bookings as bookingsTable, services as servicesTable } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import MyBookings from "./MyBookings";

export const metadata: Metadata = {
  title: "My Bookings — JK Home Fitcare",
  robots: { index: false, follow: false },
};

export default async function MyBookingsPage({ searchParams }: { searchParams: { phone?: string } }) {
  const rawPhone = searchParams?.phone ?? "";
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

  // Fetch bookings for this customer
  let bookings: any[] = [];
  if (customerRecord) {
    const rows = await db
      .select()
      .from(bookingsTable)
      .where(eq(bookingsTable.customerId, customerRecord.id))
      .orderBy(desc(bookingsTable.createdAt));

    // Enrich with service slugs and convert dates to ISO strings
    for (const row of rows) {
      const svc = await db
        .select({ id: servicesTable.id, slug: servicesTable.slug })
        .from(servicesTable)
        .where(eq(servicesTable.id, row.serviceId))
        .limit(1);

      bookings.push({
        id: row.id,
        bookingNo: row.bookingNo,
        serviceId: svc[0]?.id ?? row.serviceId,
        customerId: row.customerId ?? "",
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        address: row.address ?? "",
        area: row.area,
        mode: row.mode,
        date: row.date,
        time: row.time,
        durationMin: row.durationMin,
        pricePaise: row.pricePaise,
        discountPaise: row.discountPaise ?? 0,
        couponCode: row.couponCode,
        therapistPref: row.therapistPref,
        sameDay: row.sameDay,
        notes: row.notes ?? "",
        painAreas: row.painAreas ?? [],
        source: row.source,
        status: row.status,
        trainerId: row.trainerId ?? undefined,
        createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
        arrivedAt: row.arrivedAt ? row.arrivedAt.toISOString() : undefined,
        startedAt: row.startedAt ? row.startedAt.toISOString() : undefined,
        completedAt: row.completedAt ? row.completedAt.toISOString() : undefined,
        departedAt: row.departedAt ? row.departedAt.toISOString() : undefined,
        report: row.reportChecklist
          ? { checklist: row.reportChecklist, notes: row.reportNotes ?? "" }
          : undefined,
        plan: (row.planSteps as any) ?? [],
        paymentStatus: row.paymentStatus,
        paymentMethod: row.paymentMethod,
        timeline: [],
        otp: undefined,
      });
    }
  }

  return (
    <MyBookings
      bookings={bookings}
      user={{
        id: customerRecord?.id ?? "",
        email: null,
        phone: e164 || null,
        name: customerRecord?.name ?? null,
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
          : null
      }
    />
  );
}
