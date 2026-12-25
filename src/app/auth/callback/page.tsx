"use client";

import { useRouter } from "next/navigation";
import { HandleSSOCallback } from "@clerk/nextjs";

/**
 * OAuth (Google) callback — Clerk returns the user here after Google.
 * <HandleSSOCallback /> finishes the sign-in/sign-up (including any
 * Protect challenge) and calls one of the navigate handlers below.
 */
export default function AuthCallback() {
  const router = useRouter();

  return (
    <HandleSSOCallback
      navigateToApp={({ session, decorateUrl }) => {
        // Pending session task (e.g. forced MFA setup): do not navigate
        // into the app — Clerk handles the task flow itself.
        if (session?.currentTask) return;
        const url = decorateUrl("/auth/land");
        if (url.startsWith("http")) {
          window.location.href = url;
        } else {
          router.push(url);
        }
      }}
      // Needs another step (e.g. MFA / device trust) — our sign-in form handles it.
      navigateToSignIn={() => router.push("/sign-in")}
      // Needs more info to finish sign-up (rare with Google) — restart at sign-up.
      navigateToSignUp={() => router.push("/sign-up")}
    />
  );
}
