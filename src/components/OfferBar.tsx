"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePublicOffers } from "@/lib/public-offers";
import { cn } from "@/lib/utils";

interface OfferShape {
  id: string;
  title: string;
  subtitle?: string | null;
  style?: string;
  imageUrl?: string | null;
  couponCode?: string | null;
  discountPct?: string | number;
  discountFlatPaise?: number;
  linkHref?: string | null;
}

export default function OfferBar() {
  const [offer, setOffer] = useState<OfferShape | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => {
          usePublicOffers().then((offers) => {
            if (!alive) return;
            const bar = (Array.isArray(offers) ? offers : []).find(
              (o) => (o as OfferShape).style === "bar",
            );
            setOffer((bar as OfferShape) ?? null);
          });
        }, { timeout: 3000 })
      : setTimeout(() => {
          usePublicOffers().then((offers) => {
            if (!alive) return;
            const bar = (Array.isArray(offers) ? offers : []).find(
              (o) => (o as OfferShape).style === "bar",
            );
            setOffer((bar as OfferShape) ?? null);
          });
        }, 100);

    return () => {
      alive = false;
      if (isIdleSupported && typeof handle === "number") {
        cancelIdleCallback(handle);
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      }
    };
  }, []);

  if (!offer) return null;

  const discount = Number(offer.discountPct ?? 0);
  const flat = Number(offer.discountFlatPaise ?? 0);
  const label = flat > 0 ? `₹${flat / 100} off` : discount > 0 ? `${discount}% off` : "";

  const copy = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* ignore */ }
  };

  return (
    <div className="relative z-40 bg-primary-container text-on-primary">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-6 py-2 text-center">
        <p className="font-label-sm text-label-sm">
          {label && <strong className="mr-1 font-semibold">{label} ·</strong>}
          {offer.title}
          {offer.subtitle ? ` — ${offer.subtitle}` : ""}
        </p>
        {offer.couponCode && (
          <button
            onClick={copy}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border border-on-primary/30 bg-surface-container-lowest/15 px-3 py-0.5 font-label-sm text-label-sm transition-colors hover:bg-surface-container-lowest/25",
              copied && "bg-surface-container-lowest text-primary",
            )}
          >
            {copied ? (
              <>
                <span className="material-symbols-outlined text-[14px]">check</span> Copied!
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[14px]">content_copy</span> Code · {offer.couponCode}
              </>
            )}
          </button>
        )}
        {offer.linkHref && (
          <Link href={offer.linkHref} className="inline-flex items-center gap-0.5 font-label-sm text-label-sm underline underline-offset-4 hover:text-on-primary-fixed">
            Book now <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </Link>
        )}
      </div>
    </div>
  );
}
