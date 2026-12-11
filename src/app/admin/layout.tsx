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
    <div className="relative mb-3">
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
    { href: "/admin/feedback", label: "Complaints", icon: "report_problem", badge: openComplaints, errorBadge: true },
    { href: "/admin/events", label: "Events", icon: "celebration" },
    { href: "/admin/gallery", label: "Gallery", icon: "photo_library" },
    { href: "/admin/offers", label: "Offers & Banners", icon: "local_offer" },
    { href: "/admin/news", label: "News & Blog", icon: "newspaper" },
    { href: "/admin/store", label: "Store", icon: "storefront", badge: newOrders },
    { href: "/admin/marketing", label: "Campaigns", icon: "campaign" },
    { href: "/admin/whatsapp", label: "WhatsApp", icon: "chat_bubble" },
    { href: "/admin/payments", label: "Payments", icon: "payments" },
  ];

  if (!s.ready) {
    return (
      <AuthGate requiredRole="owner">
        <div className="flex h-[70vh] items-center justify-center font-body-md text-body-md text-on-surface-variant">Loading owner dashboard…</div>
      </AuthGate>
    );
  }

  const navItem = (n: (typeof NAV)[number], active: boolean) => (
    <>
      <span className="material-symbols-outlined shrink-0">{n.icon}</span>
      <span className="flex-1 truncate text-left">{n.label}</span>
      {!!n.badge && (
        <span className={cn("rounded px-1.5 py-0.5 font-label-sm text-label-sm tabular-nums", n.errorBadge ? "bg-error-container text-on-error-container" : "bg-tertiary-fixed text-on-tertiary-fixed")}>{n.badge}</span>
      )}
    </>
  );

  return (
    <AuthGate requiredRole="owner">
      <div className="flex min-h-screen bg-surface-container-low text-on-surface">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between border-r border-outline-variant bg-surface-container-lowest lg:flex">
          <div>
            <div className="flex items-center gap-2.5 border-b border-outline-variant px-5 py-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary">
                <span className="material-symbols-outlined">spa</span>
              </span>
              <div className="min-w-0">
                <p className="truncate font-label-lg text-label-lg text-on-surface">JK Home Fitcare</p>
                <p className="font-label-sm text-label-sm text-on-surface-variant">Rourkela CRM</p>
              </div>
            </div>
            <div className="p-3">
              <Suspense fallback={null}><GlobalSearch /></Suspense>
              <nav className="space-y-1">
                {NAV.map((n) => {
                  const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
                  return (
                    <Link key={n.href} href={n.href} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 transition-colors", active ? "bg-primary-fixed text-on-primary-fixed" : "font-body-sm text-body-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface")}>
                      {navItem(n, active)}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
          <div className="border-t border-outline-variant p-3">
            <div className="flex items-center gap-2.5 rounded-lg bg-surface-container-low px-3 py-2">
              <Avatar name="Jay Kumar" color="#2b392c" size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-label-sm text-label-sm text-on-surface">Jay K. (Owner)</p>
                <p className="truncate font-body-sm text-body-sm text-on-surface-variant">Admin · full access</p>
              </div>
              <LogoutButton className="ml-auto rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container" aria-label="Sign out" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* mobile nav */}
          <nav className="hide-scroll sticky top-0 z-30 flex gap-1.5 overflow-x-auto border-b border-outline-variant bg-surface-container-lowest px-3 py-2 lg:hidden">
            <Link href="/book" className="whitespace-nowrap rounded-full bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary">
              <span className="material-symbols-outlined mr-0.5 align-[-3px] text-[15px]">add</span>New booking
            </Link>
            {NAV.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link key={n.href} href={n.href} className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 font-label-sm text-label-sm", active ? "bg-primary-fixed text-on-primary-fixed" : "bg-surface-container-low text-on-surface-variant")}>
                  <span className="material-symbols-outlined text-[16px]">{n.icon}</span> {n.label}
                  {!!n.badge && <span className={cn("rounded px-1 py-0.5 font-label-sm text-label-sm tabular-nums", n.errorBadge ? "bg-error-container text-on-error-container" : "bg-tertiary-fixed text-on-tertiary-fixed")}>{n.badge}</span>}
                </Link>
              );
            })}
          </nav>
          <div id="main" className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</div>
        </div>
      </div>
    </AuthGate>
  );
}
