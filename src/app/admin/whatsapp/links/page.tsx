"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { SERVICES } from "@/lib/data";
import { cn } from "@/lib/utils";
import { trackedWaPath } from "@/lib/whatsapp";

const SUBNAV = [
  { href: "/admin/whatsapp", label: "Settings & stats" },
  { href: "/admin/whatsapp/templates", label: "Message templates" },
  { href: "/admin/whatsapp/broadcast", label: "Broadcast lists" },
  { href: "/admin/whatsapp/links", label: "Links & QR codes" },
];

export default function WhatsAppLinksPage() {
  const [preset, setPreset] = useState("service-physiotherapy");
  const [customSource, setCustomSource] = useState("");
  const [message, setMessage] = useState("");
  const [origin, setOrigin] = useState("");
  const [qr, setQr] = useState("");

  useEffect(() => {
    const id = requestAnimationFrame(() => setOrigin(window.location.origin));
    return () => cancelAnimationFrame(id);
  }, []);

  const source = customSource.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || preset;
  const trackedPath = trackedWaPath(source, message || undefined);
  const fullUrl = useMemo(
    () => (origin ? `${origin}${trackedPath}` : trackedPath),
    [origin, trackedPath],
  );

  useEffect(() => {
    if (!fullUrl.startsWith("http")) return;
    let cancelled = false;
    QRCode.toDataURL(fullUrl, { width: 320, margin: 2, errorCorrectionLevel: "M" })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr("");
      });
    return () => {
      cancelled = true;
    };
  }, [fullUrl]);

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`${label} copied`);
    } catch {
      toast("Copy failed — select the text manually");
    }
  };

  return (
    <>
      <PageHeader title="WhatsApp links & QR codes" sub="Tracked chat links: every click is counted in Settings & stats, then the client lands in WhatsApp with your message pre-filled." />
      <nav className="mb-6 flex flex-wrap gap-2">
        {SUBNAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("chip", n.href === "/admin/whatsapp/links" && "chip-on")}>
            {n.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="card p-6 xl:col-span-3">
          <h2 className="font-display text-lg font-semibold">Build a tracked link</h2>
          <label className="label mt-4" htmlFor="wa-preset">Preset</label>
          <select id="wa-preset" className="input" value={preset} onChange={(e) => setPreset(e.target.value)}>
            <option value="floating">Floating button (floating)</option>
            <option value="footer">Footer link (footer)</option>
            {SERVICES.map((s) => (
              <option key={s.id} value={`service-${s.id}`}>
                {s.name} page (service-{s.id})
              </option>
            ))}
          </select>

          <label className="label mt-4" htmlFor="wa-custom">…or custom source name (optional)</label>
          <input
            id="wa-custom"
            className="input"
            value={customSource}
            onChange={(e) => setCustomSource(e.target.value)}
            placeholder="e.g. store-counter, pamphlet-oct"
          />
          <p className="mt-1 text-xs text-on-surface-variant">
            The source name is how clicks are labelled in stats — use a different one per place you put the link/QR.
          </p>

          <label className="label mt-4" htmlFor="wa-msg">Pre-filled message override (optional)</label>
          <textarea
            id="wa-msg"
            className="input"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Leave empty to use the message from Settings (per-service messages win for service presets)."
          />

          <label className="label mt-5" htmlFor="wa-link">Your tracked link</label>
          <div className="flex flex-wrap gap-2">
            <input id="wa-link" className="input min-w-0 flex-1" readOnly value={fullUrl} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn btn-primary" onClick={() => copy(fullUrl, "Link")}>
              Copy link
            </button>
          </div>
          <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
            Paste this into your website, Instagram bio, Google profile, or print it as the QR code →
          </p>
        </div>

        <div className="card p-6 xl:col-span-2">
          <h2 className="font-display text-lg font-semibold">QR code</h2>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code for ${fullUrl}`} className="mx-auto mt-4 h-56 w-56 rounded-xl border border-outline-variant bg-white p-2" />
          ) : (
            <p className="mt-4 font-body-sm text-body-sm text-on-surface-variant">Generating QR code…</p>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <a className="btn btn-primary" href={qr || undefined} download={`jk-whatsapp-${source}.png`}>
              Download PNG
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => copy(fullUrl, "Link")}>
              Copy link instead
            </button>
          </div>
          <p className="mt-3 text-center text-xs text-on-surface-variant">
            Print it at your centre. Scanning opens WhatsApp with your message pre-filled — and counts as a click for &ldquo;{source}&rdquo;.
          </p>
        </div>
      </div>
    </>
  );
}
