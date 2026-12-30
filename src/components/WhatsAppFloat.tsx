"use client";

import { useEffect, useState } from "react";
import { IconBrandWhatsapp } from "@tabler/icons-react";

/**
 * Floating WhatsApp chat button (site pages only — rendered by (site)/layout).
 * Visibility follows the admin WhatsApp settings (/admin/whatsapp):
 * hidden while settings load, and hidden entirely when disabled there.
 * The link goes through the tracked redirect /api/wa/floating.
 */
export default function WhatsAppFloat() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => {
          fetch("/api/whatsapp/public-config", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (!cancelled && data && typeof data === "object" && "enabled" in data) {
                setEnabled(Boolean((data as { enabled?: unknown }).enabled));
              }
            })
            .catch(() => {});
        }, { timeout: 3000 })
      : setTimeout(() => {
          fetch("/api/whatsapp/public-config", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (!cancelled && data && typeof data === "object" && "enabled" in data) {
                setEnabled(Boolean((data as { enabled?: unknown }).enabled));
              }
            })
            .catch(() => {});
        }, 100);

    return () => {
      cancelled = true;
      if (isIdleSupported && typeof handle === "number") {
        cancelIdleCallback(handle);
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      }
    };
  }, []);

  if (!enabled) return null;

  return (
    <a
      href="/api/wa/floating"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with JK Home Fitcare on WhatsApp"
      title="Chat on WhatsApp"
      className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25d366] text-white shadow-lg shadow-black/25 transition-transform hover:scale-105 lg:bottom-6 lg:right-6"
    >
      <IconBrandWhatsapp size={28} stroke={1.8} />
    </a>
  );
}
