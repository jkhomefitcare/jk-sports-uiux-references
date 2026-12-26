import { listWhatsAppReports, getDueWhatsAppReports, createWhatsAppReport } from "@/db/repo";
import { err, ok, readJson, requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  cadence: z.enum(["daily", "weekly", "monthly"]).optional().default("weekly"),
});

/* GET /api/admin/whatsapp-reports — list due pending reports for the admin
 * cadence (daily/weekly/monthly). Returns pending reports that haven't been
 * sent yet for the selected period. */
export async function GET(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ cadence: searchParams.get("cadence") });
  if (!parsed.success) return err("validation_error", "Invalid cadence");
  try {
    const reports = await getDueWhatsAppReports(parsed.data.cadence);
    return ok({ reports, cadence: parsed.data.cadence });
  } catch (e) {
    console.error("[admin/whatsapp-reports] failed", e);
    return err("internal_error", "Could not load reports");
  }
}

/* POST /api/admin/whatsapp-reports — generate pending reports for completed
 * bookings that don't yet have a report, for the selected cadence period. */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = querySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid cadence");
  try {
    // TODO: auto-generate from completed bookings once report generation
    // logic is wired into the trainer completion flow. For now, reports are
    // created manually via the admin page composer.
    return ok({ reports: [], cadence: parsed.data.cadence, note: "Use the composer to create reports" });
  } catch (e) {
    console.error("[admin/whatsapp-reports] generate failed", e);
    return err("internal_error", "Could not generate reports");
  }
}
