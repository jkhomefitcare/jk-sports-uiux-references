"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ReactNode, Suspense, useEffect, useRef, useState } from "react";
import { AuthGate, LogoutButton } from "@/components/AuthGate";
import { Avatar, toast } from "@/components/ui";
import { dataMode, setActiveTrainer, toggleTrainerOff, updateTrainerProfile, useAdminData, acceptTrainerAgreement } from "@/lib/api";
import { TRAINERS } from "@/lib/data";
import { getTrainer } from "@/lib/store";
import { cn, inr, ymd } from "@/lib/utils";
import TrainerAgreementContent from "@/components/legal/TrainerAgreementContent";
import { TRAINER_AGREEMENT_VERSION } from "@/lib/legal";
import { TrainerLangProvider, useTrainerLang, type TrainerLang } from "./lang";
import posthog from "posthog-js";

function Sync() {
  const sp = useSearchParams();
  const s = useAdminData();
  const as = sp.get("as");
  useEffect(() => {
    if (as && s.ready && as !== s.activeTrainerId && (getTrainer(as) || s.trainers.some((x) => x.id === as))) setActiveTrainer(as);
  }, [as, s.ready, s.activeTrainerId]);
  return null;
}

const TABS = [
  { href: "/trainer", labelKey: "today", icon: "today", fill: true },
  { href: "/trainer/jobs", labelKey: "jobs", icon: "work_outline", fill: false },
  { href: "/trainer/earnings", labelKey: "earnings", icon: "account_balance_wallet", fill: false },
  { href: "/trainer/profile", labelKey: "profile", icon: "person", fill: false },
];

const LANG_OPTIONS: { code: TrainerLang; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "od", label: "ଓଡ଼ିଆ" },
  { code: "hi", label: "हिन्दी" },
];

function TrainerShell({ children }: { children: ReactNode }) {
  const s = useAdminData();
  const path = usePathname();
  const { lang, setLang, t } = useTrainerLang();

  const prof = s.trainers.find((x) => x.id === s.activeTrainerId) ?? getTrainer(s.activeTrainerId);
  // Partner Agreement gate: block job execution until the current version is signed.
  const needsAgreement = !!prof && (prof as { agreementVersion?: string }).agreementVersion !== TRAINER_AGREEMENT_VERSION;
  const [agreeChecked, setAgreeChecked] = useState(false);
  const [agreeBusy, setAgreeBusy] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const pullStartRef = useRef<number | null>(null);
  const handleAcceptAgreement = async () => {
    setAgreeBusy(true);
    try {
      await acceptTrainerAgreement();
      try { if (process.env.NEXT_PUBLIC_POSTHOG_KEY) posthog.capture("trainer_agreement_accepted", { version: TRAINER_AGREEMENT_VERSION }); } catch { /* analytics optional */ }
      await s.refresh?.();
      toast("Agreement accepted — welcome back");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not record your acceptance — try again");
    } finally {
      setAgreeBusy(false);
    }
  };
  const pct = (prof as { commissionPct?: number } | undefined)?.commissionPct ?? 60;
  const isOff = prof?.offDuty ?? s.offTrainers.includes(s.activeTrainerId);
  const [available, setAvailable] = useState(true);
  const [prevOff, setPrevOff] = useState(isOff);
  if (isOff !== prevOff) { setPrevOff(isOff); setAvailable(!isOff); }

  const toggleAvail = async () => {
    const next = !available;
    setAvailable(next);
    try {
      if (dataMode() === "demo") await toggleTrainerOff(s.activeTrainerId);
      else await updateTrainerProfile(s.activeTrainerId, { offDuty: !next });
    } catch {
      setAvailable(!next);
      toast("Could not update availability — try again");
    }
  };

  const todayEarnings = s.bookings
    .filter((b) => b.trainerId === s.activeTrainerId && b.date === ymd(new Date()) && ["completed", "departed"].includes(b.status))
    .reduce((a, b) => a + Math.round((b.price - b.discount) * (pct / 100)), 0);
  const claimableCount = s.bookings.filter((b) => (b.status === "new" || b.status === "confirmed") && !b.trainerId).length;

  const isActive = (href: string) =>
    href === "/trainer" ? path === "/trainer" : path.startsWith(href);

  const onPullStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (window.scrollY > 0 || target.closest("[data-no-pull], aside, [role='dialog']")) {
      pullStartRef.current = null;
      return;
    }
    pullStartRef.current = e.touches[0]?.clientY ?? null;
  };
  const onPullMove = (e: React.TouchEvent) => {
    if (pullStartRef.current == null || pullRefreshing) return;
    const delta = (e.touches[0]?.clientY ?? pullStartRef.current) - pullStartRef.current;
    setPullDistance(delta > 0 ? Math.min(delta * 0.45, 72) : 0);
  };
  const onPullEnd = async () => {
    const shouldRefresh = pullDistance > 56;
    pullStartRef.current = null;
    setPullDistance(0);
    if (!shouldRefresh || pullRefreshing) return;
    setPullRefreshing(true);
    try {
      await s.refresh?.();
    } finally {
      setPullRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-container-low text-on-surface" onTouchStart={onPullStart} onTouchMove={onPullMove} onTouchEnd={() => void onPullEnd()}>
      <Suspense fallback={null}><Sync /></Suspense>
      {(pullDistance > 8 || pullRefreshing) && (
        <div aria-live="polite" className="pointer-events-none fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 py-2 font-label-sm text-label-sm text-on-surface shadow-lg" style={{ transform: `translate(-50%, ${pullRefreshing ? 0 : pullDistance * 0.25}px)` }}>
          <span className={`material-symbols-outlined text-[18px] text-primary ${pullRefreshing ? "animate-spin" : ""}`}>refresh</span>
          {pullRefreshing ? t("loading") : t("refresh")}
        </div>
      )}

      {/* Top navigation bar (all breakpoints; bottom tabs on mobile) */}
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/trainer" className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary">
              <span className="material-symbols-outlined">spa</span>
            </span>
            <span className="min-w-0">
              <span className="block truncate font-label-lg text-label-lg text-on-surface">JK Home Fitcare</span>
              <span className="block font-label-sm text-label-sm text-on-surface-variant">{t("today")} · Trainer App</span>
            </span>
          </Link>

          <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1.5 font-label-sm text-label-sm tabular-nums text-on-primary-fixed-variant lg:inline-flex">
            <span className="material-symbols-outlined text-[16px]">payments</span>
            {t("today")} {inr(todayEarnings)}
          </span>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              aria-pressed={available}
              onClick={() => void toggleAvail()}
              className={cn("flex min-h-11 items-center gap-2 rounded-full px-3.5 font-label-sm text-label-sm shadow-sm transition-all active:scale-95", available ? "bg-primary-container text-on-primary" : "bg-surface-container-high text-on-surface-variant")}
            >
              <span className={cn("h-2 w-2 rounded-full", available ? "animate-pulse bg-primary-fixed" : "bg-outline")} />
              <span className="hidden sm:inline">{available ? t("available") : t("offline")}</span>
              <span className="sm:hidden">{available ? "ON" : "OFF"}</span>
            </button>
            <div className="hidden items-center gap-1 sm:flex" suppressHydrationWarning>
              {LANG_OPTIONS.map((o) => (
                <button
                  key={o.code}
                  type="button"
                  onClick={() => setLang(o.code)}
                  aria-pressed={lang === o.code}
                  className={cn(
                    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 font-label-sm text-label-sm transition-colors",
                    lang === o.code ? "bg-primary-container text-on-primary" : "border border-outline-variant text-on-surface-variant hover:bg-surface-container-low",
                  )}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-full bg-surface-container-low py-1 pl-1 pr-2">
              <Avatar name={prof?.name ?? "Trainer"} color="#2f7563" size={32} />
              <span className="hidden min-w-0 xl:block">
                <span className="block truncate font-label-sm text-label-sm text-on-surface">{prof?.name ?? "Trainer"}</span>
                <span className="block font-label-sm text-label-sm text-on-surface-variant">{prof?.role ?? "Trainer"}</span>
              </span>
              <LogoutButton className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full p-2 text-on-surface-variant hover:bg-surface-container" aria-label="Sign out" />
            </div>
          </div>
        </div>

        {/* mobile language row */}
        <div className="flex items-center justify-end gap-1 px-4 pb-2 sm:hidden" suppressHydrationWarning>
          {LANG_OPTIONS.map((o) => (
            <button
              key={o.code}
              type="button"
              onClick={() => setLang(o.code)}
              aria-pressed={lang === o.code}
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-3 font-label-sm text-label-sm transition-colors",
                lang === o.code ? "bg-primary-container text-on-primary" : "border border-outline-variant text-on-surface-variant hover:bg-surface-container-low",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>

        <nav aria-label="Primary" className="hide-scroll mx-auto hidden max-w-[1400px] items-center gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:flex">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive(tab.href) ? "page" : undefined}
              className={cn("flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 font-label-sm text-label-sm transition-colors", isActive(tab.href) ? "bg-primary-fixed text-on-primary-fixed" : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface")}
            >
              <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>{t(tab.labelKey)}
              {tab.href === "/trainer/jobs" && claimableCount > 0 && (
                <span className="rounded-full bg-tertiary-fixed px-1.5 py-0.5 font-label-sm text-label-sm tabular-nums text-on-tertiary-fixed-variant">{claimableCount} new</span>
              )}
            </Link>
          ))}
        </nav>
      </header>

      {/* demo view-as bar (demo mode only) */}
      {dataMode() === "demo" && (
        <div className="bg-surface-container-low px-4 py-2 text-xs sm:px-6">
          <div className="mx-auto flex max-w-[1400px] items-center gap-2">
            <span className="text-on-surface-variant">Demo · view as</span>
            <select
              className="min-h-11 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 text-base text-on-surface"
              value={s.activeTrainerId}
              onChange={(e) => setActiveTrainer(e.target.value)}
            >
              {TRAINERS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              {s.trainers.filter((x) => x.status === "approved").map((x) => <option key={x.id} value={x.id}>{x.name} (onboarded)</option>)}
            </select>
            <LogoutButton className="rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 text-on-surface-variant hover:bg-surface-container" aria-label="Sign out" />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1400px] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:pb-10">
        {s.ready ? (
          <>
          {needsAgreement && (
          <div className="mx-auto mb-5 w-full max-w-2xl">
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm md:p-8">
              <span className="material-symbols-outlined text-[36px] text-primary">gavel</span>
              <h1 className="mt-2 font-headline-md text-headline-md text-on-surface">Review the updated agreement to work jobs</h1>
              <p className="mt-1 font-body-md text-body-md text-on-surface-variant">
                You can still see your assigned jobs below. Please review and digitally accept the current Trainer Partner Agreement ({TRAINER_AGREEMENT_VERSION}) before claiming or starting them.
                Your acceptance is recorded with your account, timestamp, IP address, and device details.
              </p>
              <div data-no-pull className="mt-5 max-h-80 overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-low p-5">
                <TrainerAgreementContent />
              </div>
              <label className="mt-4 flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={agreeChecked}
                  onChange={(e) => setAgreeChecked(e.target.checked)}
                  className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded border-outline-variant text-primary-container focus:ring-2 focus:ring-primary-container"
                />
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  I have read and agree to the Trainer Partner, Confidentiality &amp; Non-Circumvention Agreement ({TRAINER_AGREEMENT_VERSION}).
                </span>
              </label>
              <button
                type="button"
                disabled={!agreeChecked || agreeBusy}
                onClick={() => void handleAcceptAgreement()}
                className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-45"
              >
                <span className="material-symbols-outlined text-[20px]">how_to_reg</span>
                {agreeBusy ? "Recording…" : "Accept & continue"}
              </button>
            </div>
          </div>
          )}
          {children}
          </>
        ) : s.error ? (
          (s.error as { status?: number }).status === 403 ? (
            <div className="p-10 text-center">
              <span className="material-symbols-outlined text-[40px] text-surface-variant">lock</span>
              <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">Unauthorized</p>
              <p className="mt-1 text-sm text-on-surface-variant">This account doesn’t have trainer access. Sign in with a trainer account.</p>
            </div>
          ) : (
            <div className="p-10 text-center">
              <p className="text-on-surface-variant">Couldn’t load your jobs.</p>
              <p className="mt-2 text-sm text-on-surface-variant">{s.error.message}</p>
              <button className="btn btn-primary mt-6 min-h-11" onClick={() => void s.refresh?.()}>
                {t("retry")}
              </button>
            </div>
          )
        ) : (
          <div aria-busy="true" aria-label={t("loading")} className="space-y-4">
            <div className="h-8 w-44 animate-pulse rounded-lg bg-surface-container-high" />
            <div className="h-48 animate-pulse rounded-xl bg-surface-container-high" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-28 animate-pulse rounded-xl bg-surface-container-high" />
              <div className="h-28 animate-pulse rounded-xl bg-surface-container-high" />
            </div>
          </div>
        )}
      </main>

      {/* Mobile bottom tab bar */}
      <nav aria-label="Primary Navigation" className="trainer-tabbar fixed inset-x-0 bottom-0 z-40 flex min-h-16 items-center justify-around border-t border-outline-variant bg-surface-container-lowest px-2 shadow-[0_-4px_16px_rgba(3,32,27,0.06)] lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {TABS.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive(tab.href) ? "page" : undefined}
            className={cn("flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1", isActive(tab.href) ? "font-semibold text-primary" : "text-on-surface-variant hover:text-primary")}
          >
            <span className="relative">
              <span className="material-symbols-outlined text-[22px]" style={isActive(tab.href) ? { fontVariationSettings: "'FILL' 1" } : undefined}>{tab.icon}</span>
              {tab.href === "/trainer/jobs" && claimableCount > 0 && (
                <span className="absolute -right-2.5 -top-1 rounded-full bg-tertiary px-1 text-[10px] font-bold tabular-nums text-on-tertiary">{claimableCount}</span>
              )}
            </span>
            <span className="font-label-sm text-label-sm">{t(tab.labelKey)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default function TrainerLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate requiredRole="trainer">
      <TrainerLangProvider>
        <TrainerShell>{children}</TrainerShell>
      </TrainerLangProvider>
    </AuthGate>
  );
}
