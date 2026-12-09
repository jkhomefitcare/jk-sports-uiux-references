"use client";

import { useState } from "react";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";
import posthog from "posthog-js";
import { resolveRole } from "@/lib/roles";
import { toast } from "@/components/ui";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast(error.message);
      return;
    }
    toast("Signed in");
    const s = (await supabase.auth.getSession()).data.session;
    const role = resolveRole({ email: s?.user?.email, role: s?.user?.user_metadata?.role });
    posthog.capture("user_signed_in", { method: "email_password", role });
    const dest = role === "owner" ? "/admin" : role === "trainer" ? "/trainer" : "/dashboard";
    window.location.href = dest;
  };

  const signInWithGoogle = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setBusy(false);
    if (error) toast(error.message);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-3xl font-semibold text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-ink-secondary/80">
          Sign in to your JK Sports & Wellness account.
        </p>

        <div className="mt-6 flex items-center justify-between w-full">
          <div className="w-full flex items-center justify-center">
            <button
              onClick={signInWithGoogle}
              disabled={busy}
              className="w-full py-3 rounded-lg border border-outline-variant bg-surface-container-lowest flex items-center justify-center gap-2 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[20px]">login</span>
              Continue with Google
            </button>
          </div>
        </div>

        <div className="mt-6 relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-outline-variant"></span>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-2 bg-surface-container-lowest text-on-surface-variant">Or continue with email</span>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signin-email">
              Email
            </label>
            <input
              id="signin-email"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signin-password">
              Password
            </label>
            <input
              id="signin-password"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <button
            className="btn btn-primary w-full py-3"
            disabled={busy}
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          Don&apos;t have an account?{" "}
          <Link href="/sign-up" className="text-primary font-medium hover:underline">
            Create one
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-on-surface-variant">
          <Link href="/" className="text-primary hover:underline">
            ← Back to website
          </Link>
        </p>
      </div>
    </div>
  );
}
