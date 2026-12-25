"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Stagger delay in seconds (e.g. 0.06 per card index). */
  delay?: number;
  y?: number;
}

/**
 * Scroll-triggered reveal: fades + rises content when it enters the viewport
 * (once). Uses IntersectionObserver under the hood (passive — no scroll
 * listeners) and animates only transform/opacity. Respects reduced motion.
 *
 * Falls back to animating on mount for elements already in the viewport,
 * since IntersectionObserver doesn't always fire immediately on all browsers
 * (notably Chrome and mobile) for above-fold content.
 */
export default function Reveal({ children, className, delay = 0, y = 16 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // If already in viewport on mount (e.g. above-the-fold hero content),
    // animate immediately instead of waiting for IntersectionObserver,
    // which may not fire on all browsers for elements already in view.
    if (ref.current && !inView) {
      const rect = ref.current.getBoundingClientRect();
      const alreadyVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (alreadyVisible) {
        setMounted(true);
      }
    }
  }, []);

  const shouldAnimate = inView || mounted;

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      animate={shouldAnimate ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
