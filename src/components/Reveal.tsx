"use client";

import { useLayoutEffect, useRef, useState } from "react";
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
 * No inline `opacity: 0` style is rendered, so SSR HTML never hides content.
 * For above-fold content, `useLayoutEffect` detects the viewport on mount
 * (before paint) so it's visible immediately with no flash. Below-fold
 * content starts hidden and animates in when scrolled into view.
 */
export default function Reveal({ children, className, delay = 0, y = 16 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [alreadyVisible, setAlreadyVisible] = useState(false);

  useLayoutEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (isVisible) {
        setAlreadyVisible(true);
      }
    }
  }, []);

  const shouldAnimate = inView || alreadyVisible;

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{
        opacity: shouldAnimate ? 1 : 0,
        y: shouldAnimate ? 0 : reduce ? 0 : y,
      }}
      animate={{
        opacity: shouldAnimate ? 1 : 0,
        y: shouldAnimate ? 0 : reduce ? 0 : y,
      }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
