"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { resolveRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/services", label: "Services" },
  { href: "/care-team", label: "Care Team" },
  { href: "/events", label: "Events" },
  { href: "/store", label: "Store" },
  { href: "/about", label: "About" },
];

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function SiteNav() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<{ user: any; role: string | null } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const user = data.session?.user ?? null;
      const role = user ? resolveRole({ email: user.email, role: user.user_metadata?.role }) : null;
      setSession({ user, role });
      setLoaded(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, sess) => {
      const user = sess?.user ?? null;
      const role = user ? resolveRole({ email: user.email, role: user.user_metadata?.role }) : null;
      setSession({ user, role });
      setLoaded(true);

      if (event === "SIGNED_OUT") {
        if (path.startsWith("/admin") || path.startsWith("/trainer")) {
          router.push("/");
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, path, router]);

  // Sign out handler
  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setLoaded(true);
    router.push("/");
  };

  // Role-based dashboard link
  const dashboardLink =
    session?.role === "owner" ? "/admin" : session?.role === "trainer" ? "/trainer" : "/dashboard";

  const dashboardLabel =
    session?.role === "owner" ? "Owner CRM" : session?.role === "trainer" ? "Trainer App" : "Dashboard";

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
          {session?.user && (
            <Link href={dashboardLink} className="font-label-lg text-label-lg transition-colors duration-200 text-on-surface hover:text-primary">
              {dashboardLabel}
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-3">
          <a aria-label="Call JK Sports & Wellness" href="tel:+919876543200" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">call</span>
          </a>
          <a aria-label="Chat on WhatsApp" href="/contact" className="hidden h-10 w-10 items-center justify-center rounded-full bg-surface-container-low text-on-surface transition-colors duration-200 hover:text-primary lg:inline-flex">
            <span className="material-symbols-outlined text-[20px]">chat</span>
          </a>

          {!loaded ? (
            <span className="hidden text-sm font-medium text-on-surface-variant sm:block">…</span>
          ) : session?.user ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-container-low text-on-surface text-sm font-medium">
                <span className="material-symbols-outlined text-[16px]">person</span>
                {session.user.user_metadata?.full_name ?? session.user.email?.split("@")[0] ?? "You"}
              </div>
              <button
                onClick={signOut}
                className="hidden text-sm font-medium text-on-surface-variant hover:text-primary sm:block"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/sign-in" className="hidden text-sm font-medium text-on-surface-variant hover:text-primary sm:block">
              Sign in
            </Link>
          )}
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
          {session?.user ? (
            <>
              <Link href={dashboardLink} onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container-low">
                {dashboardLabel}
              </Link>
              <button onClick={signOut} className="block rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container-low">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/sign-in" onClick={() => setOpen(false)} className="block rounded-xl px-3 py-2.5 font-body-md text-body-md text-on-surface hover:bg-surface-container-low">
              Sign in
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
