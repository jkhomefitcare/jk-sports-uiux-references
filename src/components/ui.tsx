"use client";

import Link from "next/link";
import { ReactNode, useEffect, useRef, useState } from "react";
import { BStatus } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Shared dialog behavior: scroll lock, Escape, and focus trap. */
export function useDialogBehavior(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = ref.current;
    const prevFocus = document.activeElement as HTMLElement | null;
    el?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !el) return;
      const focusables = el.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      prevFocus?.focus();
    };
  }, [open, onClose, ref]);
}

export function toast(message: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("jk-toast", { detail: message }));
}

export function Toaster() {
  const [items, setItems] = useState<{ id: number; msg: string }[]>([]);
  useEffect(() => {
    const h = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, msg }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3200);
    };
    window.addEventListener("jk-toast", h);
    return () => window.removeEventListener("jk-toast", h);
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-5 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2">
      {items.map((i) => (
        <div key={i.id} className="fade-up pointer-events-auto rounded-lg bg-inverse-surface px-5 py-2.5 text-sm font-medium text-inverse-on-surface shadow-xl">
          {i.msg}
        </div>
      ))}
    </div>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold", light ? "bg-white text-primary" : "bg-primary text-white")}>JK</span>
      <span className="leading-tight">
        <span className={cn("font-display block text-[1.05rem] font-semibold", light ? "text-white" : "text-ink")}>JK Sports &amp; Wellness</span>
        <span className={cn("block text-[0.65rem] uppercase tracking-[0.18em]", light ? "text-surface-soft" : "text-ink-muted")}>Rourkela · Odisha</span>
      </span>
    </Link>
  );
}

export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(value) ? "#e0a526" : "#e5e1d6"}>
          <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z" />
        </svg>
      ))}
    </span>
  );
}

export function StarInput({ value, onChange, size = 30 }: { value: number; onChange: (n: number) => void; size?: number }) {
  return (
    <span className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" onClick={() => onChange(i)} aria-label={`${i} star`}>
          <svg width={size} height={size} viewBox="0 0 24 24" fill={i <= value ? "#e0a526" : "#e5e1d6"} className="transition-transform hover:scale-110">
            <path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21l1.2-6.9-5-4.9 6.9-1z" />
          </svg>
        </button>
      ))}
    </span>
  );
}

export const STATUS_META: Record<BStatus, { label: string; cls: string }> = {
  new: { label: "Awaiting confirmation", cls: "bg-tertiary-fixed text-on-tertiary-fixed" },
  confirmed: { label: "Confirmed", cls: "bg-primary-fixed text-on-primary-fixed-variant" },
  assigned: { label: "Trainer assigned", cls: "bg-primary-container text-on-primary" },
  arrived: { label: "OTP verified", cls: "bg-primary-fixed text-on-primary-fixed-variant" },
  in_service: { label: "In progress", cls: "bg-surface-container-high text-primary" },
  completed: { label: "Completed", cls: "bg-primary-container text-on-primary" },
  departed: { label: "Completed", cls: "bg-primary-container text-on-primary" },
  cancelled: { label: "Cancelled", cls: "bg-error-container text-on-error-container" },
};

export function StatusBadge({ status }: { status: BStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", m.cls)}>
      {status === "in_service" && <span className="live-dot" />}
      {m.label}
    </span>
  );
}

export function Drawer({ open, onClose, title, children, width = "max-w-xl" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string }) {
  const ref = useRef<HTMLElement>(null);
  useDialogBehavior(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70]">
      <div className="absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} />
      <aside ref={ref} tabIndex={-1} className={cn("slide-in absolute right-0 top-0 flex h-full w-full flex-col bg-surface-container-lowest shadow-2xl", width)}>
        <header className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h2 className="font-headline-md text-headline-md text-on-surface">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low" aria-label="Close">
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain p-6">{children}</div>
      </aside>
    </div>
  );
}

export function Modal({ open, onClose, children, width = "max-w-lg" }: { open: boolean; onClose: () => void; children: ReactNode; width?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogBehavior(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className={cn("fade-up relative max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl", width)}>{children}</div>
    </div>
  );
}

export function Avatar({ name, color, size = 40 }: { name: string; color: string; size?: number }) {
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("");
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ background: color, width: size, height: size, fontSize: size * 0.36 }}>
      {initials}
    </span>
  );
}

export function OtpBlock({ value, purpose = "arrival", note }: { value: string; purpose?: "arrival" | "completion"; note?: string }) {
  const arrival = purpose === "arrival";
  return (
    <div className={cn("rounded-2xl p-4", arrival ? "bg-terracotta-soft" : "bg-sky-100")}>
      <p className={cn("text-xs font-bold uppercase tracking-wider", arrival ? "text-terracotta" : "text-sky-800")}>
        {arrival ? "Arrival OTP" : "Completion OTP"}
      </p>
      <p className="font-mono text-3xl font-bold tracking-[0.3em] text-ink">{value}</p>
      <p className="text-xs text-ink-secondary">{note ?? (arrival ? "Share when the trainer arrives." : "Share again when the session ends.")}</p>
    </div>
  );
}

export function VerifiedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[0.68rem] font-semibold text-primary">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1l3 2.5 4-.2.9 3.9 3.4 2.2-1.5 3.7 1.5 3.7-3.4 2.2-.9 3.9-4-.2L12 23l-3-2.5-4 .2-.9-3.9L.7 14.6 2.2 11 .7 7.3l3.4-2.2L5 1.2l4 .2z" /><path d="M8 12l3 3 5-6" stroke="white" strokeWidth="2.4" fill="none" /></svg>
      ID verified
    </span>
  );
}

export function SectionTitle({ eyebrow, title, sub, center = false, as: Tag = "h2" }: { eyebrow?: string; title: string; sub?: string; center?: boolean; as?: "h1" | "h2" | "h3" }) {
  return (
    <div className={cn("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">{eyebrow}</p>}
      <Tag className="font-display text-3xl font-semibold text-ink sm:text-4xl">{title}</Tag>
      {sub && <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-secondary/80">{sub}</p>}
    </div>
  );
}

export function WhatsAppBubble({ children, time }: { children: ReactNode; time?: string }) {
  return (
    <div className="rounded-2xl rounded-tl-sm bg-[#dcf8c6] px-4 py-3 text-sm leading-relaxed text-[#1c2b1a] shadow-sm">
      {children}
      <div className="mt-1 text-right text-[0.65rem] text-[#5d7a56]">{time ?? "now"} ✓✓</div>
    </div>
  );
}
export function ConfirmDialog({ open, onClose, onConfirm, title = "Remove customer", content = "This will delete the customer and all their bookings. This action cannot be undone.", confirmLabel = "Remove customer", cancelLabel = "Cancel", busy = false }: { open: boolean; onClose: () => void; onConfirm: () => void; title?: string; content?: string; confirmLabel?: string; cancelLabel?: string; busy?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useDialogBehavior(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="fade-up relative max-h-[92vh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl max-w-lg">
        <header className="flex items-center justify-between border-b border-border bg-white px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
          <button onClick={onClose} className="rounded-full p-2 text-ink-secondary hover:bg-surface-soft" aria-label="Close">✕</button>
        </header>
        <div className="mt-4 px-6 pb-6">
          <p className="text-sm text-ink-secondary">{content}</p>
        </div>
        <div className="px-6 pt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost btn-sm" disabled={busy}>{cancelLabel}</button>
          <button type="button" onClick={onConfirm} className="inline-flex items-center gap-1.5 rounded-md bg-error text-white text-sm font-semibold min-h-[36px] px-3 py-1.5 hover:bg-a33a34 disabled:opacity-45 disabled:cursor-not-allowed" disabled={busy}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
