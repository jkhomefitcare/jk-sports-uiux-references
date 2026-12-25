"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Hybrid exercise visual:
 *  - a small category icon chip (fast scanning in lists/pickers), and
 *  - a start->end illustration (mediaUrl) on the exercise card itself,
 *    with tap-to-enlarge where `expandable` is set.
 * Exercises without an illustration yet fall back to a large category icon
 * placeholder so the card layout never breaks.
 */

function IconPaths({ kind }: { kind: string }) {
  const common = "fill-none stroke-current stroke-[4.5] stroke-linecap-round stroke-linejoin-round";
  switch (kind) {
    case "pushup":
      return (
        <g className={common}>
          <circle cx="38" cy="12" r="4.5" fill="currentColor" stroke="none" />
          <polyline points="34,18 13,31 6,43" />
          <polyline points="32,20 34,35" />
        </g>
      );
    case "squat":
      return (
        <g className={common}>
          <circle cx="25" cy="7" r="4.5" fill="currentColor" stroke="none" />
          <polyline points="25,14 21,27 33,33 32,44" />
          <polyline points="24,17 37,24" />
        </g>
      );
    case "warmup":
      return (
        <g className={common}>
          <circle cx="32" cy="7" r="4.5" fill="currentColor" stroke="none" />
          <polyline points="28,14 20,27 28,34 27,44" />
          <polyline points="20,27 11,34" />
          <polyline points="26,17 32,24 26,30" />
        </g>
      );
    case "mobility":
      return (
        <g className={common}>
          <circle cx="24" cy="7" r="4.5" fill="currentColor" stroke="none" />
          <line x1="24" y1="13" x2="24" y2="27" />
          <polyline points="24,16 37,6" />
          <polyline points="24,16 13,26" />
          <polyline points="24,27 17,43" />
          <polyline points="24,27 31,43" />
        </g>
      );
    case "rehab":
      return (
        <g className={common}>
          <circle cx="19" cy="8" r="4.5" fill="currentColor" stroke="none" />
          <line x1="19" y1="14" x2="19" y2="28" />
          <polyline points="19,17 29,25" />
          <polyline points="19,28 13,43" />
          <polyline points="19,28 25,43" />
          <circle cx="37" cy="34" r="8" />
          <line x1="37" y1="29" x2="37" y2="39" />
          <line x1="32" y1="34" x2="42" y2="34" />
        </g>
      );
    case "breathing":
      return (
        <g className={common}>
          <circle cx="14" cy="14" r="6" />
          <path d="M 26 14 C 32 10, 38 18, 44 14" />
          <path d="M 24 24 C 31 20, 38 28, 45 24" />
          <path d="M 26 34 C 32 30, 38 38, 44 34" />
        </g>
      );
    case "cooldown":
      return (
        <g className={common}>
          <circle cx="18" cy="13" r="4.5" fill="currentColor" stroke="none" />
          <line x1="18" y1="19" x2="17" y2="32" />
          <polyline points="17,32 7,41" />
          <polyline points="17,32 27,41" />
          <path d="M 38 6 A 9 9 0 1 0 38 24 A 7 7 0 1 1 38 6 Z" fill="currentColor" stroke="none" />
        </g>
      );
    default:
      return (
        <g className={common}>
          <line x1="8" y1="24" x2="40" y2="24" />
          <line x1="13" y1="15" x2="13" y2="33" />
          <line x1="35" y1="15" x2="35" y2="33" />
          <line x1="19" y1="18" x2="19" y2="30" />
          <line x1="29" y1="18" x2="29" y2="30" />
        </g>
      );
  }
}

export function categoryIconKind(category?: string | null): string {
  const c = (category ?? "").toLowerCase();
  if (c.includes("push")) return "pushup";
  if (c.includes("squat") || c.includes("strength") || c.includes("weight")) return "squat";
  if (c.includes("warm")) return "warmup";
  if (c.includes("mobil") || c.includes("stretch") || c.includes("yoga")) return "mobility";
  if (c.includes("rehab") || c.includes("physio")) return "rehab";
  if (c.includes("breath")) return "breathing";
  if (c.includes("cool")) return "cooldown";
  return "default";
}

export function ExerciseCategoryIcon({ category, className }: { category?: string | null; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className ?? "h-5 w-5"} aria-hidden="true" focusable="false">
      <IconPaths kind={categoryIconKind(category)} />
    </svg>
  );
}

export function ExerciseCategoryChip({ category, className }: { category?: string | null; className?: string }) {
  if (!category) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-surface/90 px-2 py-0.5 font-label-sm text-label-sm text-primary shadow-sm ring-1 ring-outline-variant/50 backdrop-blur-sm",
        className,
      )}
    >
      <ExerciseCategoryIcon category={category} className="h-4 w-4" />
      {category}
    </span>
  );
}

export function ExerciseVisual({
  mediaUrl,
  category,
  name,
  subcategory,
  cues,
  expandable = false,
  className,
  imgClassName = "h-36",
}: {
  mediaUrl?: string | null;
  category?: string | null;
  name?: string;
  subcategory?: string | null;
  cues?: string | null;
  expandable?: boolean;
  className?: string;
  imgClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const alt = `${name ?? "Exercise"}${subcategory ? ` (${subcategory})` : ""} illustration — start and end poses`;

  if (!mediaUrl) {
    return (
      <div
        className={cn("relative flex flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant", imgClassName, className)}
        role="img"
        aria-label={alt}
      >
        <ExerciseCategoryIcon category={category} className="h-12 w-12 opacity-60" />
        <span className="px-2 text-center font-label-sm text-label-sm">{category ?? "Exercise"}</span>
        <span className="px-2 text-center font-body-xs text-body-xs opacity-70">Illustration coming soon</span>
      </div>
    );
  }

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={mediaUrl}
      alt={alt}
      loading="lazy"
      className={cn("w-full bg-surface-container-lowest object-contain", imgClassName)}
    />
  );

  return (
    <>
      <figure className={cn("relative overflow-hidden rounded-lg border border-outline-variant", className)}>
        {expandable ? (
          <button type="button" className="block w-full cursor-zoom-in" onClick={() => setOpen(true)} aria-label={`Enlarge ${name ?? "exercise"} illustration`}>
            {img}
          </button>
        ) : (
          img
        )}
        <ExerciseCategoryChip category={category} className="absolute left-2 top-2" />
        {expandable && (
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-surface/90 px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant shadow-sm">
            <span className="material-symbols-outlined text-[14px]">zoom_in</span>Tap to enlarge
          </span>
        )}
      </figure>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-on-surface/70 p-4 backdrop-blur-sm" onClick={() => setOpen(false)} role="dialog" aria-label={alt}>
          <div className="w-full max-w-2xl rounded-2xl bg-surface p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl} alt={alt} className="max-h-[70vh] w-full rounded-lg object-contain" />
            <div className="mt-3">
              <p className="font-label-lg text-label-lg text-on-surface">
                {name}
                {subcategory ? <span className="font-body-sm text-body-sm text-on-surface-variant"> · {subcategory}</span> : null}
              </p>
              {cues && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{cues}</p>}
              <p className="mt-1 font-body-xs text-body-xs text-on-surface-variant">Left: start pose · Right: end pose</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
