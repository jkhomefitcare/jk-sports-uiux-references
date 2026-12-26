/**
 * Frontend API layer — barrel export.
 *
 * UI imports data ONLY from here (never the store or fetch directly):
 *   import { createBooking, getBookingsByPhone } from "@/lib/api";
 *
 * Switches between the demo store and the live HTTP API via
 * NEXT_PUBLIC_DATA_MODE (default "http"; demo only when explicitly set to "demo").
 */

export * from "./types";
export * from "./http";
export * from "./mode";
export * from "./operations";
export { useApi, useAdminData } from "./use-api";
export type { UseApiResult } from "./use-api";
