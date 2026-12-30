"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Mounts children only after the browser is idle (requestIdleCallback) so
 * third-party analytics / telemetry never compete with the critical render.
 * Falls back to a 100ms setTimeout on browsers without requestIdleCallback.
 */
export function Defer({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const isIdleSupported = typeof requestIdleCallback === "function";
    const handle = isIdleSupported
      ? requestIdleCallback(() => setMounted(true), { timeout: 2000 })
      : setTimeout(() => setMounted(true), 100);
    return () => {
      if (isIdleSupported && typeof handle === "number") {
        cancelIdleCallback(handle);
      } else {
        clearTimeout(handle as ReturnType<typeof setTimeout>);
      }
    };
  }, []);

  if (!mounted) return null;
  return <>{children}</>;
}
