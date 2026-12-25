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
 * Above-fold content (already in viewport on mount) animates immediately
 * instead of waiting for IntersectionObserver, which doesn't always fire
 * reliably on Chrome/mobile for elements already in view.
 */
export default function Reveal({ children, className, delay = 0, y = 16 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [alreadyVisible, setAlreadyVisible] = useState(false);

  useEffect(() => {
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
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: reduce ? 0 : y }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
