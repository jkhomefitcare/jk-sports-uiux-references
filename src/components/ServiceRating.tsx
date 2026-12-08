"use client";

import { useEffect, useState } from "react";
import { getPublicReviews, type PublicReviews } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";
import { Stars } from "@/components/ui";

/**
 * Live per-service rating from real verified reviews. Renders nothing in demo
 * mode (no real data). When a service has no reviews yet, shows an honest
 * "new" label (or nothing in compact mode).
 */
export default function ServiceRating({
  slug,
  compact = false,
}: {
  slug?: string;
  compact?: boolean;
}) {
  const [data, setData] = useState<PublicReviews | null>(null);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    getPublicReviews()
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (dataMode() !== "http" || !slug) return null;

  const stat = data?.byService[slug];

  if (!stat || stat.count === 0) {
    if (compact) return null;
    return (
      <span className="font-label-sm text-label-sm text-on-surface-variant">New — be the first to review</span>
    );
  }

  if (compact) {
    return (
      <span className="inline-flex items-center gap-0.5 text-tertiary">
        <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
          star
        </span>{" "}
        {stat.avg}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <Stars value={stat.avg} size={15} />
      <b className="tabular-nums">{stat.avg}</b>
      <span className="text-on-surface-variant">
        ({stat.count} review{stat.count === 1 ? "" : "s"})
      </span>
    </span>
  );
}
