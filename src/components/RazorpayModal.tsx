"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "./ui";
import { inr } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: () => void) => void;
    };
  }
}

interface RazorpayModalProps {
  open: boolean;
  amount: number;
  title: string;
  orderId?: string | null;
  keyId?: string | null;
  prefill?: { name?: string; contact?: string };
  onClose: () => void;
  onSuccess: (payload: { paymentId: string; signature: string }) => void;
}

/**
 * Real Razorpay checkout modal. Loads checkout.js on demand, opens the inline
 * gateway with the server-created order, then reports the payment id +
 * signature back to the caller for verification. If no orderId is provided
 * (gateway not configured), falls back to an honest "pay at visit" panel.
 */
export default function RazorpayModal({
  open, amount, title, orderId, keyId, prefill, onClose, onSuccess,
}: RazorpayModalProps) {
  const scriptRef = useRef<HTMLScriptElement | null>(null);
  const [razorpayReady, setRazorpayReady] = useState(false);

  // Load checkout.js on demand when the modal opens with an order.
  useEffect(() => {
    if (!open) return;
    if (window.Razorpay || scriptRef.current) return;
    if (!orderId) return;

    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => setRazorpayReady(true);
    s.onerror = () => {
      console.error("Razorpay checkout.js failed to load");
      setRazorpayReady(false);
    };
    document.body.appendChild(s);
    scriptRef.current = s;
  }, [open, orderId]);

  // Instantiate and open the Razorpay gateway once the script is ready.
  useEffect(() => {
    if (!open || !orderId || !keyId || !window.Razorpay || !razorpayReady) return;

    const rzp = new window.Razorpay({
      key: keyId,
      // amount is taken from the server-created order_id; do not trust client-side amount.
      currency: "INR",
      name: "JK Home Fitcare",
      description: title,
      order_id: orderId,
      prefill: prefill ?? { name: "", contact: "" },
      theme: { color: "#0d5c4b" },
      handler: (res: { razorpay_payment_id?: string; razorpay_signature?: string }) => {
        if (res.razorpay_payment_id && res.razorpay_signature) {
          onSuccess({ paymentId: res.razorpay_payment_id, signature: res.razorpay_signature });
        } else {
          onClose();
        }
      },
      modal: {
        ondismiss: () => onClose(),
      },
    });

    rzp.open();
    return () => {
      try {
        rzp.on?.("modal.close", () => onClose());
      } catch {
        /* ignore */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, orderId, keyId, amount, razorpayReady, onSuccess, onClose, prefill, title]);

  if (!open) return null;

  // Fallback when the gateway isn't configured (no order id).
  if (!orderId) {
    return (
      <Modal open={open} onClose={onClose} width="max-w-md">
        <div className="-m-6 mb-4 rounded-t-3xl bg-[#0b2a4a] p-5 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-widest text-sky-200">Online payment</p>
              <p className="mt-1 font-semibold">JK Home Fitcare</p>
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
          <button onClick={() => onSuccess({ paymentId: "visit", signature: "" })} className="btn bg-[#0b2a4a] w-full py-3.5 text-base text-white hover:bg-[#12395f]">
            Confirm · pay at visit
          </button>
        </div>
      </Modal>
    );
  }

  // Real gateway is opening via checkout.js — render a minimal backdrop.
  return <div className="fixed inset-0 z-[80] bg-on-surface/30" aria-hidden="true" />;
}
