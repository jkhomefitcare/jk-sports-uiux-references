"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePublicOffers } from "@/lib/public-offers";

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

export default function HeroOffer() {
  const [offer, setOffer] = useState<OfferShape | null>(null);

  useEffect(() => {
    let alive = true;
    // Defer the fetch until after the browser is idle so it doesn't block
    // the critical render path.
    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => {
          usePublicOffers().then((offers) => {
            if (!alive) return;
            const hero = (Array.isArray(offers) ? offers : []).find(
              (o) => (o as OfferShape).style === "hero",
            );
            setOffer((hero as OfferShape) ?? null);
          });
        }, { timeout: 3000 })
      : setTimeout(() => {
          usePublicOffers().then((offers) => {
            if (!alive) return;
            const hero = (Array.isArray(offers) ? offers : []).find(
              (o) => (o as OfferShape).style === "hero",
            );
            setOffer((hero as OfferShape) ?? null);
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

  return (
    <section className="mx-auto w-full max-w-7xl px-6 pb-4">
      <div className="relative overflow-hidden rounded-xl border border-outline-variant">
        <div className="absolute inset-0 bg-primary-container" />
        <div className="absolute inset-0 bg-inverse-surface/45" />
        <div className="relative z-10 flex flex-col items-start gap-3 p-8 md:p-12">
          <span className="rounded-full bg-tertiary-fixed px-3 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">
            {flat > 0 ? `₹${flat / 100} off` : discount > 0 ? `${discount}% off` : "Special offer"}
          </span>
          <h2 className="max-w-xl font-headline-lg-mobile text-headline-lg-mobile text-on-primary md:font-headline-lg md:text-headline-lg">{offer.title}</h2>
          {offer.subtitle && <p className="max-w-lg font-body-md text-body-md text-inverse-on-surface/90">{offer.subtitle}</p>}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={offer.linkHref ?? "/book"}
              className="inline-flex items-center gap-2 rounded-full bg-primary-container px-6 py-3 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
            >
              Book now <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
            {offer.couponCode && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-on-primary/30 bg-surface-container-lowest/15 px-4 py-2 font-label-lg text-label-lg text-inverse-on-surface">
                Code · <strong className="tabular-nums">{offer.couponCode}</strong>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
