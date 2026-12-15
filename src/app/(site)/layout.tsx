import Link from "next/link";
import type { ReactNode } from "react";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import MobileTabBar from "@/components/MobileTabBar";
import OfferBar from "@/components/OfferBar";
import PromoPopup from "@/components/PromoPopup";
import SiteNav from "@/components/SiteNav";
import SiteTransition from "@/components/SiteTransition";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { BUSINESS } from "@/lib/data";

const LOCALITIES = ["Sector 5", "Civil Township", "Chhend", "Koelnagar", "Udit Nagar"];

const QUICK_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/care-team", label: "Care Team" },
  { href: "/events", label: "Events" },
  { href: "/store", label: "Store" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/join", label: "Join as a trainer" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
];

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <OfferBar />
      <SiteNav />
      <main id="main" className="pb-28 lg:pb-0">
        <SiteTransition>{children}</SiteTransition>
      </main>
      <PromoPopup />
      <footer className="w-full bg-surface-container-low pb-32 lg:pb-0">
        <div className="mx-auto w-full max-w-7xl px-6 py-12">
          <div className="grid grid-cols-1 gap-8 border-b border-outline-variant pb-10 md:grid-cols-4">
            <div className="space-y-3">
              <div className="font-headline-sm text-headline-sm font-bold text-on-surface">JK Home Fitcare</div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                +91 98765 43200<br />
                hello@jksportswellness.in<br />
                <a href="/api/wa/footer" target="_blank" rel="noopener noreferrer" className="inline-block pt-1 font-medium text-primary hover:underline">
                  Chat on WhatsApp
                </a>
              </p>
              <div className="pt-2">
                <ArrowFillButton btnText="Book a session" href="/book" />
              </div>
            </div>
            <div>
              <h4 className="mb-3 font-label-sm text-label-sm uppercase text-on-surface">Localities</h4>
              <ul className="space-y-1.5 font-body-sm text-body-sm text-on-surface-variant">
                {LOCALITIES.map((l) => (
                  <li key={l}><Link href="/services" className="transition-colors duration-200 hover:text-primary">{l}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-label-sm text-label-sm uppercase text-on-surface">Quick Links</h4>
              <ul className="space-y-1.5 font-body-sm text-body-sm text-on-surface-variant">
                {QUICK_LINKS.map((l) => (
                  <li key={l.href}><Link href={l.href} className="transition-colors duration-200 hover:text-primary">{l.label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-label-sm text-label-sm uppercase text-on-surface">Accepted Payments</h4>
              <div className="flex flex-wrap gap-2">
                {["UPI", "Card", "Cash"].map((p) => (
                  <span key={p} className="rounded border border-outline-variant bg-surface-container-lowest px-3 py-1 font-label-sm text-label-sm text-on-surface">{p}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-6 font-body-sm text-body-sm text-on-surface-variant">
            © 2026 JK Home Fitcare, Rourkela. All rights reserved.
          </div>
        </div>
      </footer>
      <MobileTabBar />
      <WhatsAppFloat />
    </>
  );
}
