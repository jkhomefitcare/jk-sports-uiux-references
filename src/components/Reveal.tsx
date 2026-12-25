"use client";

import { useRef } from "react";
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
 */
export default function Reveal({ children, className, delay = 0, y = 16 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
