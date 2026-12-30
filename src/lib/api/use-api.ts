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

export interface UseApiOptions {
  /** When false, HTTP fetching is paused (e.g. while Clerk is loading). */
  enabled?: boolean;
  /** Optional background refresh interval for work queues that change when
   *  another user (owner) acts while this tab stays open. */
  pollMs?: number;
}

export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = [], options: UseApiOptions = {}): UseApiResult<T> {
  const enabled = options.enabled ?? true;
  const pollMs = options.pollMs;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const fetcherRef = useRef(fetcher);
  const hasDataRef = useRef(false);
  const lastRunRef = useRef(0);

  // Keep the latest fetcher in a ref (updated in an effect, never during render).
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const run = useCallback(async (background = false) => {
    const showLoading = !background && !hasDataRef.current;
    if (showLoading) setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      hasDataRef.current = true;
      lastRunRef.current = Date.now();
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Request failed"));
    } finally {
      lastRunRef.current = Date.now();
      if (showLoading) setLoading(false);
    }
  }, []);

  // Initial fetch (HTTP mode only) — deferred out of the synchronous effect
  // body so the loading state update doesn't cascade within the effect.
  useEffect(() => {
    if (!enabled || dataMode() !== "http") return;
    const t = setTimeout(() => void run(), 0);
    return () => clearTimeout(t);
  }, [enabled, run]);

  // Refetch when the caller-specified deps change (e.g. Clerk resolves the
  // signed-in role and the correct scoped endpoint becomes known).
  const depsKey = deps.map((d) => (typeof d === "object" ? JSON.stringify(d) : String(d))).join("|");
  const depsRef = useRef(depsKey);

  useEffect(() => {
    if (dataMode() !== "http") return;
    if (!enabled) {
      depsRef.current = depsKey;
      return;
    }
    if (depsRef.current !== depsKey) {
      depsRef.current = depsKey;
      void run(true);
    }
  }, [enabled, run, depsKey]);

  // Refetch after any successful mutation (jk:data-changed), debounced.
  useEffect(() => {
    if (!enabled || dataMode() !== "http") return;
    if (typeof window === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onDataChanged = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(true), 250);
    };
    window.addEventListener("jk:data-changed", onDataChanged);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("jk:data-changed", onDataChanged);
    };
  }, [enabled, run]);

  // Background polling + resume refresh. This is what lets an already-open
  // trainer tab discover a job the owner assigned from another device/tab.
  useEffect(() => {
    if (!enabled || !pollMs || dataMode() !== "http") return;
    if (typeof window === "undefined") return;

    const tick = () => {
      if (document.visibilityState === "hidden") return;
      void run(true);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRunRef.current > 10_000) {
        void run(true);
      }
    };
    const timer = setInterval(tick, pollMs);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [enabled, pollMs, run]);

  return { data, loading, error, refresh: () => run(false) };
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
  // Fetching stays disabled until Clerk has loaded, otherwise the first
  // render (user === null) would call the owner-only endpoint for a trainer
  // and pin a 403 in state instead of ever loading /api/trainer/state.
  const { user, isLoaded } = useUser();
  const role = user
    ? resolveRole({
        email: user.primaryEmailAddress?.emailAddress,
        role: roleFromPublicMetadata(user.publicMetadata),
      })
    : null;
  const roleScope = !isLoaded ? "loading" : role ?? "signed-out";
  const http = useApi<AdminState>(async () => {
    try {
      return roleScope === "trainer" ? await getTrainerState() : await getAdminState();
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
  }, [roleScope], { enabled: isLoaded, pollMs: 30_000 });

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
