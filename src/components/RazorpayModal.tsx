"use client";

import { Modal } from "./ui";
import { inr } from "@/lib/utils";

export default function RazorpayModal({
  open, amount, title, onClose, onSuccess,
}: { open: boolean; amount: number; title: string; onClose: () => void; onSuccess: (method: string) => void }) {
  return (
    <Modal open={open} onClose={onClose} width="max-w-md">
      <div className="-m-6 mb-4 rounded-t-3xl bg-[#0b2a4a] p-5 text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-sky-200">Online payment</p>
            <p className="mt-1 font-semibold">JK Sports &amp; Wellness</p>
            <p className="text-xs text-sky-200">{title}</p>
          </div>
          <p className="text-2xl font-bold">{inr(amount)}</p>
        </div>
      </div>
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 text-sm text-on-surface-variant">
        <p className="font-semibold text-on-surface">Online payment isn&apos;t live yet.</p>
        <p className="mt-1.5">
          Your booking will be confirmed and this amount will be payable at the visit — cash or UPI on the spot.
          The owner will mark it paid after collection.
        </p>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button onClick={onClose} className="btn btn-ghost w-full py-3">Cancel</button>
        <button onClick={() => onSuccess("online")} className="btn bg-[#0b2a4a] w-full py-3.5 text-base text-white hover:bg-[#12395f]">
          Confirm · pay at visit
        </button>
      </div>
    </Modal>
  );
}
