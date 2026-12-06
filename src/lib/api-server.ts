/**
 * Shared helpers for API route handlers (app/api/**).
 * Error shape follows docs/05-api-contracts.md §10:
 *   { error: { code, message } }
 *
 * Auth: stateless signed session cookies (HMAC-SHA256). The server signs a
 * short-lived token with a server secret; no DB session rows are needed, so
 * sessions survive restarts and work across instances sharing the secret.
 */

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";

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
  return err(code, message, status);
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
/* Sessions: signed cookie token                                      */
/* ------------------------------------------------------------------ */

export interface SessionUser {
  role: "owner" | "trainer";
  name: string;
  trainerId?: string;
  photo?: string;
}

const COOKIE_NAME = "jk_session";
const SESSION_TTL = 7 * 24 * 3600 * 1000; // 7 days
const SESSION_SECRET = process.env.SESSION_SECRET ?? "jk-dev-secret-change-me";

const b64u = (buf: Buffer) => buf.toString("base64url");
const unb64u = (s: string) => Buffer.from(s, "base64url");

interface SessionPayload extends SessionUser {
  exp: number;
}

export function signSession(user: SessionUser): string {
  const payload: SessionPayload = { ...user, exp: Date.now() + SESSION_TTL };
  const body = b64u(Buffer.from(JSON.stringify(payload)));
  const sig = b64u(createHmac("sha256", SESSION_SECRET).update(body).digest());
  return `${body}.${sig}`;
}

export function readSession(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = b64u(createHmac("sha256", SESSION_SECRET).update(body).digest());
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return null;
  }
  try {
    const payload = JSON.parse(unb64u(body).toString("utf8")) as SessionPayload;
    if (!payload || typeof payload.exp !== "number" || payload.exp < Date.now()) return null;
    if (payload.role !== "owner" && payload.role !== "trainer") return null;
    return { role: payload.role, name: payload.name, trainerId: payload.trainerId, photo: payload.photo };
  } catch {
    return null;
  }
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return readSession(jar.get(COOKIE_NAME)?.value);
}

export async function requireOwner(): Promise<SessionUser | null> {
  const user = await currentUser();
  return user?.role === "owner" ? user : null;
}

/** Attach the session cookie to a response. */
export function withSession(response: NextResponse, user: SessionUser) {
  response.cookies.set(COOKIE_NAME, signSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL / 1000,
  });
  return response;
}

/** Clear the session cookie on a response. */
export function withoutSession(response: NextResponse) {
  response.cookies.delete(COOKIE_NAME);
  return response;
}

/* ------------------------------------------------------------------ */
/* Demo auth (kept for owner + trainer-pattern fallback)              */
/* ------------------------------------------------------------------ */

const OWNER_EMAIL = process.env.OWNER_EMAIL ?? "owner@jksportswellness.in";
const OWNER_PASSWORD = process.env.OWNER_PASSWORD ?? "owner1234";

export function loginUser(email: string, password: string): SessionUser | null {
  if (email.toLowerCase() === OWNER_EMAIL.toLowerCase() && password === OWNER_PASSWORD) {
    return { role: "owner", name: "Jay" };
  }
  // Trainer login (demo): any trainer email matches the trainer code pattern.
  const m = email.toLowerCase().match(/^trainer(.+)@/);
  if (m?.[1]) {
    return { role: "trainer", name: "Trainer", trainerId: `t${m[1]}` };
  }
  return null;
}

/**
 * Supabase-backed trainer login: matches an approved application by
 * email + (hashed) password.
 */
export async function loginUserFromDb(email: string, password: string): Promise<SessionUser | null> {
  try {
    const { findApprovedTrainerByEmail } = await import("@/db/repo");
    const app = await findApprovedTrainerByEmail(email, password);
    if (app) {
      return { role: "trainer", name: app.name, trainerId: app.code ?? undefined, photo: app.photo ?? undefined };
    }
  } catch {
    /* DB unavailable → fall through to demo rules */
  }
  return null;
}
