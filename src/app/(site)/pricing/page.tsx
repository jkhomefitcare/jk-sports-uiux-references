import type { Metadata } from "next";
import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import { SERVICES, OWNER_PHONE } from "@/lib/data";
import { TrackEvent } from "@/components/track-event";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Pricing — Physiotherapy, Massage & Training in Rourkela | JK Home Fitcare",
  description:
    "Transparent pricing for physiotherapy, massage, personal training, and wellness services in Rourkela. No hidden fees. Book online or via WhatsApp.",
  alternates: { canonical: `${SITE_URL}/pricing` },
  openGraph: {
    title: "Pricing — JK Home Fitcare, Rourkela",
    description: "Transparent pricing for physiotherapy, massage, personal training, and wellness services in Rourkela.",
    url: `${SITE_URL}/pricing`,
    type: "website",
  },
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-7xl px-6 py-12 sm:px-6 lg:py-20 lg:px-8">
      <TrackEvent event="pricing_viewed" />
      <header className="mb-14 text-center">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">Transparent Pricing</span>
        <h1 className="mt-2 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          Service Prices in Rourkela
        </h1>
        <p className="mt-4 font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
          All prices are inclusive of travel within our Rourkela service areas. No hidden charges. Pay after the session or online in advance.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <table className="w-full text-left border-collapse mb-12">
            <thead>
              <tr className="border-b border-outline-variant">
                <th className="pb-4 font-label-sm text-label-sm text-on-surface-variant">Service</th>
                <th className="pb-4 font-label-sm text-label-sm text-on-surface-variant text-right">Price</th>
                <th className="pb-4 font-label-sm text-label-sm text-on-surface-variant">Duration</th>
                <th className="pb-4 font-label-sm text-label-sm text-on-surface-variant">Locations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/50">
              {SERVICES.map((s) => (
                <tr key={s.id} className="group hover:bg-surface-container-low transition-colors">
                  <td className="py-4 font-body-md text-body-md text-on-surface">
                    {s.emoji} {s.name}
                  </td>
                  <td className="py-4 font-price-tabular text-price-tabular tabular-nums text-on-surface text-right">
                    {`₹${s.price.toLocaleString("en-IN")}`}
                  </td>
                  <td className="py-4 font-body-sm text-body-sm text-on-surface-variant">{s.duration} min</td>
                  <td className="py-4 font-body-sm text-body-sm text-on-surface-variant">
                    {s.modes.map((m) => (
                      <span key={m} className="inline-block rounded-full bg-surface-container-lowest px-2 py-0.5 font-label-xs text-label-xs text-on-surface-variant">{m}</span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">Payment &amp; Booking</h3>
            <ul className="space-y-3 font-body-sm text-body-sm text-on-surface-variant">
              <li className="flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                Pay after session (cash / UPI / card) or online in advance via Razorpay
              </li>
              <li className="flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                No app download or account required
              </li>
              <li className="flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                Confirmation call from Rourkela care coordinator
              </li>
              <li className="flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                OTP-secured visit (4-digit OTP at arrival)
              </li>
              <li className="flex gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                Coupon JK10 — 10% off your first booking
              </li>
            </ul>
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 sticky top-24">
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-4">Book Now</h3>
            <p className="mb-4 font-body-sm text-body-sm text-on-surface-variant">
              No account needed. We confirm every booking personally via WhatsApp.
            </p>
            <ArrowFillButton btnText="Book a session" href="/book" className="w-full mb-4" />
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
              <p className="font-label-sm text-label-sm text-on-surface-variant mb-2">Or chat directly</p>
              <a
                href={`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent("Hi JK Home Fitcare, I want to book a service. Please share prices and availability.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 w-full rounded-lg bg-[#25d366] px-4 py-3 font-label-lg text-label-lg text-white hover:bg-[#128c7e] transition-colors"
              >
                <span>WhatsApp Us</span>
              </a>
              <p className="mt-3 font-label-sm text-label-sm text-on-surface-variant">
                <a href={`tel:+919776414450`} className="text-primary hover:underline">+91 97764 14450</a>
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* FAQ section on pricing page */}
      <section className="mt-16">
        <h2 className="mb-8 font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
          Pricing FAQs
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              q: "Is there a travel fee for home visits?",
              a: "No. Travel within our Rourkela service areas is included in the session price.",
            },
            {
              q: "Can I pay after the session?",
              a: "Yes. You can pay by cash, UPI, or card after the session, or pay online in advance.",
            },
            {
              q: "Are there any hidden charges?",
              a: "No. All prices are transparent — what you see is what you pay.",
            },
            {
              q: "Do you offer packages?",
              a: "Yes. Multi-session packages and the 4-week rehabilitation program are available. Ask our coordinator.",
            },
            {
              q: "Is there a discount for first-time clients?",
              a: "Yes, use coupon JK10 for 10% off your first booking.",
            },
          ].map((f, i) => (
            <article key={i} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{f.q}</h3>
              <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{f.a}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
