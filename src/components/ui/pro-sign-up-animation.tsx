"use client";

/**
 * ProSignUpAnimation — full-page animated sign-up (Clerk-backed), matching
 * ProSignInAnimation's portal shell/styles so /sign-in and /sign-up look
 * like one product. Logic lives in useSignUpFlow (password + username,
 * email-code verification, missing-requirements continuation, Google SSO
 * -> /auth/callback -> /auth/land).
 */

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSignUpFlow } from "./use-sign-up-flow";

const ringSizes = [300, 372, 452, 542, 644, 758, 884, 1000];

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <use href={`#floo-${name}`} />
    </svg>
  );
}

export function ProSignUpAnimation() {
  const portalRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const {
    mode, fullName, setFullName, username, setUsername, email, setEmail,
    password, setPassword, code, setCode, showPassword, setShowPassword,
    busy, isBusy, contFirst, setContFirst, contLast, setContLast,
    contUsername, setContUsername, heading, sub,
    submitSignUp, submitContinue, submitCode, resendCode, startOver, signUpWithGoogle,
  } = useSignUpFlow();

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

  return (
    <div ref={portalRef} className={`floo-signin ${hovering ? "is-hovering" : ""}`}>
      {/* SVG icon definitions */}
      <svg className="floo-defs" aria-hidden="true">
        <symbol id="floo-user" viewBox="0 0 24 24">
          <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </g>
        </symbol>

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
          <span>Already have an account?</span>
          <Link href="/sign-in">
            Sign in
            <Icon name="arrow" />
          </Link>
        </div>
      </header>

      {/* Sign-up form */}
      <main className="col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="mark rise" src="/favicon.svg" alt="JK Home Fitcare" width={56} height={56} />

        <h1 className="rise">{heading}</h1>
        <p className="sub rise">{sub}</p>

        {mode === "sign-up" && (
          <form onSubmit={submitSignUp} className="floo-form">
            <label className="field rise" htmlFor="floo-fullname">
              <Icon name="user" className="ic" />
              <input
                id="floo-fullname"
                type="text"
                autoComplete="name"
                placeholder="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>

            <label className="field rise" htmlFor="floo-username">
              <Icon name="user" className="ic" />
              <input
                id="floo-username"
                type="text"
                autoComplete="username"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </label>

            <label className="field rise" htmlFor="floo-signup-email">
              <Icon name="mail" className="ic" />
              <input
                id="floo-signup-email"
                type="email"
                autoComplete="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="field rise" htmlFor="floo-signup-password">
              <Icon name="lock" className="ic" />
              <input
                id="floo-signup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Password (15+ characters)"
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

            {/* Required when legacy bot sign-up protection is enabled on the Clerk instance. */}
            <div id="clerk-captcha" />

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Creating…" : "Create account"}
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
              onClick={signUpWithGoogle}
              disabled={isBusy}
            >
              <Icon name="google" />
              Continue with Google
            </button>
          </form>
        )}

        {mode === "verify" && (
          <form onSubmit={submitCode} className="floo-form">
            <label className="field rise" htmlFor="floo-signup-code">
              <Icon name="mail" className="ic" />
              <input
                id="floo-signup-code"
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
              {busy ? "Creating…" : "Create account"}
              <Icon name="arrow" />
            </button>

            <div className="alt-actions rise">
              <button type="button" onClick={resendCode} disabled={isBusy}>
                Resend code
              </button>
              <button type="button" onClick={startOver} disabled={isBusy}>
                Start over
              </button>
            </div>
          </form>
        )}

        {mode === "continue" && (
          <form onSubmit={submitContinue} className="floo-form">
            <label className="field rise" htmlFor="floo-cont-first">
              <Icon name="user" className="ic" />
              <input
                id="floo-cont-first"
                type="text"
                autoComplete="given-name"
                placeholder="First name"
                value={contFirst}
                onChange={(e) => setContFirst(e.target.value)}
              />
            </label>

            <label className="field rise" htmlFor="floo-cont-last">
              <Icon name="user" className="ic" />
              <input
                id="floo-cont-last"
                type="text"
                autoComplete="family-name"
                placeholder="Last name"
                value={contLast}
                onChange={(e) => setContLast(e.target.value)}
              />
            </label>

            <label className="field rise" htmlFor="floo-cont-username">
              <Icon name="user" className="ic" />
              <input
                id="floo-cont-username"
                type="text"
                autoComplete="username"
                placeholder="Username"
                value={contUsername}
                onChange={(e) => setContUsername(e.target.value)}
              />
            </label>

            <div id="clerk-captcha" />

            <button
              className="primary rise"
              type="submit"
              disabled={isBusy || (!contFirst.trim() && !contLast.trim() && !contUsername.trim())}
              onPointerEnter={() => setHovering(true)}
              onPointerLeave={() => setHovering(false)}
            >
              {busy ? "Finishing…" : "Continue"}
              <Icon name="arrow" />
            </button>

            <div className="alt-actions rise">
              <span />
              <button type="button" onClick={startOver} disabled={isBusy}>
                Start over
              </button>
            </div>
          </form>
        )}

        {mode === "sign-up" && (
          <p className="switch-line rise">
            Already have an account?{" "}
            <Link href="/sign-in">Sign in</Link>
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

export default ProSignUpAnimation;
