"use client";

import { useEffect, useState } from "react";
import { toggleLike, isLiked, likeCount, getVisitorId } from "@/lib/api";
import { cn } from "@/lib/utils";
import { IconHeart } from "@/components/icons";

export function LikeButton({ targetType, targetId, compact }: { targetType: "service" | "trainer"; targetId: string; compact?: boolean }) {
  const [liked, setLiked] = useState<boolean | null>(null);
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const visitorId = getVisitorId();

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;
    (async () => {
      const [l, c] = await Promise.all([isLiked({ visitorId, targetType, targetId }), likeCount({ targetType, targetId })]);
      if (!cancelled) {
        setLiked(l);
        setCount(c);
      }
    })();
    return () => { cancelled = true; };
  }, [visitorId, targetType, targetId]);

  const onClick = async () => {
    if (busy || liked === null) return;
    setBusy(true);
    const nextLiked = !liked;
    setLiked(nextLiked);
    setCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));
    try {
      await toggleLike({ visitorId, targetType, targetId });
    } catch {
      setLiked(!nextLiked);
      setCount((c) => (nextLiked ? Math.max(0, c - 1) : c + 1));
      toast("Could not update favorite");
    } finally {
      setBusy(false);
    }
  };

  const isActive = liked === true;
  const baseCls = cn(
    "inline-flex items-center gap-1.5 rounded-full border border-outline-variant px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
    isActive ? "bg-primary text-on-primary border-primary" : "bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low",
  );

  return (
    <button
      type="button"
      className={cn(baseCls, compact && "px-2.5 py-1")}
      onClick={onClick}
      disabled={busy || liked === null}
      aria-pressed={isActive}
      aria-label={isActive ? "Remove from favorites" : "Add to favorites"}
    >
      <IconHeart className={cn("h-4 w-4 shrink-0", isActive ? "text-on-primary" : "text-on-surface-variant")} />
      <span className="whitespace-nowrap tabular-nums">{count}</span>
    </button>
  );
}

function toast(message: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("jk-toast", { detail: message }));
}
