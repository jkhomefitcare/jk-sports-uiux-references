"use client";

import { useState } from "react";
import { SectionTitle, toast } from "@/components/ui";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import { IconCheck, IconClock, IconMail, IconMapPin, IconPhone, IconWhatsApp } from "@/components/icons";
import { BUSINESS, OWNER_PHONE } from "@/lib/data";


export default function ContactPage() {
  const [sent, setSent] = useState(false);
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Reveal enter>
        <SectionTitle as="h1" eyebrow="Contact" title="Talk to us" sub="Prefer WhatsApp? Tap the green button. Otherwise drop us a message and we'll reply within a few hours." />
        <div className="grid gap-8 md:grid-cols-2">
        <div className="card p-6">
          {sent ? (
            <div className="py-10 text-center"><p className="text-5xl text-primary"><IconCheck className="mx-auto h-12 w-12" /></p><p className="font-display mt-3 text-xl font-semibold">WhatsApp opened</p><p className="mt-1 text-sm text-sage-600">Your message is pre-filled — just press send. We&apos;ll reply within a few hours.</p></div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const name = String(fd.get("name") ?? "").trim();
                const mobile = String(fd.get("mobile") ?? "").trim();
                const message = String(fd.get("message") ?? "").trim();
                const text = encodeURIComponent(`Hi JK Home Fitcare! I'm ${name} (${mobile}). ${message}`);
                window.open(`https://wa.me/${OWNER_PHONE}?text=${text}`, "_blank");
                setSent(true);
                toast("WhatsApp opened with your message");
              }}
            >
              <div><label className="label">Name</label><input name="name" className="input" required autoComplete="name" /></div>
              <div><label className="label">Mobile</label><input name="mobile" className="input" type="tel" inputMode="numeric" autoComplete="tel" required /></div>
              <div><label className="label">Message</label><textarea name="message" className="input" rows={4} required /></div>
              <button className="btn btn-primary w-full py-3">Continue on WhatsApp</button>
              <p className="text-center text-xs text-sage-500">Opening WhatsApp with your message pre-filled — send it there and we&apos;ll reply.</p>
            </form>
          )}
        </div>
        <div className="space-y-5">
          <div className="card p-6 text-sm leading-relaxed">
            <p className="font-display text-lg font-semibold">JK Home Fitcare</p>
            <p className="mt-2 flex items-start gap-2 text-sage-700"><IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-sage-400" /> Gopabandhu Palli, near Electry Office · Rourkela</p>
            <p className="flex items-start gap-2 text-sage-700"><IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-sage-400" /> {BUSINESS.phone}</p>
            <p className="flex items-start gap-2 text-sage-700"><IconMail className="mt-0.5 h-4 w-4 shrink-0 text-sage-400" /> {BUSINESS.email}</p>
            <p className="flex items-start gap-2 text-sage-700"><IconClock className="mt-0.5 h-4 w-4 shrink-0 text-sage-400" /> Open daily · {BUSINESS.hours}</p>
            <ArrowFillButton
              btnText="Chat on WhatsApp"
              href={`https://wa.me/${OWNER_PHONE}`}
              size="md"
              className="mt-4"
              bgColor="#96472d"
              textColor="#ffffff"
              fillBgColor="#ffdbd0"
              fillTextColor="#3a0b00"
              hoverFillBgColor="#ffffff"
              hoverFillTextColor="#96472d"
            />
          </div>
            <div className="overflow-hidden rounded-3xl border border-outline-variant">
            <iframe
              title="JK Home Fitcare — Rourkela (Google Maps)"
              src={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.coords)}`}
              className="h-64 w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
        </div>
      </Reveal>
    </div>
  );
}
