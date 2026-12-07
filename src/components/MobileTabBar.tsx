"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/services", label: "Services", icon: "spa" },
  { href: "/book", label: "Book", icon: "add_circle", fab: true },
  { href: "/store", label: "Store", icon: "storefront" },
  { href: "/dashboard", label: "Account", icon: "person" },
];

/**
 * App-style bottom tab bar (mobile only). The active tab gets a spring-animated
 * pill that slides between positions (Apple-style: interruptible, slight
 * bounce only for this thrown gesture). A raised centre action hosts "Book".
 */
export default function MobileTabBar() {
  const path = usePathname();
  const reduce = useReducedMotion();

  const activeIdx = (() => {
    const i = TABS.findIndex((t) => (t.href === "/" ? path === "/" : path.startsWith(t.href)));
    return i === -1 ? 0 : i;
  })();

  const spring = reduce ? { duration: 0 } : { type: "spring", bounce: 0.25, duration: 0.45 } as const;

  return (
    <nav aria-label="Bottom navigation" className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <div
        className="material-tabbar border-t border-outline-variant/70"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex h-16 items-stretch px-1.5">
          {TABS.map((tab, i) => {
            const active = i === activeIdx;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5",
                  tab.fab && "self-stretch"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-1 rounded-xl bg-primary-fixed/70"
                    transition={spring}
                  />
                )}
                {tab.fab ? (
                  <span className="relative -top-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg shadow-primary/30">
                    <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      {tab.icon}
                    </span>
                  </span>
                ) : (
                  <span
                    className={cn("material-symbols-outlined relative text-[22px] transition-colors duration-200", active ? "text-primary" : "text-on-surface-variant")}
                    style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
                  >
                    {tab.icon}
                  </span>
                )}
                <span className={cn("relative font-label-sm text-label-sm transition-colors duration-200", active ? "font-semibold text-primary" : "text-on-surface-variant")}>
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
