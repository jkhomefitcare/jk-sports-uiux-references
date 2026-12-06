"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { demoLogin, getTrainerStatus, setSession } from "@/lib/auth";
import { dataMode } from "@/lib/api";
import { login as apiLogin } from "@/lib/api";
import { toast } from "@/components/ui";

function Inner() {
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [appNotice, setAppNotice] = useState<{ status: string; notice?: string } | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setAppNotice(null);
    // small delay to feel like a real request
    setTimeout(async () => {
      try {
        let user: ReturnType<typeof demoLogin>;
        if (dataMode() === "http") {
          // HTTP mode: hit the real auth API so the server session is set.
          const u = await apiLogin(email, password);
          user = { role: u.role, name: u.name, trainerId: u.trainerId, photo: u.photo };
          if (u.role === "trainer" && u.trainerId) {
            const st = getTrainerStatus(email);
            if (st && st.status !== "approved") {
              setAppNotice(st);
              setBusy(false);
              return;
            }
          }
        } else {
          const status = getTrainerStatus(email);
          if (status && status.status !== "approved") {
            setAppNotice(status);
            setBusy(false);
            return;
          }
          const demo = demoLogin(email, password);
          if (!demo) {
            setError(dataMode() === "demo" ? "Invalid credentials. Use owner@jksportswellness.in / owner1234, or trainer1@demo." : "Invalid email or password.");
            setBusy(false);
            return;
          }
          user = demo;
        }
        setSession(user);
        toast(`Welcome, ${user.name}`);
        router.push(next);
      } catch {
        setError(dataMode() === "demo" ? "Invalid credentials. Use owner@jksportswellness.in / owner1234, or trainer1@demo." : "Invalid email or password.");
        setBusy(false);
      }
    }, 400);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-3xl font-semibold text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-ink-secondary/80">
          {dataMode() === "demo" ? "Demo access — the Owner CRM and Trainer App are role-gated." : "Staff access — the Owner CRM and Trainer App are role-gated."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={dataMode() === "demo" ? "owner@jksportswellness.in" : "you@company.com"}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          {error && <p className="rounded-xl bg-error/10 p-3 text-sm text-error">{error}</p>}
          {appNotice && (
            <div className="rounded-xl border border-tertiary-fixed-dim bg-tertiary-fixed/20 p-4 text-sm">
              {appNotice.status === "rejected" ? (
                <>
                  <p className="mb-1 font-semibold text-tertiary">Application not approved</p>
                  <p className="text-tertiary">{appNotice.notice ?? "The owner declined your application. Contact the JK team for details."}</p>
                </>
              ) : (
                <>
                  <p className="mb-1 font-semibold text-primary">Application under review</p>
                  <p className="text-primary">Your application is still being reviewed by the owner. You&apos;ll be able to sign in once approved.</p>
                </>
              )}
            </div>
          )}
          <button className="btn btn-primary w-full py-3" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        {dataMode() === "demo" && (
          <div className="mt-5 rounded-2xl bg-surface-soft p-4 text-xs text-ink-secondary">
            <p className="mb-1 font-semibold text-ink">Demo credentials</p>
            <p>Owner: owner@jksportswellness.in / owner1234</p>
            <p>Trainer: trainer1@demo / any trainer</p>
          </div>
        )}
        <p className="mt-4 text-center text-sm">
          <Link href="/" className="text-primary hover:underline">← Back to site</Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-20 text-center text-sage-600">Loading…</div>}>
      <Inner />
    </Suspense>
  );
}
