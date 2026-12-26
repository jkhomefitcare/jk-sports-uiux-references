/**
 * Data-mode switch: `demo` (explicit opt-in localStorage prototype store) vs
 * `http` (live API per 05-api-contracts.md) — the production default.
 *
 * The UI never imports the store or fetch directly — it goes through the
 * operations in `operations.ts`, which dispatch on this mode.
 *
 * Production safety: demo mode is ONLY entered when
 * NEXT_PUBLIC_DATA_MODE=demo is set explicitly. Unset/unknown values resolve
 * to http, so a missing env var can never silently serve mock/localStorage
 * data in production. In http mode no code path falls back to the demo
 * store, and localStorage is restricted to `jk-customer-phone` and
 * `jk-visitor-id`.
 */

export type DataMode = "demo" | "http";

export function dataMode(): DataMode {
  if (typeof window === "undefined") return "http";
  return process.env.NEXT_PUBLIC_DATA_MODE === "demo" ? "demo" : "http";
}
