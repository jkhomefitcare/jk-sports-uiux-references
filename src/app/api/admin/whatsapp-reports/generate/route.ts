import { and, asc, eq, gte, inArray } from "drizzle-orm";
import {
  createWhatsAppReport,
  generateWhatsAppReportMessage,
  getDueWhatsAppReports,
  listWhatsAppReports,
} from "@/db/repo";
import { db } from "@/db/index";
import { bookings, services, trainers, whatsappReports } from "@/db/schema";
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
    // Completed bookings in the period, joined with service + trainer names
    const completed = await db
      .select({
        id: bookings.id,
        customerName: bookings.customerName,
        customerPhone: bookings.customerPhone,
        trainerId: bookings.trainerId,
        trainerName: trainers.name,
        serviceName: services.name,
        sessionDate: bookings.date,
        sessionTime: bookings.time,
        reportChecklist: bookings.reportChecklist,
        reportNotes: bookings.reportNotes,
        completedAt: bookings.completedAt,
      })
      .from(bookings)
      .leftJoin(trainers, eq(bookings.trainerId, trainers.id))
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .where(
        and(
          eq(bookings.status, "completed"),
          gte(bookings.completedAt, startOfPeriod),
        ),
      )
      .orderBy(asc(bookings.completedAt));

    // Existing pending/sent reports so we don't duplicate them
    const existing = await db
      .select({ bookingId: whatsappReports.bookingId })
      .from(whatsappReports)
      .where(inArray(whatsappReports.status, ["pending", "sent"]));
    const existingIds = new Set(existing.map((r) => r.bookingId));

    let skippedNoTrainerOrService = 0;
    let skippedAlreadyExists = 0;
    const created: string[] = [];
    for (const b of completed) {
      if (existingIds.has(b.id)) {
        skippedAlreadyExists++;
        continue;
      }
      if (!b.trainerName || !b.serviceName) {
        skippedNoTrainerOrService++;
        continue;
      }
      const message = await generateWhatsAppReportMessage({
        customerName: b.customerName,
        trainerName: b.trainerName,
        serviceName: b.serviceName!,
        sessionDate: b.sessionDate,
        sessionTime: b.sessionTime,
        checklist: b.reportChecklist ?? [],
        trainerNotes: b.reportNotes ?? "",
        trainerRating: null,
        template,
      });
      await createWhatsAppReport({
        bookingId: b.id,
        customerName: b.customerName,
        customerPhone: b.customerPhone,
        trainerName: b.trainerName,
        serviceName: b.serviceName,
        sessionDate: b.sessionDate,
        sessionTime: b.sessionTime,
        checklist: b.reportChecklist ?? [],
        trainerNotes: b.reportNotes ?? "",
        trainerRating: null,
        messageText: message,
      });
      created.push(b.id);
    }

    // Return reports for the selected cadence period (pending + sent)
    const reports = await getDueWhatsAppReports(cadence);
    return ok({
      created: created.length,
      found: completed.length,
      skippedAlreadyExists,
      skippedNoTrainerOrService,
      reports,
      cadence,
    });
  } catch (e) {
    console.error("[admin/whatsapp-reports/generate] failed", e);
    return err("internal_error", "Could not generate reports");
  }
}
