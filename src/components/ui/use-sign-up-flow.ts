"use client";

/**
 * Clerk sign-up flow (password + username, email-code verification,
 * missing-requirements continuation, Google SSO) extracted from
 * ProSignUpAnimation so the visual shell stays lean.
 * SSO/finalize targets: /auth/callback -> /auth/land.
 */

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSignUp, useAuth } from "@clerk/nextjs";
import { toast } from "@/components/ui";
import { linkGuestBookings } from "@/lib/api";

function clerkErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const e = error as { longMessage?: unknown; message?: unknown };
    if (typeof e.longMessage === "string" && e.longMessage) return e.longMessage;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  return "Something went wrong. Please try again.";
}

/** After a Clerk account is created, link any guest bookings made on this
 *  device (by guestId or email) to the new Clerk user so the dashboard
 *  shows their pre-sign-up sessions. */
async function linkGuestBookingsAfterSignUp(userId: string, email: string): Promise<void> {
  if (typeof window === "undefined") return;
  let guestId: string | null = null;
  try { guestId = window.localStorage.getItem("jk-guest-id"); } catch { /* ignore */ }
  try {
    const { linked } = await linkGuestBookings({ clerkUserId: userId, guestId, email });
    if (linked > 0) {
      toast(`Welcome! ${linked} session(s) from before your account are now linked.`);
    }
  } catch {
    // Linking is best-effort; the user can still track by phone on the dashboard.
  }
}

type Mode = "sign-up" | "verify" | "continue";

export function useSignUpFlow() {
  const router = useRouter();
  const { signUp, fetchStatus } = useSignUp();
  const { userId } = useAuth();
  const [mode, setMode] = useState<Mode>("sign-up");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [contFirst, setContFirst] = useState("");
  const [contLast, setContLast] = useState("");
  const [contUsername, setContUsername] = useState("");
  const isBusy = busy || fetchStatus === "fetching";

  // Returning from Google SSO with missing fields lands here: jump
  // straight into the continue step (render-adjust pattern).
  if (mode === "sign-up" && signUp.status === "missing_requirements" && signUp.missingFields.length > 0) {
    setMode("continue");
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

  const submitSignUp = async (e: FormEvent) => {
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
      if (userId) await linkGuestBookingsAfterSignUp(userId, signUp.emailAddress ?? email.trim());
      await finalizeToLand();
      return;
    }

    if (signUp.missingFields.length > 0) {
      setMode("continue");
      toast("Almost there — a few more details needed");
      setBusy(false);
      return;
    }

    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) {
      toast(clerkErrorMessage(sent.error));
      setBusy(false);
      return;
    }
    setMode("verify");
    toast("We sent a verification code to your email");
    setBusy(false);
  };

  const submitContinue = async (e: FormEvent) => {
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
      if (userId) await linkGuestBookingsAfterSignUp(userId, signUp.emailAddress ?? email.trim());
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
      setMode("verify");
      toast("We sent a verification code to your email");
      setBusy(false);
      return;
    }
    toast("A few more details are still needed. Please check the fields.");
    setBusy(false);
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp.verifications.verifyEmailCode({ code: code.trim() });
    if (error) {
      toast(clerkErrorMessage(error));
      setBusy(false);
      return;
    }
    if (signUp.status === "complete") {
      if (userId) await linkGuestBookingsAfterSignUp(userId, signUp.emailAddress ?? email.trim());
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

  const startOver = async () => {
    await signUp.reset();
    setMode("sign-up");
    setCode("");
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

  const heading =
    mode === "sign-up"
      ? "Create your account"
      : mode === "verify"
        ? "Verify your email"
        : "Almost there";
  const sub =
    mode === "sign-up"
      ? "Join JK Home Fitcare — book care in minutes."
      : mode === "verify"
        ? `Enter the code we sent to ${signUp.emailAddress ?? email.trim()} to finish creating your account.`
        : "We just need a little more to finish your account.";

  return {
    mode,
    fullName, setFullName,
    username, setUsername,
    email, setEmail,
    password, setPassword,
    code, setCode,
    showPassword, setShowPassword,
    busy, isBusy,
    contFirst, setContFirst,
    contLast, setContLast,
    contUsername, setContUsername,
    heading, sub,
    submitSignUp, submitContinue, submitCode, resendCode, startOver, signUpWithGoogle,
  };
}
