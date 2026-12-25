/**
 * Shared helpers for API route handlers (app/api/**).
 * Error shape follows docs/05-api-contracts.md §10:
 *   { error: { code, message } }
 *
 * Auth: Clerk (email/password + Google OAuth). Roles come from Clerk
 * publicMetadata.role ("owner" | "trainer" | "customer"), with the
 * admin-email list as owner fallback (see lib/roles). Server-side routes
 * read the session via lib/auth-server getCurrentUser().
 */

import { NextResponse } from "next/server";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { getCurrentUser } from "@/lib/auth-server";

/* ------------------------------------------------------------------ */
/* Responses                                                          */
/* ------------------------------------------------------------------ */

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function err(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Max request body size (1 MB) — prevents large-payload DoS on API routes. */
const MAX_BODY_BYTES = 1_000_000;

export async function readJson(request: Request): Promise<unknown> {
  /* Check content-length header first (fast reject). */
  const cl = request.headers.get("content-length");
  if (cl && Number(cl) > MAX_BODY_BYTES) {
    return null;
  }
  /* Read as text to enforce an actual byte-size cap (content-length can be
   * missing or spoofed on chunked transfer-encoding). */
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Contract status mapping for known error codes. */
const STATUS_BY_CODE: Record<string, number> = {
  validation_error: 400,
  unauthorized: 401,
  not_found: 404,
  wrong_otp: 400,
  bad_status_transition: 400,
  trainer_unavailable: 409,
  coupon_invalid: 400,
  conflict: 409,
  rate_limited: 429,
  internal_error: 500,
  service_not_found: 404,
  mode_not_supported: 400,
};

/** Domain-error messages that map to human-readable safe messages. */
const SAFE_MESSAGE_BY_CODE: Record<string, string> = {
  service_not_found: "Service not found",
  mode_not_supported: "This mode isn't available for the selected service",
  not_found: "Not found",
  validation_error: "Invalid request",
  unauthorized: "Unauthorized",
  wrong_otp: "Wrong OTP",
  bad_status_transition: "This booking can't be moved to that status",
  trainer_unavailable: "Trainer is not available",
  coupon_invalid: "Invalid coupon code",
  conflict: "This booking is already in progress",
  rate_limited: "Too many requests — try again in a minute",
  internal_error: "Something went wrong. Please try again.",
};

export function unpackError(e: unknown) {
  const error = e instanceof Error ? e : new Error(String(e));
  // Prefer a machine-readable .code (Postgres errors carry .code like "23505");
  // fall back to the error message.
  const code = (error as { code?: string }).code ? String((error as { code?: string }).code) : error.message;
  const status = STATUS_BY_CODE[code] ?? 500;
  // Never echo internal driver/stack details to clients.
  const safeMessage = SAFE_MESSAGE_BY_CODE[code] ?? "Something went wrong. Please try again.";
  return err(code, safeMessage, status);
}

/**
 * Distributed rate limiting.
 *
 * Primary: Postgres-backed (rate_limit_buckets table) so limits survive
 * across Vercel Function invocations. Fallback: in-memory Map when Supabase
 * is unavailable or the table doesn't exist yet (e.g. before migration runs).
 */
import { getSupabase } from "@/lib/supabase";
import { rateLimitBuckets } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;

/* In-memory fallback buckets (per-process, reset on cold start). */
const buckets = new Map<string, number[]>();

export async function rateLimit(key: string, max = RATE_MAX, windowMs = RATE_WINDOW_MS): Promise<boolean> {
  const now = Date.now();
  const windowStart = new Date(now - (now % windowMs));

  /* --- Fast path: try Supabase (distributed) --- */
  try {
    const sb = getSupabase();
    const existing = await sb
      .from("rate_limit_buckets")
      .select("count, window_start")
      .eq("key", key)
      .maybeSingle();

    const row = existing.data;
    const sameWindow = row && new Date(row.window_start).getTime() === windowStart.getTime();
    const currentCount = sameWindow ? (row.count ?? 0) : 0;

    if (currentCount >= max) {
      return false;
    }

    /* Upsert: increment count, reset window_start if new window. */
    if (sameWindow) {
      await sb.from("rate_limit_buckets").update({ count: currentCount + 1, updated_at: new Date() }).eq("key", key);
    } else {
      await sb.from("rate_limit_buckets").upsert({
        key,
        window_start: windowStart.toISOString(),
        count: 1,
        updated_at: new Date(),
      }, { onConflict: "key" });
    }
    return true;
  } catch {
    /* --- Fallback: in-memory --- */
    const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      buckets.set(key, recent);
      return false;
    }
    recent.push(now);
    buckets.set(key, recent);
    return true;
  }
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "unknown";
}

/** Audit metadata for legal acceptances: client IP (first hop) + user-agent. */
export function requestAuditMeta(request: Request): { ip: string; userAgent: string } {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || request.headers.get("cf-connecting-ip") || "unknown";
  const userAgent = (request.headers.get("user-agent") ?? "unknown").slice(0, 512);
  return { ip, userAgent };
}

/* ------------------------------------------------------------------ */
/* Password hashing (scrypt, no external deps)                        */
/* ------------------------------------------------------------------ */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [salt, hash] = stored.split(":");
    if (!salt || !hash) return false;
    const candidate = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* Auth: Clerk session helpers                                        */
/* ------------------------------------------------------------------ */

export type ApiSession = {
  userId: string;
  email: string | null;
  role: "owner" | "trainer" | "customer";
};

/** Get the current Clerk session for API routes. Returns null when signed out. */
export async function apiSession(): Promise<ApiSession | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return { userId: user.id, email: user.email, role: user.role };
}

/**
 * True when a trainer session has not accepted the current Partner
 * Agreement version (server-side mirror of the /trainer UI gate, closing
 * direct-API bypass). Fail-open on lookup errors (demo/offline/no DB);
 * returns false for owners/customers and when no trainer row exists.
 */
export async function trainerAgreementBlocked(session: ApiSession | null): Promise<boolean> {
  if (!session || session.role !== "trainer") return false;
  try {
    const [{ getTrainerAgreementVersion }, { TRAINER_AGREEMENT_VERSION }] = await Promise.all([
      import("@/db/repo"),
      import("@/lib/legal"),
    ]);
    const version = await getTrainerAgreementVersion(session.userId, session.email);
    return version !== undefined && version !== TRAINER_AGREEMENT_VERSION;
  } catch {
    return false;
  }
}

/** Require a specific role. Returns the session or null. */
export async function requireApiRole(role: "owner" | "trainer"): Promise<ApiSession | null> {
  const s = await apiSession();
  if (!s || s.role !== role) return null;
  if (role === "trainer" && (await trainerAgreementBlocked(s))) return null;
  return s;
}

/** Require any staff session (owner or trainer). Returns the session or null. */
export async function requireApiStaff(): Promise<ApiSession | null> {
  const s = await apiSession();
  if (!s || s.role === "customer") return null;
  if (s.role === "trainer" && (await trainerAgreementBlocked(s))) return null;
  return s;
}

/**
 * Role gate with correct HTTP semantics: signed-out → 401 "unauthorized",
 * signed-in but wrong role → 403 "forbidden". (The old proxy enforced the
 * 403 half for /api/admin/*; route handlers now own both halves.)
 *
 * Usage:
 *   const gate = await requireRoleGate("owner"); // or "trainer" | "staff"
 *   if (gate.response) return gate.response;
 */
export async function requireRoleGate(
  required: "owner" | "trainer" | "staff",
  opts?: { skipAgreementGate?: boolean },
): Promise<{ session: ApiSession | null; response: NextResponse | null }> {
  let session: ApiSession | null;
  try {
    session = await apiSession();
  } catch (e) {
    // Clerk backend failure (e.g. wrong/missing CLERK_SECRET_KEY in the
    // deployment env) — surface a clean 500 instead of an unhandled throw,
    // which Next renders as an HTML error page the client can't parse.
    console.error("[requireRoleGate] Clerk session lookup failed", e);
    return {
      session: null,
      response: err("internal_error", "Authentication service unavailable. Please try again later.", 500),
    };
  }
  if (!session) {
    const message =
      required === "staff" ? "Login required" : `${required === "owner" ? "Owner" : "Trainer"} login required`;
    return { session: null, response: err("unauthorized", message, 401) };
  }
  const allowed = required === "staff" ? session.role !== "customer" : session.role === required;
  if (!allowed) {
    return { session, response: err("forbidden", "Forbidden", 403) };
  }
  if (required === "trainer" && !opts?.skipAgreementGate && (await trainerAgreementBlocked(session))) {
    return { session, response: err("agreement_required", "Please accept the current Trainer Partner Agreement to continue", 403) };
  }
  return { session, response: null };
}
