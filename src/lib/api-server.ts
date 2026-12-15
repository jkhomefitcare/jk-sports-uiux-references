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

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

/** Contract status mapping for known error codes (thrown by server-store). */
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
};

export function unpackError(e: unknown) {
  const message = e instanceof Error ? e.message : "Unexpected error";
  const code = STATUS_BY_CODE[message] ? message : "internal_error";
  const status = STATUS_BY_CODE[message] ?? 500;
  // Never echo internal driver/stack details to clients.
  const safeMessage = code === "internal_error" ? "Something went wrong. Please try again." : message;
  return err(code, safeMessage, status);
}

/* ------------------------------------------------------------------ */
/* Simple in-memory rate limiting (per-process)                       */
/* ------------------------------------------------------------------ */

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;
const buckets = new Map<string, number[]>();

export function rateLimit(key: string, max = RATE_MAX, windowMs = RATE_WINDOW_MS): boolean {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    buckets.set(key, recent);
    return false;
  }
  recent.push(now);
  buckets.set(key, recent);
  return true;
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

/** Require a specific role. Returns the session or null. */
export async function requireApiRole(role: "owner" | "trainer"): Promise<ApiSession | null> {
  const s = await apiSession();
  return s?.role === role ? s : null;
}

/** Require any staff session (owner or trainer). Returns the session or null. */
export async function requireApiStaff(): Promise<ApiSession | null> {
  const s = await apiSession();
  return s && s.role !== "customer" ? s : null;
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
  return { session, response: null };
}
