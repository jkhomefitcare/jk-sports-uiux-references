"use client";

import { useLayoutEffect, useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in seconds (e.g. 0.06 per card index). */
  delay?: number;
  y?: number;
  /** When true, animates on mount (hero load entrance) instead of on scroll. */
  enter?: boolean;
}

/**
 * Reveal animation.
 *
 * Default (scroll): fades + rises content when it enters the viewport once.
 * Uses IntersectionObserver (passive — no scroll listeners) and animates only
 * transform/opacity. Respects reduced motion.
 *
 * `enter` mode (hero): animates on mount so the hero is alive on first paint,
 * rather than waiting for the user to scroll. Matches the taste standard:
 * "Every hero enters once on load (data-enter)".
 *
 * A 3s mount timeout guarantees content is never left permanently invisible
 * if the IntersectionObserver fails to fire.
 */
export default function Reveal({ children, className, delay = 0, y = 16, enter = false }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [alreadyVisible, setAlreadyVisible] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  // Scroll path: detect if already in view after hydration.
  useLayoutEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (isVisible) {
        setAlreadyVisible(true);
      }
    }
  }, []);

  // Fallback: force visibility if the observer never fires.
  useEffect(() => {
    if (!inView && !alreadyVisible && !hasEntered) {
      const timer = setTimeout(() => setAlreadyVisible(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [inView, alreadyVisible, hasEntered]);

  // Hero load entrance: mark entered on mount so the mount animation runs once.
  useEffect(() => {
    if (enter) {
      const timer = setTimeout(() => setHasEntered(true), 0);
      return () => clearTimeout(timer);
    }
  }, [enter]);

  const shouldShow = enter ? hasEntered : inView || alreadyVisible;
  const hidden = { opacity: 0, y: reduce ? 0 : y };

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={hidden}
      animate={{
        opacity: shouldShow ? 1 : 0,
        y: shouldShow ? 0 : reduce ? 0 : y,
      }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: shouldShow ? undefined : "opacity, transform" }}
    >
      {children}
    </motion.div>
  );
}
