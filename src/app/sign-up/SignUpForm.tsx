"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import posthog from "posthog-js";
import { toast } from "@/components/ui";

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function SignUpForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role: "customer",
        },
      },
    });
    setBusy(false);
    if (error) {
      toast(error.message);
      return;
    }
    posthog.capture("user_signed_up", { method: "email_password" });
    toast("Account created — check your email to confirm");
    router.push("/sign-in");
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16">
      <div className="card p-8">
        <h1 className="font-display text-3xl font-semibold text-ink">Create account</h1>
        <p className="mt-1 text-sm text-ink-secondary/80">
          Join JK Sports & Wellness as a customer. Book services and manage your profile.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-name">
              Full name
            </label>
            <input
              id="signup-name"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ananya Patnaik"
              required
            />
          </div>
          <div>
            <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-email">
              Email
            </label>
            <input
              id="signup-email"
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
            <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-password">
              Password
            </label>
            <input
              id="signup-password"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
              type="password"
              autoComplete="new-password"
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
            {busy ? "Creating…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-on-surface-variant">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-primary font-medium hover:underline">
            Sign in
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
