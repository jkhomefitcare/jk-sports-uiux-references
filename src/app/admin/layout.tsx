"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ReactNode, Suspense } from "react";
import { Avatar } from "@/components/ui";
import { AuthGate, LogoutButton } from "@/components/AuthGate";
import { useAdminData } from "@/lib/api";
import { cn } from "@/lib/utils";

function GlobalSearch() {
  const sp = useSearchParams();
  const q = sp.get("q") ?? "";
  return (
    <div className="relative">
      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
      <input
        className="w-full rounded-lg border border-outline-variant bg-surface-container-low py-2 pl-10 pr-3 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
        placeholder="Search bookings, customers…"
        aria-label="Search bookings and customers"
        defaultValue={q}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            const v = (e.target as HTMLInputElement).value.trim();
            window.location.href = v ? `/admin/bookings?q=${encodeURIComponent(v)}` : "/admin/bookings";
          }
        }}
      />
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const s = useAdminData();

  const newCount = s.bookings.filter((b) => b.status === "new").length;
  const liveCount = s.bookings.filter((b) => ["arrived", "in_service", "completed"].includes(b.status)).length;
  const inServiceCount = s.bookings.filter((b) => b.status === "in_service").length;
  const openComplaints = s.complaints.filter((c) => c.status !== "resolved" && c.status !== "closed").length;
  const newOrders = s.orders.filter((o) => o.status === "new").length;

  const NAV: { href: string; label: string; icon: string; badge?: number; errorBadge?: boolean }[] = [
    { href: "/admin", label: "Overview", icon: "dashboard" },
    { href: "/admin/sessions", label: "Live Sessions", icon: "sensors", badge: inServiceCount },
    { href: "/admin/bookings", label: "Bookings", icon: "event_note", badge: newCount },
    { href: "/admin/live", label: "Schedule", icon: "calendar_month", badge: liveCount },
    { href: "/admin/customers", label: "Customers", icon: "person" },
    { href: "/admin/trainers", label: "Trainers", icon: "groups" },
    { href: "/admin/workouts", label: "Workouts", icon: "fitness_center" },
    { href: "/admin/workout-plans", label: "Plan Templates", icon: "assignment" },
    { href: "/admin/feedback", label: "Complaints", icon: "report_problem", badge: openComplaints, errorBadge: true },
    { href: "/admin/events", label: "Events", icon: "celebration" },
    { href: "/admin/gallery", label: "Gallery", icon: "photo_library" },
    { href: "/admin/services", label: "Services & Prices", icon: "attractions" },
    { href: "/admin/offers", label: "Offers & Banners", icon: "local_offer" },
    { href: "/admin/news", label: "News & Blog", icon: "newspaper" },
    { href: "/admin/store", label: "Store", icon: "storefront", badge: newOrders },
    { href: "/admin/marketing", label: "Campaigns", icon: "campaign" },
    { href: "/admin/whatsapp", label: "WhatsApp", icon: "chat_bubble" },
    { href: "/admin/whatsapp-reports", label: "Session Reports", icon: "receipt_long" },
    { href: "/admin/payments", label: "Payments", icon: "payments" },
    { href: "/admin/follow-ups", label: "Follow-ups", icon: "schedule" },
    { href: "/admin/reviews", label: "Reviews", icon: "rate_review" },
  ];

  if (!s.ready) {
    if (s.error) {
      const status = (s.error as { status?: number }).status;
      return (
        <AuthGate requiredRole="owner">
          <div className="flex min-h-screen items-center justify-center px-4">
            <div className="card w-full max-w-sm p-8 text-center">
              <p className="text-4xl">⚠️</p>
              <h1 className="font-display mt-3 text-2xl font-semibold text-ink">Couldn’t load the dashboard</h1>
              <p className="mt-2 text-sm text-ink-secondary/80">
                {s.error.message}
                {status ? ` (HTTP ${status})` : ""}
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                {status !== 403 && (
                  <button className="btn btn-primary" onClick={() => void s.refresh?.()}>
                    Retry
                  </button>
                )}
                {status === 403 && <p className="font-body-sm text-body-sm text-on-surface-variant">Unauthorized — owner access required.</p>}
                <LogoutButton className="btn btn-ghost">Sign out</LogoutButton>
              </div>
            </div>
          </div>
        </AuthGate>
      );
    }
    return (
      <AuthGate requiredRole="owner">
        <div className="flex h-[70vh] items-center justify-center font-body-md text-body-md text-on-surface-variant">Loading owner dashboard…</div>
      </AuthGate>
    );
  }

  return (
    <AuthGate requiredRole="owner">
      <div className="min-h-screen bg-surface-container-low text-on-surface">
        {/* top navigation bar (all breakpoints) */}
        <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 sm:px-6">
            <Link href="/admin" className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary">
                <span className="material-symbols-outlined">spa</span>
              </span>
              <span className="min-w-0">
                <span className="block truncate font-label-lg text-label-lg text-on-surface">JK Home Fitcare</span>
                <span className="block font-label-sm text-label-sm text-on-surface-variant">Rourkela CRM</span>
              </span>
            </Link>
            <div className="hidden flex-1 justify-center md:flex">
              <div className="w-full max-w-sm">
                <Suspense fallback={null}><GlobalSearch /></Suspense>
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2.5 rounded-full bg-surface-container-low py-1 pl-1 pr-2">
              <Avatar name="Jay Kumar" color="#2b392c" size={32} />
              <span className="hidden min-w-0 sm:block">
                <span className="block truncate font-label-sm text-label-sm text-on-surface">Jay K. (Owner)</span>
                <span className="block font-label-sm text-label-sm text-on-surface-variant">Admin · full access</span>
              </span>
              <LogoutButton className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-container" aria-label="Sign out" />
            </div>
          </div>
          <nav aria-label="Primary" className="hide-scroll mx-auto flex max-w-[1400px] items-center gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6">
            <Link href="/book" className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary">
              <span className="material-symbols-outlined text-[16px]">add</span>New booking
            </Link>
            {NAV.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined} className={cn("flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-label-sm text-label-sm transition-colors", active ? "bg-primary-fixed text-on-primary-fixed" : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface")}>
                  <span className="material-symbols-outlined text-[16px]">{n.icon}</span>{n.label}
                  {!!n.badge && <span className={cn("rounded px-1 py-0.5 font-label-sm text-label-sm tabular-nums", n.errorBadge ? "bg-error-container text-on-error-container" : "bg-tertiary-fixed text-on-tertiary-fixed")}>{n.badge}</span>}
                </Link>
              );
            })}
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </AuthGate>
  );
}
