import {
  ensureDefaultWhatsAppTemplates,
  getWhatsAppClickStats,
  getWhatsAppSettings,
  listWhatsAppCampaigns,
  listWhatsAppSubscribers,
} from "@/db/repo";
import { ok, requireRoleGate, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/whatsapp — everything the admin WhatsApp module needs:
   settings, template library, click stats, opted-in subscribers, and the
   log of WhatsApp broadcast sends recorded from the panel. */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const [settings, templates, clicks, subscribers, campaigns] = await Promise.all([
      getWhatsAppSettings(),
      ensureDefaultWhatsAppTemplates(),
      getWhatsAppClickStats(),
      listWhatsAppSubscribers(),
      listWhatsAppCampaigns(),
    ]);
    return ok({ settings, templates, clicks, subscribers, campaigns });
  } catch (e) {
    return unpackError(e);
  }
}

