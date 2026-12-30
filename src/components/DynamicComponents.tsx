"use client";

import dynamic from "next/dynamic";
import { Suspense, type ReactNode } from "react";

// Heavy components — dynamic import with Suspense so they don't block initial paint.
// SSR enabled (ssr: true default) so HTML ships on first paint; only the
// hydration + JS execution is deferred until after the critical render.

const Reveal = dynamic(() => import("@/components/Reveal").then((m) => m.default), {
  loading: () => null,
});
const ReviewsSection = dynamic(() => import("@/components/ReviewsSection").then((m) => m.default), {
  loading: () => null,
});
const ServiceRating = dynamic(() => import("@/components/ServiceRating").then((m) => m.default), {
  loading: () => null,
});
const TestimonialCarousel = dynamic(() => import("@/app/(site)/TestimonialCarousel").then((m) => m.default), {
  loading: () => null,
});
const HeroOffer = dynamic(() => import("@/components/HeroOffer").then((m) => m.default), {
  loading: () => null,
});

// Wrapper functions that provide the dynamic components with optional Suspense fallback
export function DynamicReveal({ children, ...props }: { children: ReactNode; [key: string]: unknown }) {
  return <Reveal {...props}>{children}</Reveal>;
}

export function DynamicReviewsSection({ fallback = null, ...props }: { fallback?: React.ReactNode; [key: string]: unknown }) {
  return (
    <Suspense fallback={fallback || null}>
      <ReviewsSection {...props} />
    </Suspense>
  );
}

export function DynamicServiceRating({ fallback = null, ...props }: { fallback?: React.ReactNode; [key: string]: unknown }) {
  return (
    <Suspense fallback={fallback || null}>
      <ServiceRating {...props} />
    </Suspense>
  );
}

export function DynamicTestimonialCarousel({ fallback = null, ...props }: { fallback?: React.ReactNode; [key: string]: unknown }) {
  return (
    <Suspense fallback={fallback || null}>
      <TestimonialCarousel {...props} />
    </Suspense>
  );
}

export function DynamicHeroOffer({ fallback = null, ...props }: { fallback?: React.ReactNode; [key: string]: unknown }) {
  return (
    <Suspense fallback={fallback || null}>
      <HeroOffer {...props} />
    </Suspense>
  );
}