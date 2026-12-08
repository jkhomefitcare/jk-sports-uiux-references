"use client";

import { useEffect, useState } from "react";
import { getPublicReviews, type PublicReviews } from "@/lib/api";
import { dataMode } from "@/lib/api/mode";

/**
 * Stat band with real numbers (sessions delivered, verified professionals,
 * average rating) pulled from completed bookings + reviews. Instead of
 * hardcoded marketing numbers. In demo mode it falls back to neutral,
 * truthful placeholders (no invented claims).
 */
export default function RealStats() {
  const [stats, setStats] = useState<PublicReviews | null>(null);

  useEffect(() => {
    if (dataMode() !== "http") return;
    let alive = true;
    getPublicReviews()
      .then((d) => {
        if (alive) setStats(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const items = [
    [`${(stats?.sessionsDelivered ?? 0)}+`, "sessions delivered"],
    [`${(stats?.trainerCount ?? 0)}+`, "verified professionals"],
    [`${(stats?.overall.avg ?? 0)}★`, "average rating"],
    ["7 AM – 8 PM", "open daily"],
  ];

  return (
    <div className="grid grid-cols-2 gap-8 text-center lg:grid-cols-4 lg:text-left">
      {items.map(([n, l]) => (
        <div key={l}>
          <p className="font-display-xl-mobile text-display-xl-mobile tabular-nums text-on-primary md:font-display-xl md:text-display-xl">
            {n}
          </p>
          <p className="mt-1 font-body-md text-body-md text-on-primary-container">{l}</p>
        </div>
      ))}
    </div>
  );
}
