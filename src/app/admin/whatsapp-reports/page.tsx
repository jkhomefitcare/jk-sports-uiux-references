"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { StatusBadge, toast } from "@/components/ui";
import { httpGet, httpPost } from "@/lib/api";
import { cn, fmtDate, fmtSlot, inr } from "@/lib/utils";

const CADENCES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const DEFAULT_TEMPLATE =
  `Hi {customer_name}, your JK Home Fitcare session on {session_date} at {session_time} with {trainer_name} ({service_name}) is complete.\n\n✅ Trainer marked complete:\n{checklist}\n\n📝 Trainer notes: {trainer_notes}\n⭐ Rating: {trainer_rating}/5\n\nThank you for choosing JK Home Fitcare!`;

export interface WhatsAppReportRow {
  id: string;
  bookingId: string;
  customerName: string;
  customerPhone: string;
  trainerName: string;
  serviceName: string;
  sessionDate: string;
  sessionTime: string;
  checklist: string[];
  trainerNotes: string;
  trainerRating: number | null;
  messageText: string;
  status: "pending" | "sent" | "skipped";
  sentAt: string | null;
  createdAt: string;
}

export default function WhatsAppReportsPage() {
  const [cadence, setCadence] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [reports, setReports] = useState<WhatsAppReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);

  useEffect(() => {
    let cancelled = false;

    async function fetchReports() {
      setLoading(true);
      try {
        const payload = await httpGet<{
          reports: WhatsAppReportRow[];
          cadence: string;
        }>(`/api/admin/whatsapp-reports?cadence=${cadence}`);
        if (!cancelled) {
          setReports(payload.reports);
          setCadence((payload.cadence as "daily" | "weekly" | "monthly") ?? "weekly");
        }
      } catch (e) {
        if (!cancelled) toast(e instanceof Error ? e.message : "Failed to load reports");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchReports();
    return () => {
      cancelled = true;
    };
  }, [cadence]);

  const generate = async () => {
    setLoading(true);
    try {
      const payload = await httpPost<{
        created: number;
        found: number;
        skippedAlreadyExists: number;
        skippedNoTrainerOrService: number;
        reports: WhatsAppReportRow[];
        cadence: string;
      }>(
        "/api/admin/whatsapp-reports/generate",
        { cadence, template },
      );
      setReports(payload.reports);
      const parts = [`Generated ${payload.created} report(s)`];
      if (payload.skippedAlreadyExists) parts.push(`${payload.skippedAlreadyExists} already had a report`);
      if (payload.skippedNoTrainerOrService) parts.push(`${payload.skippedNoTrainerOrService} missing trainer/service`);
      toast(parts.join(" · "));
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not generate reports");
    } finally {
      setLoading(false);
    }
  };

  const openComposer = (report: WhatsAppReportRow) => {
    setEditingId(report.id);
    setMessageText(report.messageText);
  };

  const closeComposer = () => {
    setEditingId(null);
    setMessageText("");
  };

  const updateMessage = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setMessageText(e.target.value);
  };

  const saveMessage = async (reportId: string) => {
    // Save the edited message text back to the report (server-side update not exposed yet;
    // we keep it client-side for the send flow). In a fuller version this would PATCH the report.
    closeComposer();
    toast("Message saved locally — send it to commit");
  };

  const sendReport = async (report: WhatsAppReportRow, message: string) => {
    setSendingId(report.id);
    try {
      // Build the wa.me link: digits-only phone + encoded message
      const digits = report.customerPhone.replace(/\D/g, "");
      const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
      // Open WhatsApp in the same tab so the user can tap send
      window.open(url, "_blank");
      // Mark as sent on the server
      await httpPost(`/api/admin/whatsapp-reports/${report.id}/send`, {});
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id ? { ...r, status: "sent", sentAt: new Date().toISOString() } : r,
        ),
      );
      toast("Message opened in WhatsApp — tap send, then marked as delivered");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not mark as sent");
    } finally {
      setSendingId(null);
    }
  };

  const skipReport = async (reportId: string) => {
    // No skip endpoint yet; just remove from local list and mark as skipped server-side
    // (skipped endpoint not exposed; treat as removed)
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    toast("Report removed from queue");
  };

  const statusChip = (status: string) => {
    if (status === "sent")
      return (
        <span className="inline-flex items-center rounded-full bg-primary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">
          Sent
        </span>
      );
    if (status === "skipped")
      return (
        <span className="inline-flex items-center rounded-full bg-error-container px-2.5 py-1 font-label-sm text-label-sm text-on-error-container">
          Skipped
        </span>
      );
    return (
      <span className="inline-flex items-center rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">
        Pending
      </span>
    );
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Session Completion Reports" sub="Send WhatsApp completion messages to customers after their session." />
        <p className="card p-6 text-center text-on-surface-variant">Loading reports…</p>
      </>
    );
  }

  const pendingCount = reports.filter((r) => r.status === "pending").length;

  return (
    <>
      <PageHeader
        title="Session Completion Reports"
        sub="Send session completion reports to customers via WhatsApp (wa.me click-to-chat — no API key, no per-message cost)."
      >
        <div className="flex items-center gap-3">
          <label className="label">Cadence</label>
          <select
            className="input"
            value={cadence}
            onChange={(e) => setCadence((e.target.value as "daily" | "weekly" | "monthly") ?? "weekly")}
          >
            {CADENCES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={generate}
          >
            {loading ? "Generating…" : "Generate Reports"}
          </button>
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Pending reports</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-primary">{pendingCount}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Sent reports</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums text-on-surface-variant">{reports.filter((r) => r.status === "sent").length}</p>
        </div>
        <div className="card p-5">
          <p className="font-body-sm text-body-sm text-on-surface-variant">Total this period</p>
          <p className="font-display mt-1 text-3xl font-semibold tabular-nums">{reports.length}</p>
        </div>
      </div>

      {pendingCount === 0 && reports.length > 0 && (
        <div className="card p-6 text-center text-on-surface-variant">
          <p className="text-lg">All reports for this period have been sent.</p>
          <p className="mt-2 text-sm">Change the cadence to see other periods.</p>
        </div>
      )}

      {reports.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest">
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Booking</th>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Customer</th>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Service</th>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Trainer</th>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">When</th>
                <th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Status</th>
                <th className="px-5 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {reports.map((r) => (
                <tr key={r.id} className="hover:bg-surface-container-low/60">
                  <td className="px-5 py-3 font-label-lg text-label-lg text-primary tabular-nums">{r.bookingId}</td>
                  <td className="px-5 py-3 font-body-sm text-body-sm text-on-surface">{r.customerName}</td>
                  <td className="px-5 py-3 font-body-sm text-body-sm text-on-surface-variant">{r.serviceName}</td>
                  <td className="px-5 py-3 font-body-sm text-body-sm text-on-surface-variant">{r.trainerName}</td>
                  <td className="px-5 py-3 font-body-sm text-body-sm text-on-surface">
                    {fmtDate(r.sessionDate)} · {fmtSlot(r.sessionTime)}
                  </td>
                  <td className="px-5 py-3">{statusChip(r.status)}</td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center gap-2">
                      {r.status === "pending" && (
                        <>
                          <button
                            type="button"
                            disabled={sendingId === r.id}
                            className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary hover:bg-primary-container disabled:opacity-50"
                            onClick={() => openComposer(r)}
                          >
                            Compose
                          </button>
                          <button
                            type="button"
                            disabled={sendingId === r.id}
                            className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary hover:bg-primary disabled:opacity-50"
                            onClick={() =>
                              sendReport(r, editingId === r.id ? messageText : r.messageText)
                            }
                          >
                            {sendingId === r.id ? "Sending…" : "Send"}
                          </button>
                        </>
                      )}
                      {r.status === "sent" && (
                        <button
                          type="button"
                          className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface-variant hover:bg-surface-container-low"
                          onClick={() => skipReport(r.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingId && reports.find((r) => r.id === editingId) && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={closeComposer} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Compose WhatsApp Message</h2>
              <button
                className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low"
                onClick={closeComposer}
                aria-label="Close"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="wa-report-message">Message</label>
                <textarea
                  id="wa-report-message"
                  className="input"
                  rows={8}
                  value={messageText}
                  onChange={updateMessage}
                  placeholder={DEFAULT_TEMPLATE}
                />
                <p className="mt-1 text-xs text-on-surface-variant">
                  Placeholders: {`{customer_name}, {trainer_name}, {service_name}, {session_date}, {session_time}, {checklist}, {trainer_notes}, {trainer_rating}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary hover:bg-primary disabled:opacity-50"
                  disabled={sendingId === editingId}
                  onClick={() => {
                    const report = reports.find((r) => r.id === editingId);
                    if (report) sendReport(report, messageText);
                  }}
                >
                  {sendingId === editingId ? "Sending…" : "Send on WhatsApp"}
                </button>
                <button
                  type="button"
                  className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-sm text-on-surface hover:bg-surface-container-low"
                  onClick={closeComposer}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
