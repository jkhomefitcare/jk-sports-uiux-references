import { and, gte, sql } from "drizzle-orm";
import {
  createWhatsAppReport,
  generateWhatsAppReportMessage,
  listWhatsAppReports,
} from "@/db/repo";
import { db } from "@/db/index";
import { bookingsTable, trainersTable, whatsappReportsTable } from "@/db/schema";
import { err, ok, readJson, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  cadence: z.enum(["daily", "weekly", "monthly"]).optional().default("weekly"),
  template: z.string().optional(),
});

/* POST /api/admin/whatsapp-reports/generate — create pending WhatsApp reports
 * for completed bookings that don't yet have one, within the selected cadence
 * period. Returns the created reports so the admin can review and send them. */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid payload");
  const { cadence, template } = parsed.data;

  const now = new Date();
  let startOfPeriod: Date;
  if (cadence === "daily") {
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (cadence === "weekly") {
    const day = now.getDay();
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  } else {
    startOfPeriod = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  try {
    // Completed bookings in the period that don't already have a pending/sent report
    const completed = await db.select().from(bookingsTable)
      .where(
        and(
          eq(bookingsTable.status, "completed"),
          gte(bookingsTable.completedAt, startOfPeriod),
        ),
      )
      .orderBy(asc(bookingsTable.completedAt));

    const existing = await db.select({ bookingId: whatsappReportsTable.bookingId }).from(whatsappReportsTable)
      .where(sql`${whatsappReportsTable.status} IN ('pending', 'sent')`);
    const existingIds = new Set(existing.map((r) => r.bookingId));

    const created = [];
    for (const b of completed) {
      if (existingIds.has(b.id)) continue;
      const [tr] = await db.select().from(trainersTable).where(eq(trainersTable.id, b.trainerId ?? "")).limit(1);
      if (!tr) continue;
      const message = generateWhatsAppReportMessage({
        customerName: b.customerName,
        trainerName: tr.name,
        serviceName: b.serviceId, // will be slug; admin page can look up name
        sessionDate: b.date,
        sessionTime: b.time,
        checklist: b.reportChecklist ?? [],
        trainerNotes: b.reportNotes ?? "",
        trainerRating: null,
        template,
      });
      await createWhatsAppReport({
        bookingId: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        trainerName: tr.name,
        serviceName: b.serviceId,
        sessionDate: b.date,
        sessionTime: b.time,
        checklist: b.reportChecklist ?? [],
        trainerNotes: b.reportNotes ?? "",
        trainerRating: null,
        messageText: message,
      });
      created.push(b.id);
    }

    const reports = await listWhatsAppReports();
    return ok({ created: created.length, reports, cadence });
  } catch (e) {
    console.error("[admin/whatsapp-reports/generate] failed", e);
    return err("internal_error", "Could not generate reports");
  }
}
