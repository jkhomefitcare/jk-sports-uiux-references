"use client";

import { useState } from "react";
import { Modal } from "./ui";
import { dataMode } from "@/lib/api";
import { inr } from "@/lib/utils";

export default function RazorpayModal({
  open, amount, title, onClose, onSuccess,
}: { open: boolean; amount: number; title: string; onClose: () => void; onSuccess: (method: string) => void }) {
  const [tab, setTab] = useState<"UPI" | "Card" | "Netbanking">("UPI");
  const [busy, setBusy] = useState(false);

  const pay = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      onSuccess(tab === "Netbanking" ? "Netbanking" : tab);
    }, 1500);
  };

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} width="max-w-md">
      <div className="-m-6 mb-4 rounded-t-3xl bg-[#0b2a4a] p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-sky-200">Razorpay · Test mode</p>
            <p className="mt-1 font-semibold">JK Sports &amp; Wellness</p>
            <p className="text-xs text-sky-200">{title}</p>
          </div>
          <p className="text-2xl font-bold">{inr(amount)}</p>
        </div>
      </div>
      <div className="mt-8 flex gap-2">
        {(["UPI", "Card", "Netbanking"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium ${tab === t ? "border-[#0b2a4a] bg-sky-50 text-[#0b2a4a]" : "border-stone-200 text-stone-600"}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {tab === "UPI" && (
          <>
            <label className="label">UPI ID</label>
            <input className="input" defaultValue="customer@okaxis" />
            <div className="flex gap-2 text-xs text-stone-500"><span className="rounded-full bg-stone-100 px-3 py-1">GPay</span><span className="rounded-full bg-stone-100 px-3 py-1">PhonePe</span><span className="rounded-full bg-stone-100 px-3 py-1">Paytm</span></div>
          </>
        )}
        {tab === "Card" && (
          <>
            <input className="input" defaultValue="4111 1111 1111 1111" aria-label="Card number" inputMode="numeric" autoComplete="cc-number" />
            <div className="grid grid-cols-2 gap-3"><input className="input" defaultValue="12 / 29" aria-label="Expiry month and year" autoComplete="cc-exp" /><input className="input" defaultValue="123" aria-label="CVV" inputMode="numeric" autoComplete="cc-csc" /></div>
          </>
        )}
        {tab === "Netbanking" && (
          <select className="input" defaultValue="SBI" aria-label="Select your bank">
            <option>SBI</option><option>HDFC Bank</option><option>ICICI Bank</option><option>Axis Bank</option>
          </select>
        )}
      </div>
      <button onClick={pay} disabled={busy} className="btn mt-6 w-full bg-[#0b2a4a] py-3.5 text-base text-white hover:bg-[#12395f]">
        {busy ? "Processing payment…" : `Pay ${inr(amount)}`}
      </button>
      {dataMode() === "demo" && (
        <p className="mt-3 text-center text-[0.7rem] text-stone-500">🔒 Demo checkout — no real payment is taken. In production, payment is verified server-side before confirming.</p>
      )}
    </Modal>
  );
}
