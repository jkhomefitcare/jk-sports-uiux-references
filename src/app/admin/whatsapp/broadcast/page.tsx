"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { WhatsAppBubble, toast } from "@/components/ui";
import { httpGet, httpPost } from "@/lib/api";
import { SERVICES } from "@/lib/data";
import { useNow } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  BROADCAST_LIST_LIMIT,
  chunkSubscribers,
  type WhatsAppAdminPayload,
  type WhatsAppSubscriber,
} from "@/lib/whatsapp";

const SUBNAV = [
  { href: "/admin/whatsapp", label: "Settings & stats" },
  { href: "/admin/whatsapp/templates", label: "Message templates" },
  { href: "/admin/whatsapp/broadcast", label: "Broadcast lists" },
  { href: "/admin/whatsapp/links", label: "Links & QR codes" },
];

function serviceName(slug: string | null): string {
  if (!slug) return "General";
  return SERVICES.find((s) => s.id === slug)?.name ?? slug;
}

function downloadCsv(filename: string, rows: WhatsAppSubscriber[]) {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [
    "name,phone",
    ...rows.map((r) => `${escape(r.name)},${r.phone}`),
  ].join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function WhatsAppBroadcastPage() {
  const [data, setData] = useState<WhatsAppAdminPayload | null>(null);
  const [error, setError] = useState("");
  const [segmentKey, setSegmentKey] = useState("all");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await httpGet<WhatsAppAdminPayload>("/api/admin/whatsapp"));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load subscribers");
    }
  }, []);

  const now = useNow(60000);

  useEffect(() => {
    let cancelled = false;
    httpGet<WhatsAppAdminPayload>("/api/admin/whatsapp")
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load subscribers");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const segments = useMemo(() => {
    const subs = data?.subscribers ?? [];
    const byService = new Map<string, WhatsAppSubscriber[]>();
    for (const s of subs) {
      const key = s.lastServiceSlug ?? "general";
      const list = byService.get(key) ?? [];
      list.push(s);
      byService.set(key, list);
    }
    const sixtyDaysAgo = now - 60 * 24 * 60 * 60 * 1000;
    const inactive = subs.filter(
      (s) => !s.lastBookingAt || (now > 0 && new Date(s.lastBookingAt).getTime() < sixtyDaysAgo),
    );
    return [
      { key: "all", label: "All opted-in customers", members: subs },
      ...[...byService.entries()].map(([slug, members]) => ({
        key: `service:${slug}`,
        label: `Last booked: ${serviceName(slug === "general" ? null : slug)}`,
        members,
      })),
      { key: "inactive", label: "Inactive 60+ days", members: inactive },
    ];
  }, [data, now]);

  const segment = segments.find((s) => s.key === segmentKey) ?? segments[0];
  const members = useMemo(() => segment?.members ?? [], [segment]);
  const chunks = useMemo(() => chunkSubscribers(members), [members]);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast("Message copied — paste it into your broadcast list");
    } catch {
      toast("Copy failed — select the text manually");
    }
  };

  const markSent = async () => {
    setSending(true);
    try {
      await httpPost("/api/campaigns", {
        name: title.trim() || "WhatsApp broadcast",
        audience: segment.label,
        message,
        count: members.length,
        channel: "WhatsApp",
      });
      toast(`Campaign logged for ${members.length} customers`);
      setTitle("");
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not log campaign");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <PageHeader title="WhatsApp broadcast" sub="Free broadcasts via the Business App: export an opted-in list (max 256 per list), create the broadcast list on your phone, paste the message, send — then log it here." />
      <nav className="mb-6 flex flex-wrap gap-2">
        {SUBNAV.map((n) => (
          <Link key={n.href} href={n.href} className={cn("chip", n.href === "/admin/whatsapp/broadcast" && "chip-on")}>
            {n.label}
          </Link>
        ))}
      </nav>

      {error && <p className="card mb-6 p-5 text-error">Could not load: {error}</p>}
      {!data && !error && <p className="card mb-6 p-5 text-on-surface-variant">Loading opted-in customers…</p>}

      {data && (
        <>
          <div className="grid gap-6 xl:grid-cols-5">
            <div className="card p-6 xl:col-span-3">
              <h2 className="font-display text-lg font-semibold">1 · Choose audience</h2>
              <label className="label mt-3" htmlFor="wa-segment">Segment (opted-in customers only)</label>
              <select id="wa-segment" className="input" value={segmentKey} onChange={(e) => setSegmentKey(e.target.value)}>
                {segments.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label} ({s.members.length})
                  </option>
                ))}
              </select>
              {members.length === 0 && (
                <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
                  No customers in this segment yet. Opt-ins are collected from the booking form checkbox.
                </p>
              )}

              {!!members.length && (
                <>
                  <h2 className="font-display mt-6 text-lg font-semibold">2 · Export lists for the Business App</h2>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                    WhatsApp broadcast lists hold max {BROADCAST_LIST_LIMIT} contacts. Download each list, then on your phone: New broadcast → create list → add these numbers.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {chunks.map((chunk, i) => (
                      <button
                        key={i}
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => downloadCsv(`whatsapp-list-${segmentKey.replace(/[^a-z0-9]+/gi, "-")}-${i + 1}.csv`, chunk)}
                      >
                        Download list {i + 1} ({chunk.length} contacts)
                      </button>
                    ))}
                  </div>
                </>
              )}

              <h2 className="font-display mt-6 text-lg font-semibold">3 · Message</h2>
              <label className="label mt-3" htmlFor="wa-tpl">Start from a template (optional)</label>
              <select
                id="wa-tpl"
                className="input"
                value=""
                onChange={(e) => {
                  const t = data.templates.find((x) => x.id === e.target.value);
                  if (t) setMessage(t.body);
                }}
              >
                <option value="">Choose a template…</option>
                {data.templates.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
              <label className="label mt-4" htmlFor="wa-msg">Campaign message</label>
              <textarea
                id="wa-msg"
                className="input"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hi {name}, … Reply STOP to opt out."
              />
              <p className="mt-1 text-xs text-on-surface-variant">
                Tip: Business App broadcasts send the same text to everyone — keep the greeting general, or personalise in smaller lists. End with &ldquo;Reply STOP to opt out&rdquo;.
              </p>
              <label className="label mt-4" htmlFor="wa-title">Campaign title (for the log)</label>
              <input
                id="wa-title"
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Festive recovery offer"
              />
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" className="btn btn-ghost" disabled={!message.trim()} onClick={copyMessage}>
                  Copy message
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={sending || !message.trim() || members.length === 0}
                  onClick={markSent}
                >
                  {sending ? "Logging…" : "4 · I sent it — log campaign"}
                </button>
              </div>
            </div>

            <div className="xl:col-span-2">
              <div className="rounded-3xl bg-[#efe8dd] p-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-sage-600">Customer preview</p>
                <WhatsAppBubble>
                  {message ? message.replaceAll("{name}", members[0]?.name.split(" ")[0] ?? "Customer") : "Your message will appear here…"}
                </WhatsAppBubble>
              </div>
              <div className="card mt-4 p-5">
                <h3 className="font-display font-semibold">How to send (free)</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 font-body-sm text-body-sm text-on-surface-variant">
                  <li>Download the list(s) above.</li>
                  <li>Copy the message.</li>
                  <li>WhatsApp Business App → ⋮ menu → New broadcast → create list → add the numbers.</li>
                  <li>Paste and send. Repeat per list if you have more than {BROADCAST_LIST_LIMIT}.</li>
                  <li>Come back and log the campaign so segments aren&rsquo;t spammed.</li>
                  <li>If a client replies STOP, untick their opt-in in Customers.</li>
                </ol>
              </div>
            </div>
          </div>

          <h2 className="font-display mb-3 mt-10 text-xl font-semibold">Campaign history</h2>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-sage-50/60 text-xs uppercase tracking-wider text-sage-500">
                <tr><th className="px-5 py-3">Campaign</th><th className="px-5 py-3">Audience</th><th className="px-5 py-3">Recipients</th><th className="px-5 py-3">Sent</th></tr>
              </thead>
              <tbody className="divide-y divide-sage-100">
                {data.campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-3"><b>{c.name}</b></td>
                    <td className="px-5 py-3">{c.audience}</td>
                    <td className="px-5 py-3 tabular-nums">{c.count ?? "—"}</td>
                    <td className="px-5 py-3 text-sage-600">{c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN") : ""}</td>
                  </tr>
                ))}
                {data.campaigns.length === 0 && (
                  <tr><td className="px-5 py-3 text-on-surface-variant" colSpan={4}>No WhatsApp broadcasts logged yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
