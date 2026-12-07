/**
 * useApi — async data hook for pages that read lists/collections.
 *
 * Mirrors the demo store's reactive read for the live-API mode:
 *   const { data, loading, refresh } = useApi(() => getBookingsByPhone(phone), [phone]);
 *
 * In demo mode the underlying operations still read the localStorage store, so
 * behavior is unchanged; in http mode this becomes a real server fetch with
 * cache + refresh semantics.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { dataMode } from "./mode";
import { getAdminState } from "./operations";
import type { AdminState } from "./operations";
import { getSession } from "@/lib/auth";
import { getTrainer, useDemo } from "@/lib/store";

export interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Request failed"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void run();
  }, [run]);

  // Refetch after any successful mutation (jk:data-changed), debounced.
  useEffect(() => {
    if (typeof window === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onDataChanged = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 250);
    };
    window.addEventListener("jk:data-changed", onDataChanged);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("jk:data-changed", onDataChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);

  return { data, loading, error, refresh: run };
}

/**
 * useAdminData — reactive admin/trainer state.
 * Demo mode: the prototype store (cross-tab sync, seeded data).
 * HTTP mode: fetches /api/admin/state and exposes the same bundle shape.
 */
export function useAdminData(): AdminState & { ready: boolean; refresh?: () => Promise<void> } {
  if (dataMode() === "demo") {
    // The demo store is a React external store — subscribing here keeps all
    // admin/trainer pages reactive exactly as before, but routed through the
    // API layer's shape.
    const s = useDemo();
    // When a trainer is signed in, the trainer app should follow that
    // trainer (including onboarded trainers) rather than the store default.
    const session = typeof window !== "undefined" ? getSession() : null;
    if (session?.role === "trainer" && session.trainerId && getTrainer(session.trainerId)) {
      return { ...s, activeTrainerId: session.trainerId };
    }
    return s;
  }
  const { data, refresh } = useApi<AdminState>(() => getAdminState(), []);
  return { ...(data ?? { ready: false, activeTrainerId: "", customers: [], bookings: [], complaints: [], registrations: [], orders: [], campaigns: [], activity: [], offTrainers: [], gallery: [], trainers: [], likes: [] }), refresh };
}
