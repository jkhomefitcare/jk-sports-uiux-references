"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { httpGet, httpPost } from "@/lib/api";
import { SERVICES } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { WhatsAppAdminPayload } from "@/lib/whatsapp";

const SUBNAV = [
  { href: "/admin/whatsapp", label: "Settings & stats" },
  { href: "/admin/whatsapp/templates", label: "Message templates" },
  { href: "/admin/whatsapp/broadcast", label: "Broadcast lists" },
  { href: "/admin/whatsapp/links", label: "Links & QR codes" },
];

export default function WhatsAppAdminPage() {
  const [data, setData] = useState<WhatsAppAdminPayload | null>(null);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [defaultMessage, setDefaultMessage] = useState("");
  const [serviceMessages, setServiceMessages] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    httpGet<WhatsAppAdminPayload>("/api/admin/whatsapp")
      .then((payload) => {
        setData(payload);
        setPhone(payload.settings.phone);
        setEnabled(payload.settings.enabled);
        setDefaultMessage(payload.settings.defaultMessage);
        setServiceMessages(payload.settings.serviceMessages);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load WhatsApp settings"));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await httpPost("/api/admin/settings", {
        key: "whatsapp",
        value: {
          phone: phone.replace(/\D/g, ""),
          enabled,
          defaultMessage,
          serviceMessages,
        },
      });
      toast("WhatsApp settings saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <>
        <PageHeader title="WhatsApp" sub="Free WhatsApp toolkit — settings, templates, broadcast lists and link tracking." />
        <p className="card p-6 text-error">Could not load: {error}</p>
      </>
    );
  }
  if (!data) {
    return (
      <>
        <PageHeader title="WhatsApp" sub="Free WhatsApp toolkit — settings, templates, broadcast lists and link tracking." />
        <p className="card p-6 text-on-surface-variant">Loading WhatsApp settings…</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title="WhatsApp" sub="Free toolkit: chats open in WhatsApp (wa.me) — you reply free from the Business App. This panel controls the number, messages, templates and audiences." />
      <nav className="mb-6 flex flex-wrap gap-2">
        {SUBNAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("chip", n.href === "/admin/whatsapp" && "chip-on")}>
            {n.label}
          </Link>
        ))}
      </nav>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">WhatsApp clicks (tracked links)</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{data.clicks.total}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Opted-in customers</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{data.subscribers.length}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Message templates</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{data.templates.length}</p>
        </div>
      </div>

      {data.clicks.bySource.length > 0 && (
        <div className="card mb-6 p-5">
          <h2 className="font-display text-lg font-semibold">Clicks by source</h2>
          <ul className="mt-3 divide-y divide-outline-variant/60 font-body-sm text-body-sm">
            {data.clicks.bySource.map((row) => (
              <li key={row.source} className="flex items-center justify-between py-2">
                <span className="font-medium">{row.source}</span>
                <span className="tabular-nums text-on-surface-variant">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card p-6">
        <h2 className="font-display text-lg font-semibold">Settings</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="wa-phone">WhatsApp number (with country code)</label>
            <input
              id="wa-phone"
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, ""))}
              placeholder="91XXXXXXXXXX"
              inputMode="tel"
            />
            <p className="mt-1 text-xs text-on-surface-variant">The Business App number clients chat with. Digits only, e.g. 919876543210.</p>
          </div>
          <label className="flex cursor-pointer items-start gap-2.5 self-end pb-2">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#128c7e]"
            />
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              Floating WhatsApp button enabled. When off, the button hides and tracked chat links stop working.
            </span>
          </label>
        </div>

        <label className="label mt-5" htmlFor="wa-default">Default pre-filled message</label>
        <textarea
          id="wa-default"
          className="input"
          rows={2}
          value={defaultMessage}
          onChange={(e) => setDefaultMessage(e.target.value)}
          placeholder="Hi JK Home Fitcare, I want to ask about a booking."
        />

        <h3 className="font-display mt-6 text-base font-semibold">Per-service chat messages</h3>
        <p className="mt-1 text-xs text-on-surface-variant">
          Shown when a client taps &ldquo;Chat on WhatsApp&rdquo; on a service page. Leave blank for the standard booking message.
        </p>
        <div className="mt-3 grid gap-4">
          {SERVICES.map((s) => (
            <div key={s.id}>
              <label className="label" htmlFor={`wa-svc-${s.id}`}>{s.name}</label>
              <textarea
                id={`wa-svc-${s.id}`}
                className="input"
                rows={2}
                value={serviceMessages[s.id] ?? ""}
                onChange={(e) => setServiceMessages((prev) => ({ ...prev, [s.id]: e.target.value }))}
                placeholder={`Hi JK Home Fitcare, I want to book ${s.name}. Please share availability.`}
              />
            </div>
          ))}
        </div>

        <div className="mt-6">
          <button type="button" className="btn btn-primary" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save WhatsApp settings"}
          </button>
        </div>
      </div>
    </>
  );
}
