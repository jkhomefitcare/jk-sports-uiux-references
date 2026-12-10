"use client";

/**
 * ProSignInAnimation — full-page animated sign-in (Clerk-backed).
 *
 * Visual shell adapted from the provided floo-signin snippet: orbiting
 * gradient rings + pointer parallax (disabled for reduced motion), JK
 * branding, and a real form wired to Clerk's `useSignIn` Future API:
 * email/password, device-trust/MFA email/phone/TOTP/backup codes,
 * forgot-password email-code reset, and Google SSO
 * (`signIn.sso()` → `/auth/callback` → `/auth/land`).
 *
 * Styles are the scoped `.floo-*` block appended in `src/app/globals.css`.
 * Mounted by `src/app/sign-in/page.tsx` only.
 */

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs";
import { toast } from "@/components/ui";

const ringSizes = [300, 372, 452, 542, 644, 758, 884, 1000];

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <use href={`#floo-${name}`} />
    </svg>
  );
}

function clerkErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { longMessage?: unknown; message?: unknown };
    if (typeof e.longMessage === "string" && e.longMessage) return e.longMessage;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  return "Something went wrong. Please try again.";
}

type Mode = "sign-in" | "verify" | "forgot" | "forgot-code";

export function ProSignInAnimation() {
  const router = useRouter();
  const { signIn, fetchStatus } = useSignIn();

  const portalRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);

  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifyStrategy, setVerifyStrategy] = useState<string>("email_code");
  const [resetCodeVerified, setResetCodeVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const isBusy = busy || fetchStatus === "fetching";

  /* Pointer parallax on the portal background (respects reduced motion). */
  useEffect(() => {
    const portal = portalRef.current;
    if (!portal) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    let frame = 0;
    let px = 0;
    let py = 0;
    let targetX = 0;
    let targetY = 0;

    const handlePointerMove = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth) * 2 - 1;
      targetY = (event.clientY / window.innerHeight) * 2 - 1;
    };

    const animate = () => {
      px += (targetX - px) * 0.05;
      py += (targetY - py) * 0.05;

      portal.style.setProperty("--tx", `${px * -14}px`);
      portal.style.setProperty("--ty", `${py * -10}px`);

      frame = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", handlePointerMove);
    frame = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const finalizeToLand = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        // Pending session task (e.g. forced MFA setup): let Clerk handle
        // it instead of navigating into the app with an incomplete session.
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

  /* ----------------------------- sign in ----------------------------- */

  const submitSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn.password({ identifier: email.trim(), password });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }

    if (signIn.status === "complete") {
      await finalizeToLand();
      return;
    }

    if (signIn.status === "needs_client_trust") {
      const factor = signIn.supportedSecondFactors.find((f) => f.strategy === "email_code");
      if (factor) {
        const sent = await signIn.mfa.sendEmailCode();
        if (!sent.error) {
          setVerifyStrategy("email_code");
          setMode("verify");
          toast("We sent a verification code to your email");
        } else {
          toast(clerkErrorMessage(sent.error));
        }
      } else {
        toast("Verification is required to sign in on this device.");
      }
      setBusy(false);
      return;
    }

    if (signIn.status === "needs_second_factor") {
      const preferred = ["email_code", "phone_code", "totp", "backup_code"];
      const factor = preferred
        .map((s) => signIn.supportedSecondFactors.find((f) => f.strategy === s))
        .find(Boolean);
      if (!factor) {
        toast("Additional verification is required, but no method is available for your account.");
        setBusy(false);
        return;
      }
      if (factor.strategy === "email_code") await signIn.mfa.sendEmailCode();
      if (factor.strategy === "phone_code") await signIn.mfa.sendPhoneCode();
      setVerifyStrategy(factor.strategy);
      setMode("verify");
      toast("Verification required — check your email/phone or authenticator app.");
      setBusy(false);
      return;
    }

    toast("Sign-in needs another step. Please try again.");
    setBusy(false);
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const trimmed = code.trim();

    let result: { error: unknown };
    if (verifyStrategy === "phone_code") {
      result = await signIn.mfa.verifyPhoneCode({ code: trimmed });
    } else if (verifyStrategy === "totp") {
      result = await signIn.mfa.verifyTOTP({ code: trimmed });
    } else if (verifyStrategy === "backup_code") {
      result = await signIn.mfa.verifyBackupCode({ code: trimmed });
    } else {
      result = await signIn.mfa.verifyEmailCode({ code: trimmed });
    }

    if (result.error) {
      toast(clerkErrorMessage(result.error));
      setBusy(false);
      return;
    }
    if (signIn.status === "complete") {
      await finalizeToLand();
      return;
    }
    toast("Verification incomplete. Please try again.");
    setBusy(false);
  };

  const resendCode = async () => {
    setBusy(true);
    const sent =
      verifyStrategy === "phone_code"
        ? await signIn.mfa.sendPhoneCode()
        : await signIn.mfa.sendEmailCode();
    if (sent.error) toast(clerkErrorMessage(sent.error));
    else toast("A new code was sent.");
    setBusy(false);
  };

  const startOver = async () => {
    await signIn.reset();
    setMode("sign-in");
    setCode("");
    setResetCodeVerified(false);
  };

  const signInWithGoogle = async () => {
    setBusy(true);
    const { error } = await signIn.sso({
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

  /* -------------------------- forgot password -------------------------- */

  const sendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    // Clerk v7: set the identifier on a fresh attempt first, then send
    // the reset code (sendCode itself takes no arguments).
    const created = await signIn.create({ identifier: email.trim() });
    if (created.error) {
      toast(clerkErrorMessage(created.error));
      setBusy(false);
      return;
    }
    const { error } = await signIn.resetPasswordEmailCode.sendCode();
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }
    setMode("forgot-code");
    toast("We sent a reset code to your email");
    setBusy(false);
  };

  const resendResetCode = async () => {
    setBusy(true);
    const { error } = await signIn.resetPasswordEmailCode.sendCode();
    if (error) toast(clerkErrorMessage(error));
    else toast("A new code was sent.");
    setBusy(false);
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    // Verify the code once; if setting the password is rejected (policy),
    // let the user retry the password without burning the code again.
    if (!resetCodeVerified) {
      const verified = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
      if (verified.error) {
        toast(clerkErrorMessage(verified.error));
        setBusy(false);
        return;
      }
      setResetCodeVerified(true);
    }
    const submitted = await signIn.resetPasswordEmailCode.submitPassword({
      password: newPassword,
    });
    if (submitted.error) {
      toast(clerkErrorMessage(submitted.error));
      setBusy(false);
      return;
    }
    if (signIn.status === "complete") {
      toast("Password updated — welcome back!");
      await finalizeToLand();
      return;
    }
    if (signIn.status === "needs_second_factor") {
      // MFA enabled on the account: finish via the shared verify step.
      const preferred = ["email_code", "phone_code", "totp", "backup_code"];
      const factor = preferred
        .map((s) => signIn.supportedSecondFactors.find((f) => f.strategy === s))
        .find(Boolean);
      if (!factor) {
        toast("Additional verification is required after reset, but no method is available.");
        setBusy(false);
        return;
      }
      if (factor.strategy === "email_code") await signIn.mfa.sendEmailCode();
      if (factor.strategy === "phone_code") await signIn.mfa.sendPhoneCode();
      setVerifyStrategy(factor.strategy);
      setMode("verify");
      toast("Password updated — one more verification step to finish.");
      setBusy(false);
      return;
    }
    toast("Password reset incomplete. Please try again.");
    setBusy(false);
  };

  const backToSignIn = async () => {
    await signIn.reset();
    setMode("sign-in");
    setCode("");
    setNewPassword("");
    setResetCodeVerified(false);
  };

  /* -------------------------------- UI -------------------------------- */

  const heading =
    mode === "sign-in"
      ? "Welcome back."
      : mode === "verify"
        ? "Verify it's you"
        : mode === "forgot"
          ? "Forgot password?"
          : "Reset your password";
  const sub =
    mode === "sign-in"
      ? "Your next chapter awaits."
      : mode === "verify"
        ? "Enter the code we sent you to finish signing in."
        : mode === "forgot"
          ? "Enter your account email and we'll send you a reset code."
          : "Enter the code from your email, then choose a new password.";

  return (
    <div ref={portalRef} className={`floo-signin ${hovering ? "is-hovering" : ""}`}>
      {/* SVG icon definitions */}
      <svg className="floo-defs" aria-hidden="true">
        <symbol id="floo-mail" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M10 20H14C17.7712 20 19.6569 20 20.8284 18.8284C22 17.6569 22 15.7712 22 12C22 8.22876 22 6.34315 20.8284 5.17157C19.6569 4 17.7712 4 14 4H10C6.22876 4 4.34315 4 3.17157 5.17157C2 6.34315 2 8.22876 2 12C2 15.7712 2 17.6569 3.17157 18.8284C4.34315 20 6.22876 20 10 20Z" />
            <path d="M6 8L8.1589 9.79908C9.99553 11.3296 10.9139 12.0949 12 12.0949C13.0861 12.0949 14.0045 11.3296 15.8411 9.79908L18 8" />
          </g>
        </symbol>

        <symbol id="floo-lock" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
            <path d="M8 22H16C18.8284 22 20.2426 22 21.1213 21.1213C22 20.2426 22 18.8284 22 16C22 13.1716 22 11.7574 21.1213 10.8787C20.2426 10 18.8284 10 16 10H8C5.17157 10 3.75736 10 2.87868 10.8787C2 11.7574 2 13.1716 2 16C2 18.8284 2 20.2426 2.87868 21.1213C3.75736 22 5.17157 22 8 22Z" />
            <path d="M12 14V18M6 10V8C6 4.68629 8.68629 2 12 2C15.3137 2 18 4.68629 18 8V10" />
          </g>
        </symbol>

        <symbol id="floo-eye" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
            <circle cx="12" cy="12" r="3" />
          </g>
        </symbol>

        <symbol id="floo-arrow" viewBox="0 0 24 24">
          <path
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M4 12H20M14 18L20 12L14 6"
          />
        </symbol>

        <symbol id="floo-google" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z" />
          <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1a5.9 5.9 0 0 1-5.5-4.1H3.1v2.7A10 10 0 0 0 12 22Z" />
          <path fill="#FBBC05" d="M6.5 13.9a6 6 0 0 1 0-3.8V7.4H3.1a10 10 0 0 0 0 9.2l3.4-2.7Z" />
          <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.8 9.8 0 0 0 3.1 7.4l3.4 2.7A5.9 5.9 0 0 1 12 6Z" />
        </symbol>
      </svg>

      {/* Background portal */}
      <div className="glow" aria-hidden="true" />

      <svg className="rings" viewBox="0 0 2000 2000" aria-hidden="true">
        <defs>
          <linearGradient
            id="floo-arc-gradient"
            gradientUnits="userSpaceOnUse"
            x1="300"
            y1="300"
            x2="1700"
            y2="1700"
          >
            <stop stopColor="#02EEFF" />
            <stop offset=".55" stopColor="#7FA0FF" />
            <stop offset="1" stopColor="#4B64BF" />
          </linearGradient>
        </defs>

        <circle className="wave" cx="1000" cy="1000" r="300" />
        <circle className="wave wave-b" cx="1000" cy="1000" r="300" />

        {ringSizes.map((radius, index) => {
          const length = 9 + (index % 3) * 5;

          return (
            <React.Fragment key={radius}>
              <circle className="base" cx="1000" cy="1000" r={radius} />
              <circle
                className={`arc ${index % 2 ? "reverse" : ""}`}
                cx="1000"
                cy="1000"
                r={radius}
                pathLength="100"
                strokeDasharray={`${length} ${100 - length}`}
                style={
                  {
                    "--duration": `${38 + index * 12}s`,
                    animationDelay: `${-index * 7.3}s`,
                  } as React.CSSProperties
                }
              />
            </React.Fragment>
          );
        })}
      </svg>

      {/* Header */}
      <header className="top">
        <Link className="brand" href="/" aria-label="JK Home Fitcare — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="" width={34} height={34} />
          <span>JK Home Fitcare</span>
        </Link>

        <div className="join">
          <span>New to JK Home Fitcare?</span>
          <Link href="/sign-up">
            Create account
            <Icon name="arrow" />
          </Link>
        </div>
      </header>

      {/* Sign-in form */}
      <main className="col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mark rise" src="/favicon.svg" alt="JK Home Fitcare" width={56} height={56} />

        <h1 className="rise">{heading}</h1>
        <p className="sub rise">{sub}</p>

        {mode === "sign-in" && (
          <form onSubmit={submitSignIn} className="floo-form">
            <label className="field rise" htmlFor="floo-email">
              <Icon name="mail" className="ic" />
              <input
                id="floo-email"
                type="text"
                autoComplete="username"
                placeholder="Email or username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="field rise" htmlFor="floo-password">
              <Icon name="lock" className="ic" />
              <input
                id="floo-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className={`eye ${showPassword ? "" : "is-off"}`}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                <Icon name="eye" />
              </button>
            </label>

            <button
              className="forgot rise"
              type="button"
              onClick={() => setMode("forgot")}
            >
              Forgot password?
            </button>

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Signing in…" : "Sign in"}
              <Icon name="arrow" />
            </button>

            <div className="or rise" aria-hidden="true">
              <i />
              or
              <i />
            </div>

            <button
              className="soc rise"
              type="button"
              onClick={signInWithGoogle}
              disabled={isBusy}
            >
              <Icon name="google" />
              Continue with Google
            </button>
          </form>
        )}

        {mode === "verify" && (
          <form onSubmit={submitCode} className="floo-form">
            <label className="field rise" htmlFor="floo-code">
              <Icon name="lock" className="ic" />
              <input
                id="floo-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Verification code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </label>

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy || !code.trim()}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Verifying…" : "Verify"}
              <Icon name="arrow" />
            </button>

            <div className="alt-actions rise">
              {verifyStrategy === "email_code" || verifyStrategy === "phone_code" ? (
                <button type="button" onClick={resendCode} disabled={isBusy}>
                  Resend code
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={startOver} disabled={isBusy}>
                Start over
              </button>
            </div>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={sendResetCode} className="floo-form">
            <label className="field rise" htmlFor="floo-reset-email">
              <Icon name="mail" className="ic" />
              <input
                id="floo-reset-email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Sending…" : "Send reset code"}
              <Icon name="arrow" />
            </button>

            <div className="alt-actions rise">
              <span />
              <button type="button" onClick={backToSignIn} disabled={isBusy}>
                Back to sign in
              </button>
            </div>
          </form>
        )}

        {mode === "forgot-code" && (
          <form onSubmit={submitReset} className="floo-form">
            <label className="field rise" htmlFor="floo-reset-code">
              <Icon name="mail" className="ic" />
              <input
                id="floo-reset-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Reset code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </label>

            <label className="field rise" htmlFor="floo-new-password">
              <Icon name="lock" className="ic" />
              <input
                id="floo-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="New password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className={`eye ${showPassword ? "" : "is-off"}`}
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                <Icon name="eye" />
              </button>
            </label>

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy || !code.trim() || !newPassword}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Resetting…" : "Reset password"}
              <Icon name="arrow" />
            </button>

            <div className="alt-actions rise">
              <button type="button" onClick={resendResetCode} disabled={isBusy}>
                Resend code
              </button>
              <button type="button" onClick={backToSignIn} disabled={isBusy}>
                Back to sign in
              </button>
            </div>
          </form>
        )}

        {mode === "sign-in" && (
          <p className="switch-line rise">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up">Create one</Link>
          </p>
        )}
      </main>

      {/* Footer */}
      <footer className="foot">
        <span>Care that comes to you — Rourkela</span>
        <nav>
          <Link href="/about">About</Link>
          <Link href="/services">Services</Link>
        </nav>
      </footer>
    </div>
  );
}

/** Snippet-compatible alias (the original demo imported `{ Component }`). */
export const Component = ProSignInAnimation;

export default ProSignInAnimation;
