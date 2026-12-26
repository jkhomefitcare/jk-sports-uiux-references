"use client";

import { useLayoutEffect, useEffect, useRef, useState } from "react";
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
 * `initial` is always set explicitly so Framer Motion tracks the hidden
 * starting state. A 3s mount timeout guarantees content is never left
 * permanently invisible if the IntersectionObserver fails to fire.
 */
export default function Reveal({ children, className, delay = 0, y = 16 }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [alreadyVisible, setAlreadyVisible] = useState(false);
  const mounted = true;

  useLayoutEffect(() => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const isVisible = rect.top < window.innerHeight && rect.bottom > 0;
      if (isVisible) {
        setAlreadyVisible(true);
      }
    }
  }, []);

  // Fallback: force visibility if the observer never fires (prevents
  // content being stuck at opacity: 0 / translateY after hydration).
  useEffect(() => {
    if (mounted && !inView && !alreadyVisible) {
      const timer = setTimeout(() => setAlreadyVisible(true), 3000);
      return () => clearTimeout(timer);
    }
  }, [mounted, inView, alreadyVisible]);

  const shouldAnimate = inView || alreadyVisible;
  const hidden = { opacity: 0, y: reduce ? 0 : y };

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={hidden}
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
