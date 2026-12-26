"use client";

import Link from "next/link";
import Image from "next/image";
import posthog from "posthog-js";
import { useState } from "react";
import FakeQR from "@/components/FakeQR";
import RazorpayModal from "@/components/RazorpayModal";
import Reveal from "@/components/Reveal";
import { IconCalendar, IconMapPin, IconShield, IconTicket } from "@/components/icons";
import { Modal, toast } from "@/components/ui";
import { registerEvent, verifyPayment } from "@/lib/api";
import type { EventRegistration } from "@/lib/api";
import { EVENTS } from "@/lib/data";
import { useDemo } from "@/lib/store";
import { cn, fmtDate, inr } from "@/lib/utils";

export default function EventClient({ id }: { id: string }) {
  const e = EVENTS.find((x) => x.id === id)!;
  const s = useDemo();
  const reg = e.base + s.registrations.filter((r) => r.eventId === e.id).length;
  const left = Math.max(0, e.max - reg);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cat, setCat] = useState(e.categories[0]);
  const [size, setSize] = useState("M");
  const [pay, setPay] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<EventRegistration | null>(null);
  const [pendingOnline, setPendingOnline] = useState<{ registration: EventRegistration; orderId: string; keyId: string; amountPaise: number } | null>(null);

  const valid = name.trim().length > 1 && phone.replace(/\D/g, "").length >= 10;

  const registerAndPay = async () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      const { registration, razorpayOrderId, keyId, amountPaise } = await registerEvent({
        eventId: e.id,
        name: name.trim(),
        phone,
        category: `${cat} · ${size}`,
        payOnline: true,
      });
      if (razorpayOrderId && keyId) {
        setPendingOnline({ registration, orderId: razorpayOrderId, keyId, amountPaise: amountPaise ?? e.fee * 100 });
        setPay(true);
        return;
      }
      setDone(registration);
      setOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not register. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link href="/events" className="text-sm text-sage-600 hover:underline">← All events</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <Reveal enter>
            <Image src={e.image} alt={e.name} width={640} height={384} loading="lazy" className="h-72 w-full rounded-3xl object-cover sm:h-96" />
            <span className="mt-6 inline-block rounded-full bg-[#F4EBD6] px-3 py-1 text-xs font-semibold text-[#7A6222]">{e.type}</span>
            <h1 className="font-display mt-3 text-4xl font-semibold text-sage-900">{e.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sage-700"><IconCalendar className="h-4 w-4 text-sage-400" /> {fmtDate(e.date)} &nbsp;·&nbsp; <IconMapPin className="h-4 w-4 text-sage-400" /> {e.venue}</p>
            <p className="mt-6 leading-relaxed text-sage-800">{e.description}</p>
          </Reveal>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">Categories</h3>
              <div className="mt-3 flex flex-wrap gap-2">{e.categories.map((c) => <span key={c} className="rounded-full bg-sage-50 px-3 py-1 text-sm">{c}</span>)}</div>
            </div>
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">Highlights</h3>
              <ul className="mt-3 space-y-2 text-sm">{e.highlights.map((h) => <li key={h} className="flex gap-2"><span className="text-sage-500">✓</span>{h}</li>)}</ul>
            </div>
          </div>
        </div>

        <aside>
          <div className="card sticky top-32 p-6">
            <p className="text-sm text-sage-600">Registration fee</p>
            <p className="font-display text-4xl font-semibold text-sage-900">{inr(e.fee)}</p>
            {e.earlyBird && <p className="mt-1 text-xs font-semibold text-clay">🔥 {e.earlyBird}</p>}
            <div className="mt-5 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-sage-600">Registration closes</span><b>{fmtDate(e.deadline)}</b></div>
              <div className="flex justify-between"><span className="text-sage-600">Participants</span><b>{reg} / {e.max}</b></div>
              <div className="flex justify-between"><span className="text-sage-600">Spots left</span><b className={left < 15 ? "text-clay" : ""}>{left}</b></div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-sage-100"><div className="h-2 rounded-full bg-sage-600" style={{ width: `${Math.min(100, (reg / e.max) * 100)}%` }} /></div>
            <button className="btn btn-primary mt-6 w-full py-3.5 text-base" disabled={left === 0} onClick={registerAndPay}>Register &amp; pay</button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-sage-600"><IconShield className="h-3.5 w-3.5" /> Secure Razorpay checkout · instant confirmation</p>
          </div>
        </aside>
      </div>

      <Modal open={open && !pay} onClose={() => setOpen(false)}>
        {done ? (
          <div className="text-center">
            <p className="text-5xl text-primary"><IconTicket className="mx-auto h-12 w-12" /></p>
            <h2 className="font-display mt-3 text-2xl font-semibold">You&apos;re registered!</h2>
            <p className="mt-1 text-sm text-sage-700">Payment of {inr(done.amountPaise / 100)} received via {done.method}.</p>
            <div className="mx-auto mt-5 inline-block rounded-2xl border border-sage-100 bg-sage-50 p-4">
              <FakeQR value={done.regNo} />
              <p className="mt-2 font-mono text-sm font-bold">{done.regNo}</p>
              <p className="text-xs text-sage-600">Show this QR at check-in</p>
            </div>
            <p className="mt-4 text-xs text-sage-600">{done.name} · {done.category} · {e.name}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link href="/admin/events" className="btn btn-clay btn-sm">See in Owner CRM</Link>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Close</button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="font-display text-2xl font-semibold">Register for {e.name}</h2>
            <div className="mt-5 space-y-4">
              <div><label className="label">Full name</label><input className="input" value={name} onChange={(x) => setName(x.target.value)} /></div>
              <div><label className="label">Mobile (WhatsApp)</label><input className="input" type="tel" inputMode="numeric" autoComplete="tel" value={phone} onChange={(x) => setPhone(x.target.value)} placeholder="98765 43210" /></div>
              <div>
                <label className="label">Category</label>
                <div className="flex flex-wrap gap-2">{e.categories.map((c) => <button key={c} onClick={() => setCat(c)} className={cn("chip", cat === c && "chip-on")}>{c}</button>)}</div>
              </div>
              <div>
                <label className="label">T-shirt size</label>
                <div className="flex gap-2">{["S", "M", "L", "XL"].map((z) => <button key={z} onClick={() => setSize(z)} className={cn("chip", size === z && "chip-on")}>{z}</button>)}</div>
              </div>
            </div>
            <button className="btn btn-primary mt-6 w-full py-3.5" disabled={!valid || submitting} onClick={() => void registerAndPay()}>Continue to payment · {inr(e.fee)}</button>
          </>
        )}
      </Modal>

      <RazorpayModal
        open={pay}
        amount={e.fee}
        title={e.name}
        orderId={pendingOnline?.orderId}
        keyId={pendingOnline?.keyId}
        prefill={{ name: name.trim(), contact: phone.trim() }}
        onClose={() => {
          setPay(false);
          if (pendingOnline) {
            setPendingOnline(null);
            toast("Payment cancelled — your registration is saved; pay at the venue.");
          }
        }}
        onSuccess={async ({ paymentId, signature }) => {
          setPay(false);
          const pending = pendingOnline;
          setPendingOnline(null);
          if (pending && paymentId && signature) {
            try {
              await verifyPayment({ orderId: pending.orderId, paymentId, signature });
              toast("Payment received — registration confirmed");
              posthog.capture("event_registered", { event_id: e.id, event_name: e.name, category: cat, tshirt_size: size, fee_inr: e.fee });
            } catch (err) {
              toast(err instanceof Error ? err.message : "Payment recorded, but verification failed — we'll confirm by email.");
            }
          }
          setDone(pending?.registration ?? null);
          setOpen(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    </div>
  );
}
