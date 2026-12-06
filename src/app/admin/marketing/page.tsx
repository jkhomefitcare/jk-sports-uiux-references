"use client";

import { useState } from "react";
import { PageHeader } from "@/components/admin";
import { WhatsAppBubble, toast } from "@/components/ui";
import { sendCampaign, useAdminData } from "@/lib/api";
import { useNow } from "@/lib/store";
import { ago, cn } from "@/lib/utils";

const TEMPLATES: Record<string, { name: string; msg: string }> = {
  festive: { name: "Festive offer", msg: "Hi {name} 🎉 Festive offer from JK Sports & Wellness! Enjoy 10% off any service with code JK10. Book now: jksportswellness.in/book" },
  event: { name: "Event announcement", msg: "Hi {name}, registrations are open for the Rourkela Fitness Challenge on 20 Dec! ₹299 only. Register: jksportswellness.in/events" },
  payment: { name: "Payment reminder", msg: "Hi {name}, a gentle reminder that payment for your recent session is pending. Pay via UPI: jk@upi. Thank you!" },
  feedback: { name: "Feedback request", msg: "Hi {name}, how was your session with JK Sports & Wellness? Rate us in 1 tap: jksportswellness.in/review" },
};

const AUDIENCES: [string, number][] = [["All customers", 128], ["Massage customers", 74], ["Sports training customers", 46], ["Event participants", 61], ["Inactive 30+ days", 29]];

export default function MarketingPage() {
  const s = useAdminData();
  const now = useNow(60000);
  const [tpl, setTpl] = useState("festive");
  const [msg, setMsg] = useState(TEMPLATES.festive.msg);
  const [aud, setAud] = useState(0);
  const [channel, setChannel] = useState("WhatsApp");

  return (
    <>
      <PageHeader title="WhatsApp marketing" sub="Bulk messages, offers and reminders. Phase 1 uses the free WhatsApp Business App; Phase 2 plugs into the official API." />
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="card p-6 xl:col-span-3">
          <h2 className="font-display text-lg font-semibold">New campaign</h2>
          <label className="label mt-4">Template</label>
          <div className="flex flex-wrap gap-2">
            {Object.entries(TEMPLATES).map(([k, t]) => <button key={k} className={cn("chip", tpl === k && "chip-on")} onClick={() => { setTpl(k); setMsg(t.msg); }}>{t.name}</button>)}
          </div>
          <label className="label mt-4">Audience</label>
          <div className="flex flex-wrap gap-2">
            {AUDIENCES.map(([n, c], i) => <button key={n} className={cn("chip", aud === i && "chip-on")} onClick={() => setAud(i)}>{n} <span className="ml-1 opacity-60">{c}</span></button>)}
          </div>
          <label className="label mt-4">Channel</label>
          <div className="flex gap-2">{["WhatsApp", "SMS", "Email"].map((c) => <button key={c} className={cn("chip", channel === c && "chip-on")} onClick={() => setChannel(c)}>{c}</button>)}</div>
          <label className="label mt-4">Message <span className="font-normal text-sage-500">· use {"{name}"} to personalise</span></label>
          <textarea className="input" rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-sage-600">⚠ Official API / SMS usage is paid per message; the free app route sends manually.</p>
            <button className="btn btn-primary" disabled={msg.trim().length < 10} onClick={() => { sendCampaign({ name: TEMPLATES[tpl].name, audience: AUDIENCES[aud][0], message: msg, count: AUDIENCES[aud][1], channel }); toast(`${channel} campaign sent to ${AUDIENCES[aud][1]} customers`); }}>
              Send to {AUDIENCES[aud][1]} customers
            </button>
          </div>
        </div>
        <div className="xl:col-span-2">
          <div className="rounded-3xl bg-[#efe8dd] p-5">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-sage-600">Customer preview</p>
            <WhatsAppBubble>{msg.replace("{name}", "Sneha") || "…"}</WhatsAppBubble>
          </div>
        </div>
      </div>

      <h2 className="font-display mb-3 mt-10 text-xl font-semibold">Campaign history</h2>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-sage-50/60 text-xs uppercase tracking-wider text-sage-500"><tr><th className="px-5 py-3">Campaign</th><th className="px-5 py-3">Audience</th><th className="px-5 py-3">Channel</th><th className="px-5 py-3">Delivered</th><th className="px-5 py-3">Sent</th></tr></thead>
          <tbody className="divide-y divide-sage-100">
            {s.campaigns.map((c) => (
              <tr key={c.id}><td className="px-5 py-3"><b>{c.name}</b></td><td className="px-5 py-3">{c.audience}</td><td className="px-5 py-3">{c.channel}</td><td className="px-5 py-3">{c.delivered}/{c.count} <span className="text-xs text-sage-500">({Math.round((c.delivered / c.count) * 100)}%)</span></td><td className="px-5 py-3 text-sage-600">{now ? ago(c.at, now) : ""}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
