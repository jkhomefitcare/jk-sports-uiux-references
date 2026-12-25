import { OWNER_PHONE, SERVICES } from "@/lib/data";

/**
 * Free WhatsApp toolkit — shared helpers and types.
 *
 * There is no WhatsApp API sending here: every link opens a real chat
 * (wa.me) in the customer's own WhatsApp, tracked via /api/wa/[source].
 * Admins manage the number, messages and templates from /admin/whatsapp;
 * settings persist in app_settings under the "whatsapp" key.
 */

export interface WhatsAppSettings {
  /** Digits only, international format without '+' (e.g. "919776414450"). */
  phone: string;
  /** When false, the floating button hides and tracked links stop working. */
  enabled: boolean;
  defaultMessage: string;
  /** Per-service pre-filled chat messages, keyed by service slug. */
  serviceMessages: Record<string, string>;
}

export interface WhatsAppTemplate {
  id: string;
  title: string;
  shortcut: string | null;
  body: string;
}

export interface WhatsAppSubscriber {
  id: string;
  name: string;
  /** E.164, e.g. "+919876543210" — paste-ready for Business App broadcast lists. */
  phone: string;
  area: string | null;
  lastServiceSlug: string | null;
  lastBookingAt: string | null;
  optInAt: string | null;
}

export interface WhatsAppAdminPayload {
  settings: WhatsAppSettings;
  templates: WhatsAppTemplate[];
  clicks: { total: number; bySource: { source: string; count: number }[] };
  subscribers: WhatsAppSubscriber[];
  campaigns: {
    id: string;
    name: string;
    audience: string;
    message: string;
    count: number | null;
    createdAt: string | null;
  }[];
}

export const WHATSAPP_SETTINGS_KEY = "whatsapp";

export const DEFAULT_WA_MESSAGE =
  "Hi JK Home Fitcare, I want to ask about a booking.";

/** Digits-only international number: strips formatting, adds 91 for 10-digit Indian numbers. */
export function normalizeWhatsAppNumber(input?: string | null): string {
  const digits = (input ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length > 10 && digits.startsWith("91")) return digits;
  return digits || OWNER_PHONE;
}

export function defaultServiceWaMessage(serviceName: string): string {
  return `Hi JK Home Fitcare, I want to book ${serviceName}. Please share availability.`;
}

/** Every service's fallback pre-filled message (used until an admin customises it). */
export function defaultServiceWaMessages(): Record<string, string> {
  return Object.fromEntries(
    SERVICES.map((s) => [s.id, defaultServiceWaMessage(s.name)]),
  );
}

export const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
  phone: normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER),
  enabled: true,
  defaultMessage: DEFAULT_WA_MESSAGE,
  serviceMessages: defaultServiceWaMessages(),
};

/** Build a wa.me chat link with an optional pre-filled message. */
export function waMeLink(phone: string, message?: string): string {
  const digits = normalizeWhatsAppNumber(phone);
  const text = message?.trim();
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Tracked site link — /api/wa/[source] counts the click, then redirects to wa.me. */
export function trackedWaPath(source: string, message?: string): string {
  const text = message?.trim();
  return `/api/wa/${encodeURIComponent(source)}${text ? `?msg=${encodeURIComponent(text)}` : ""}`;
}

/** Business App broadcast lists cap at 256 contacts each. */
export const BROADCAST_LIST_LIMIT = 256;

export function chunkSubscribers<T>(items: T[], size = BROADCAST_LIST_LIMIT): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks;
}
