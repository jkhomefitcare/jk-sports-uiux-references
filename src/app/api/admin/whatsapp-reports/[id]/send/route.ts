import { markWhatsAppReportSent } from "@/db/repo";
import { err, ok, requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/whatsapp-reports/:id/send — mark a report as sent */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const { id } = await params;
  try {
    const row = await markWhatsAppReportSent(id);
    if (!row) return err("not_found", "Report not found", 404);
    return ok({ ok: true, sent: true, sentAt: row.sentAt });
  } catch (e) {
    console.error("[admin/whatsapp-reports/send] failed", e);
    return err("internal_error", "Could not mark report as sent");
  }
}
