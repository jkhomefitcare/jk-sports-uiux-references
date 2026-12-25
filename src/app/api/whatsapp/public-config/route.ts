import { getWhatsAppSettings } from "@/db/repo";
import { ok } from "@/lib/api-server";
import { DEFAULT_WHATSAPP_SETTINGS } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/* GET /api/whatsapp/public-config — minimal public config for the floating
   WhatsApp button (enabled flag + number only, never message templates). */
export async function GET() {
  const settings = await getWhatsAppSettings().catch(() => DEFAULT_WHATSAPP_SETTINGS);
  return ok({ enabled: settings.enabled, phone: settings.phone });
}

