import { NextResponse } from "next/server";
import { getWhatsAppSettings, recordWhatsAppClick } from "@/db/repo";
import { SERVICES } from "@/lib/data";
import { clientIp, rateLimit } from "@/lib/api-server";
import {
  DEFAULT_WA_MESSAGE,
  defaultServiceWaMessage,
  normalizeWhatsAppNumber,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

/**
 * GET /api/wa/[source] — tracked WhatsApp entry point.
 * Records the click (best-effort, rate-limited), then redirects into a
 * wa.me chat with the admin-managed pre-filled message for that source:
 *   floating        -> settings.defaultMessage
 *   service-<slug>  -> settings.serviceMessages[slug], else generated text
 *   anything else   -> ?msg= override, else defaultMessage
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ source: string }> },
) {
  const { source: rawSource } = await params;
  const source = /^[a-z0-9-]{1,60}$/i.test(rawSource)
    ? rawSource.toLowerCase()
    : "invalid";

  const settings = await getWhatsAppSettings().catch(() => null);
  if (!settings) {
    return NextResponse.json(
      { error: { code: "internal_error", message: "WhatsApp is unavailable right now" } },
      { status: 503 },
    );
  }
  if (!settings.enabled) {
    return NextResponse.json(
      { error: { code: "unavailable", message: "WhatsApp chat is currently unavailable" } },
      { status: 410 },
    );
  }

  if (await rateLimit(`wa:${clientIp(request)}:${source}`)) {
    await recordWhatsAppClick(source).catch(() => {});
  }

  const url = new URL(request.url);
  const slug = source.startsWith("service-") ? source.slice("service-".length) : null;
  const service = slug ? SERVICES.find((s) => s.id === slug) : undefined;
  const msgParam = url.searchParams.get("msg")?.slice(0, 500) || undefined;
  const message =
    (slug ? settings.serviceMessages[slug] : undefined) ||
    msgParam ||
    (service ? defaultServiceWaMessage(service.name) : null) ||
    settings.defaultMessage ||
    DEFAULT_WA_MESSAGE;

  const digits = normalizeWhatsAppNumber(settings.phone);
  return NextResponse.redirect(
    `https://wa.me/${digits}?text=${encodeURIComponent(message)}`,
    302,
  );
}
