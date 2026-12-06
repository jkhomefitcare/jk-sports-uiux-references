/**
 * Data-mode switch: `demo` (current localStorage prototype store) vs `http`
 * (live API per 05-api-contracts.md).
 *
 * The UI never imports the store or fetch directly — it goes through the
 * operations in `operations.ts`, which dispatch on this mode. That lets every
 * page run today against the demo store and switch to the real backend with
 * one env change.
 */

export type DataMode = "demo" | "http";

export function dataMode(): DataMode {
  if (typeof window === "undefined") return "http";
  const m = process.env.NEXT_PUBLIC_DATA_MODE;
  if (m === "demo" || m === "http") return m;
  return "demo"; // default while backend is being built
}
