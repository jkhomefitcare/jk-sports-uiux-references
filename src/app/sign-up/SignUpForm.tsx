"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSignUp } from "@clerk/nextjs";
import { toast } from "@/components/ui";

function clerkErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { longMessage?: unknown; message?: unknown };
    if (typeof e.longMessage === "string" && e.longMessage) return e.longMessage;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  return "Something went wrong. Please try again.";
}

export default function SignUpForm() {
  const router = useRouter();
  const { signUp, fetchStatus } = useSignUp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [continueMode, setContinueMode] = useState(false);
  const [contFirst, setContFirst] = useState("");
  const [contLast, setContLast] = useState("");
  const [contUsername, setContUsername] = useState("");

  const isBusy = busy || fetchStatus === "fetching";

  // Returning from Google SSO with missing fields (e.g. name required by
  // the instance) lands here: jump straight into the continue step.
  if (
    !verifying &&
    !continueMode &&
    signUp.status === "missing_requirements" &&
    signUp.missingFields.length > 0
  ) {
    setContinueMode(true);
  }

  const finalizeToLand = async () => {
    await signUp.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) return;
        const url = decorateUrl("/auth/land");
        if (url.startsWith("http")) {
          window.location.href = url;
        } else {
          router.push(url);
        }
      },
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    const firstName = parts[0] ?? "";
    const lastName = parts.slice(1).join(" ") || undefined;

    const { error } = await signUp.password({
      emailAddress: email.trim(),
      password,
      firstName,
      lastName,
      ...(username.trim() ? { username: username.trim() } : {}),
    });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }

    if (signUp.status === "complete") {
      await finalizeToLand();
      return;
    }

    if (signUp.missingFields.length > 0) {
      setContinueMode(true);
      toast("Almost there — a few more details needed");
      setBusy(false);
      return;
    }

    // Email needs verification before the account is created.
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) {
      toast(clerkErrorMessage(sent.error));
      setBusy(false);
      return;
    }
    setVerifying(true);
    toast("We sent a verification code to your email");
    setBusy(false);
  };

  const submitContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp.update({
      firstName: contFirst.trim() || undefined,
      lastName: contLast.trim() || undefined,
      username: contUsername.trim() || undefined,
    });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }
    if (signUp.status === "complete") {
      toast("Account created — welcome to JK Home Fitcare!");
      await finalizeToLand();
      return;
    }
    if (signUp.unverifiedFields.includes("email_address")) {
      const sent = await signUp.verifications.sendEmailCode();
      if (sent.error) {
        toast(clerkErrorMessage(sent.error));
        setBusy(false);
        return;
      }
      setContinueMode(false);
      setVerifying(true);
      toast("We sent a verification code to your email");
      setBusy(false);
      return;
    }
    toast("A few more details are still needed. Please check the fields.");
    setBusy(false);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }
    if (signUp.status === "complete") {
      toast("Account created — welcome to JK Home Fitcare!");
      await finalizeToLand();
      return;
    }
    toast("Verification incomplete. Check the code and try again.");
    setBusy(false);
  };

  const resendCode = async () => {
    setBusy(true);
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) toast(clerkErrorMessage(sent.error));
    else toast("A new code was sent.");
    setBusy(false);
  };

  const signUpWithGoogle = async () => {
    setBusy(true);
    const { error } = await signUp.sso({
      strategy: "oauth_google",
      redirectCallbackUrl: "/auth/callback",
      redirectUrl: "/auth/land",
    });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
    }
    // On success the browser leaves for Google — no state to update.
  };

  const inputCls =
    "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-16">
      <div className="card p-8">
        {verifying ? (
          <>
            <h1 className="font-display text-3xl font-semibold text-ink">Verify your email</h1>
            <p className="mt-1 text-sm text-ink-secondary/80">
              Enter the code we sent to {signUp.emailAddress ?? email.trim()} to finish creating your account.
            </p>
            <form onSubmit={submitCode} className="mt-6 space-y-4">
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-code">
                  Verification code
                </label>
                <input
                  id="signup-code"
                  className={inputCls}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  required
                />
              </div>
              <button className="btn btn-primary w-full py-3" disabled={isBusy || !code.trim()}>
                {busy ? "Creating…" : "Create account"}
              </button>
            </form>
            <div className="mt-4 flex items-center justify-between text-sm">
              <button type="button" className="text-primary font-medium hover:underline" onClick={resendCode} disabled={isBusy}>
                Resend code
              </button>
              <button
                type="button"
                className="text-on-surface-variant hover:underline"
                onClick={async () => {
                  await signUp.reset();
                  setVerifying(false);
                  setCode("");
                }}
              >
                Start over
              </button>
            </div>
          </>
        ) : continueMode ? (
          <>
            <h1 className="font-display text-3xl font-semibold text-ink">Almost there</h1>
            <p className="mt-1 text-sm text-ink-secondary/80">
              We just need a little more to finish your account.
            </p>
            <form onSubmit={submitContinue} className="mt-6 space-y-4">
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="cont-first">
                  First name
                </label>
                <input
                  id="cont-first"
                  className={inputCls}
                  type="text"
                  autoComplete="given-name"
                  value={contFirst}
                  onChange={(e) => setContFirst(e.target.value)}
                  placeholder="Ananya"
                />
              </div>
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="cont-last">
                  Last name
                </label>
                <input
                  id="cont-last"
                  className={inputCls}
                  type="text"
                  autoComplete="family-name"
                  value={contLast}
                  onChange={(e) => setContLast(e.target.value)}
                  placeholder="Patnaik"
                />
              </div>
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="cont-username">
                  Username
                </label>
                <input
                  id="cont-username"
                  className={inputCls}
                  type="text"
                  autoComplete="username"
                  value={contUsername}
                  onChange={(e) => setContUsername(e.target.value)}
                  placeholder="e.g. ananya.fit"
                />
              </div>
              <div id="clerk-captcha" />
              <button className="btn btn-primary w-full py-3" disabled={isBusy || (!contFirst.trim() && !contUsername.trim() && !contLast.trim())}>
                {busy ? "Finishing…" : "Continue"}
              </button>
            </form>
            <div className="mt-4 text-center text-sm">
              <button
                type="button"
                className="text-on-surface-variant hover:underline"
                onClick={async () => {
                  await signUp.reset();
                  setContinueMode(false);
                }}
              >
                Start over
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 className="font-display text-3xl font-semibold text-ink">Create account</h1>
            <p className="mt-1 text-sm text-ink-secondary/80">
              Join JK Home Fitcare as a customer. Book services and manage your profile.
            </p>

            <div className="mt-6 flex items-center justify-between w-full">
              <div className="w-full flex items-center justify-center">
                <button
                  onClick={signUpWithGoogle}
                  disabled={isBusy}
                  className="w-full py-3 rounded-lg border border-outline-variant bg-surface-container-lowest flex items-center justify-center gap-2 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[20px]">login</span>
                  Continue with Google
                </button>
              </div>
            </div>

            <div className="mt-6 relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-outline-variant"></div>
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-2 bg-surface-container-lowest text-on-surface-variant">Or continue with email</span>
              </div>
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-name">
                  Full name
                </label>
                <input
                  id="signup-name"
                  className={inputCls}
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Patnaik"
                  required
                />
              </div>
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-username">
                  Username
                </label>
                <input
                  id="signup-username"
                  className={inputCls}
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. ananya.fit"
                  required
                />
              </div>
              <div>
                <label className="block mb-1.5 font-label-lg text-label-lg text-on-surface" htmlFor="signup-email">
                  Email
                </label>
                <input
                  id="signup-email"
                  className={inputCls}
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
                  className={inputCls}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              {/* Required when legacy bot sign-up protection is enabled on the Clerk instance. */}
              <div id="clerk-captcha" />
              <button className="btn btn-primary w-full py-3" disabled={isBusy}>
                {busy ? "Creating…" : "Create account"}
              </button>
            </form>
          </>
        )}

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
