"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/services", label: "Services" },
  { href: "/care-team", label: "Care Team" },
  { href: "/events", label: "Events" },
  { href: "/store", label: "Store" },
  { href: "/about", label: "About" },
];

export default function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 w-full bg-surface">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-primary" />
          <span>JK Sports &amp; Wellness</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex xl:gap-8" aria-label="Main Navigation">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn("font-label-lg text-label-lg transition-colors duration-200",
                path.startsWith(l.href) ? "font-semibold text-primary" : "text-on-surface-variant hover:text-primary")}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a aria-label="Call JK Sports & Wellness" href="tel:+919876543200" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">call</span>
          </a>
          <a aria-label="Chat on WhatsApp" href="/contact" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">chat</span>
          </a>
          <Suspense fallback={null}>
            <Show when="signed-out">
              <Link href="/sign-in" className="hidden text-sm font-medium text-on-surface-variant hover:text-primary sm:block">Sign in</Link>
            </Show>
            <Show when="signed-in">
              <UserButton />
            </Show>
          </Suspense>
          <Link href="/book" className="inline-flex items-center justify-center rounded-full bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-all duration-200 hover:bg-primary active:scale-[0.98]">
            Book a session
          </Link>
          <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            <span className="material-symbols-outlined text-[22px]">{open ? "close" : "menu"}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-outline-variant bg-surface px-4 py-3 lg:hidden">
          {[...LINKS, { href: "/contact", label: "Contact" }].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container-low">
              {l.label}
            </Link>
          ))}
          <Show when="signed-out">
            <Link href="/sign-in" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container-low">Sign in</Link>
          </Show>
        </nav>
      )}
    </header>
  );
}
