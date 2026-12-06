"use client";

export interface SessionUser {
  role: "owner" | "trainer";
  name: string;
  trainerId?: string;
  photo?: string;
}

const KEY = "jk_session";

export function getSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function setSession(user: SessionUser) {
  window.localStorage.setItem(KEY, JSON.stringify(user));
}

export function clearSession() {
  window.localStorage.removeItem(KEY);
}

/**
 * Look up an onboarded trainer application by email (used by the login page
 * to show rejection notices).
 */
export function getTrainerStatus(email: string): { status: "applied" | "approved" | "rejected"; notice?: string } | null {
  try {
    const raw = window.localStorage.getItem("jk-demo-v3");
    if (raw) {
      const state = JSON.parse(raw) as { trainers?: { email: string; status: string; notice?: string }[] };
      const t = state.trainers?.find((x) => x.email.toLowerCase() === email.toLowerCase());
      if (t && (t.status === "applied" || t.status === "approved" || t.status === "rejected")) {
        return { status: t.status, notice: t.notice };
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Demo login mirroring src/lib/api-server.ts:
 * owner@jksportswellness.in / owner1234 → owner
 * trainer<id>@anything → trainer
 * Onboarded trainers (registered via /join) sign in with their own email/password.
 */
export function demoLogin(email: string, password: string): SessionUser | null {
  if (email.toLowerCase() === "owner@jksportswellness.in" && password === "owner1234") {
    return { role: "owner", name: "Jay" };
  }
  // onboarded trainers first
  try {
    const raw = window.localStorage.getItem("jk-demo-v3");
    if (raw) {
      const state = JSON.parse(raw) as { trainers?: { email: string; password: string; id: string; name: string; photo?: string; status: string }[] };
      const t = state.trainers?.find(
        (x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password && x.status === "approved"
      );
      if (t) {
        return { role: "trainer", name: t.name, trainerId: t.id, photo: t.photo };
      }
    }
  } catch {
    /* ignore */
  }
  const m = email.toLowerCase().match(/^trainer(.+)@/);
  if (m?.[1]) {
    return { role: "trainer", name: "Trainer", trainerId: `t${m[1]}` };
  }
  return null;
}
