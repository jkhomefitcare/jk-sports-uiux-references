import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase-server";
import { db } from "@/db/index";
import { customers as customersTable, bookings as bookingsTable, services as servicesTable } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import MyBookings from "./MyBookings";

export const metadata: Metadata = { title: "My Bookings — JK Sports & Wellness" };

export default async function MyBookingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const rawPhone = user.phone ?? "";

  // Normalize phone to E164 if present
  const e164 = rawPhone ? "+91" + rawPhone.replace(/\D/g, "").slice(-10) : "";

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
        id: user.id,
        email: user.email ?? null,
        phone: user.phone ?? null,
        user_metadata: user.user_metadata ?? {},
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
