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
import { useUser } from "@clerk/nextjs";
import { dataMode } from "./mode";
import { resolveRole, roleFromPublicMetadata } from "@/lib/roles";
import { getAdminState, getTrainerState } from "./operations";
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

  // Keep the latest fetcher in a ref (updated in an effect, never during render).
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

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
  }, []);

  // Initial fetch (HTTP mode only) — deferred out of the synchronous effect
  // body so the loading state update doesn't cascade within the effect.
  useEffect(() => {
    if (dataMode() !== "http") return;
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, [run]);

  // Refetch when the caller-specified deps change.
  const depsKey = deps.map((d) => (typeof d === "object" ? JSON.stringify(d) : String(d))).join("|");
  const depsRef = useRef(depsKey);

  useEffect(() => {
    if (dataMode() !== "http") return;
    if (depsRef.current !== depsKey) {
      depsRef.current = depsKey;
      void run();
    }
  }, [run, depsKey]);

  // Refetch after any successful mutation (jk:data-changed), debounced.
  useEffect(() => {
    if (dataMode() !== "http") return;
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
  }, [run]);

  return { data, loading, error, refresh: run };
}

/**
 * useAdminData — reactive admin/trainer state.
 * Demo mode: the prototype store (cross-tab sync, seeded data).
 * HTTP mode: fetches /api/admin/state and exposes the same bundle shape.
 */
export function useAdminData(): AdminState & { ready: boolean; refresh?: () => Promise<void>; error: Error | null } {
  // Hooks must be called unconditionally (same order every render) — mount
  // both the demo subscription and the HTTP hook, then pick per mode.
  const demo = useDemo();
  // Role-aware endpoint pick: trainers go straight to the scoped bundle
  // (shared cache with the layout instance, no 403 round-trip, no demo
  // fallback flash). 401 redirects to /sign-in; 403 surfaces Unauthorized.
  const { user } = useUser();
  const roleRef = useRef<string | null>(null);
  useEffect(() => {
    roleRef.current = user
      ? resolveRole({
          email: user.primaryEmailAddress?.emailAddress,
          role: roleFromPublicMetadata(user.publicMetadata),
        })
      : null;
  }, [user]);
  const http = useApi<AdminState>(async () => {
    try {
      return roleRef.current === "trainer" ? await getTrainerState() : await getAdminState();
    } catch (e) {
      const status = (e as { status?: number })?.status;
      // 401 → signed out: send to sign-in (no demo fallback, no retry loop).
      if (status === 401 && typeof window !== "undefined") {
        window.location.assign("/sign-in");
      }
      // 403 → wrong role: surface as a scoped Unauthorized error state.
      // Never fall back to the trainer snapshot or demo data.
      throw e;
    }
  }, []);

  if (dataMode() === "demo") {
    // When a trainer is signed in, the trainer app should follow that
    // trainer (including onboarded trainers) rather than the store default.
    const session = typeof window !== "undefined" ? getSession() : null;
    if (session?.role === "trainer" && session.trainerId && getTrainer(session.trainerId)) {
      return { ...demo, activeTrainerId: session.trainerId, error: null };
    }
    return { ...demo, error: null };
  }

  return { ...(http.data ?? { ready: false, activeTrainerId: "", customers: [], bookings: [], complaints: [], registrations: [], orders: [], campaigns: [], activity: [], offTrainers: [], gallery: [], trainers: [], likes: [] }), refresh: http.refresh, error: http.error };
}
