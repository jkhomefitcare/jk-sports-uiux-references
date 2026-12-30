"use client";

import { useEffect, useRef, useState } from "react";
import { getPublicPromos, type PublicPromo } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";
import { cn } from "@/lib/utils";

const POLL_MS = 60_000;

// Dismissals are session-memory only: production localStorage is restricted
// to jk-customer-phone / jk-visitor-id (no promo/demo persistence).
const dismissedSet = new Set<string>();

function dismissedIds(): string[] {
  return [...dismissedSet];
}

function rememberDismissed(id: string) {
  dismissedSet.add(id);
}

/**
 * Promo broadcast popup — "background service" for live deals.
 *
 * Polls /api/promos every 60s. When the owner has the broadcast ON and there
 * are active offers/coupons the visitor hasn't dismissed, a small, accessible
 * toast-style popup appears (announced politely, closable via button/Escape,
 * respects reduced motion). Once dismissed, that promo won't re-appear.
 */
export default function PromoPopup() {
  const [promos, setPromos] = useState<PublicPromo[]>([]);
  const [visible, setVisible] = useState(false);
  const [stale, setStale] = useState(false);
  const shownRef = useRef<string[]>([]);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const tick = async () => {
      try {
        const res = await getPublicPromos();
        if (!alive) return;
        if (!res.enabled) {
          setVisible(false);
          setPromos([]);
          return;
        }
        const fresh = res.promos.filter(
          (p) => !shownRef.current.includes(p.id) && !dismissedIds().includes(p.id) && p.title.trim(),
        );
        setPromos(res.promos);
        if (fresh.length > 0) {
          shownRef.current = [...shownRef.current, ...fresh.map((p) => p.id)];
          setVisible(true);
        } else {
          setVisible(false);
        }
      } catch {
        if (alive) setStale(true);
      }
    };

    // Defer the first poll until after the browser is idle so it doesn't
    // compete with the critical render path.
    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => {
          void tick();
          timer = setInterval(tick, POLL_MS);
        }, { timeout: 3000 })
      : setTimeout(() => {
          void tick();
          timer = setInterval(tick, POLL_MS);
        }, 100);
    return () => {
      alive = false;
      if (isIdleSupported && typeof handle === "number") {
        cancelIdleCallback(handle);
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      }
      if (timer) clearInterval(timer);
    };
  }, []);

  const close = () => {
    if (visible) {
      for (const p of promos) rememberDismissed(p.id);
      setVisible(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, promos]);

  if (!visible || promos.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Live deals"
      aria-live="polite"
      className="fixed inset-x-4 bottom-24 z-[80] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px]"
    >
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface shadow-2xl">
        <div className="flex items-center justify-between gap-3 bg-primary px-5 py-3 text-on-primary">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">campaign</span>
            <span className="font-label-lg text-label-lg">Live deals right now</span>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Dismiss deals"
            className="rounded-full p-1.5 transition-colors hover:bg-on-primary/15"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="divide-y divide-outline-variant">
          {promos.map((p) => (
            <a
              key={p.id}
              href={p.linkHref || "/book"}
              className="block p-4 transition-colors hover:bg-surface-container-low"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-fixed/50 text-secondary">
                  <span className="material-symbols-outlined text-[20px]">local_offer</span>
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-label-lg text-label-lg text-on-surface">{p.title}</p>
                    {p.discountLabel && (
                      <span className="rounded-full bg-tertiary-fixed px-2 py-0.5 font-label-sm text-label-sm text-on-tertiary-fixed">
                        {p.discountLabel}
                      </span>
                    )}
                  </div>
                  {p.subtitle && <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">{p.subtitle}</p>}
                  <p className={cn("mt-1.5 font-label-sm text-label-sm text-primary")}>
                    {p.couponCode ? `Use code ${p.couponCode}` : "Tap to view"} →
                  </p>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
