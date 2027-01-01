"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { BUSINESS, OWNER_PHONE } from "@/lib/data";
import { IconFacebook, IconInstagram } from "@/components/icons";
import { resolveRole, roleFromPublicMetadata } from "@/lib/roles";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/care-team", label: "Care Team" },
  { href: "/about#founder", label: "Founder" },
  { href: "/about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/store", label: "Store" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
];

export default function SiteNav() {
  const path = usePathname();
  const router = useRouter();
  const { user, isLoaded: loaded } = useUser();
  const { signOut: clerkSignOut } = useClerk();

  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const role = user
    ? resolveRole({ email, role: roleFromPublicMetadata(user.publicMetadata) })
    : null;
  const session = user ? { user, role } : null;

  useEffect(() => {
    if (loaded && !user && (path.startsWith("/admin") || path.startsWith("/trainer"))) {
      router.push("/");
    }
  }, [loaded, user, path, router]);

  // Sign out handler
  const signOut = async () => {
    await clerkSignOut();
    router.push("/");
  };

  // Role-based dashboard link
  const dashboardLink =
    session?.role === "owner" ? "/admin" : session?.role === "trainer" ? "/trainer" : "/dashboard";

  const dashboardLabel =
    session?.role === "owner" ? "Owner CRM" : session?.role === "trainer" ? "Trainer App" : "Dashboard";

  return (
    <header className="sticky top-0 z-50 w-full bg-surface">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4 md:py-6">
        <Link href="/" className="flex flex-col items-start gap-0.5 pr-6 md:pr-8">
          <Image
            src="/logo.jpg"
            alt="JK Home Fitcare logo"
            className="h-8 w-auto shrink-0 rounded-lg"
            width={32}
            height={32}
            priority
            fill={false}
          />
          <span className="font-headline-sm text-headline-sm font-bold tracking-tight text-on-surface">JK Home Fitcare</span>
          <p className="text-[10px] font-label-sm text-on-surface-variant uppercase tracking-wider">{BUSINESS.tagline}</p>
        </Link>
        <nav className="hidden items-center gap-8 md:flex xl:gap-10" aria-label="Main Navigation">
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
          {session?.user && (
            <Link href={dashboardLink} className="font-label-lg text-label-lg transition-colors duration-200 text-on-surface hover:text-primary">
              {dashboardLabel}
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-4">
          <a aria-label="Call JK Home Fitcare" href="tel:+919776414450" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">call</span>
          </a>
          <a aria-label="Chat on WhatsApp" href={`https://wa.me/${OWNER_PHONE}`} target="_blank" rel="noreferrer" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">chat</span>
          </a>
          <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer" aria-label="JK Home Fitcare on Instagram" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <IconInstagram />
          </a>
          <a href={BUSINESS.facebook} target="_blank" rel="noopener noreferrer" aria-label="JK Home Fitcare on Facebook" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <IconFacebook />
          </a>

          {!loaded ? (
            <span className="hidden text-sm font-medium text-on-surface-variant sm:block">…</span>
          ) : session?.user ? (
            <>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-sm font-medium">
                <span className="material-symbols-outlined text-[16px]">person</span>
                {session.user.fullName ?? email?.split("@")[0] ?? "You"}
              </div>
              <button
                onClick={async () => {
                  await signOut();
                  router.push("/");
                }}
                className="text-sm font-medium text-on-surface-variant hover:text-primary"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/sign-in" className="hidden text-sm font-medium text-on-surface-variant hover:text-primary sm:block">
              Sign in
            </Link>
          )}
          <ArrowFillButton btnText="Book a session" href="/book" size="sm" ml-2 />
        </div>
      </div>
    </header>
  );
}
