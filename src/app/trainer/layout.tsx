"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ReactNode, Suspense, useEffect } from "react";
import { AuthGate, LogoutButton } from "@/components/AuthGate";
import { dataMode, setActiveTrainer, useAdminData } from "@/lib/api";
import { TRAINERS } from "@/lib/data";
import { getTrainer } from "@/lib/store";
import { cn } from "@/lib/utils";
import { TrainerLangProvider, useTrainerLang, type TrainerLang } from "./lang";

function Sync() {
  const sp = useSearchParams();
  const s = useAdminData();
  const as = sp.get("as");
  useEffect(() => {
    if (as && s.ready && as !== s.activeTrainerId && getTrainer(as)) setActiveTrainer(as);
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
  const trainer = getTrainer(s.activeTrainerId) ?? TRAINERS[0];
  void trainer;

  const isActive = (href: string) =>
    href === "/trainer" ? path === "/trainer" : path.startsWith(href);

  return (
    <div className="min-h-screen bg-inverse-surface">
      <Suspense fallback={null}><Sync /></Suspense>
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-surface pb-24 shadow-xl">
        {/* language toggle */}
        <div className="flex items-center justify-end gap-1 px-5 pb-1 pt-2" suppressHydrationWarning>
          {LANG_OPTIONS.map((o) => (
            <button
              key={o.code}
              type="button"
              onClick={() => setLang(o.code)}
              aria-pressed={lang === o.code}
              className={cn(
                "rounded-full px-2.5 py-1 font-label-sm text-label-sm transition-colors",
                lang === o.code ? "bg-primary-container text-on-primary" : "border border-outline-variant text-on-surface-variant hover:bg-surface-container-low",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>

        {/* demo view-as bar (demo mode only) */}
        {dataMode() === "demo" && (
          <div className="bg-surface-container-low px-5 py-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-on-surface-variant">Demo · view as</span>
              <select
                className="flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 text-on-surface"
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

        <div className="flex-1">
          {s.ready ? (
            children
          ) : s.error ? (
            <div className="p-10 text-center">
              <p className="text-on-surface-variant">Couldn’t load your jobs.</p>
              <p className="mt-2 text-sm text-on-surface-variant">{s.error.message}</p>
              <button className="btn btn-primary mt-6" onClick={() => void s.refresh?.()}>
                {t("retry")}
              </button>
            </div>
          ) : (
            <p className="p-10 text-center text-on-surface-variant">{t("loading")}</p>
          )}
        </div>

        {/* earnings preview strip (above nav) */}
        <div className="pointer-events-none fixed bottom-16 left-1/2 z-30 w-full max-w-md -translate-x-1/2 px-4 pb-2">
          <div className="pointer-events-auto flex items-center justify-between rounded-lg bg-inverse-surface px-4 py-2.5 text-inverse-on-surface shadow-md">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-inverse-primary">payments</span>
              <span className="font-label-sm text-label-sm tabular-nums">Today&apos;s Earnings: <strong className="text-inverse-primary">—</strong></span>
            </div>
          </div>
        </div>

        {/* bottom nav */}
        <nav aria-label="Primary Navigation" className="fixed bottom-0 left-1/2 z-40 flex h-16 w-full max-w-md -translate-x-1/2 items-center justify-around bg-surface-container-lowest px-2 shadow-[0_-4px_16px_rgba(3,32,27,0.06)]">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn("flex flex-col items-center justify-center gap-0.5 rounded-lg px-3 py-1", isActive(tab.href) ? "font-semibold text-primary" : "text-on-surface-variant hover:text-primary")}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={isActive(tab.href) ? { fontVariationSettings: "'FILL' 1" } : undefined}
              >{tab.icon}</span>
              <span className="font-label-sm text-label-sm">{t(tab.labelKey)}</span>
            </Link>
          ))}
        </nav>
      </div>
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
