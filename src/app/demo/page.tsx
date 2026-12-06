import Link from "next/link";
import { Logo } from "@/components/ui";

const STORY = [
  { n: 1, who: "Customer", title: "Browse & book a service", desc: "Open the public website, pick “Home Massage”, choose same-day or a scheduled slot, add address and use coupon JK10.", href: "/book?service=home-massage", cta: "Open booking flow", tone: "bg-sage-100" },
  { n: 2, who: "Owner", title: "Owner gets the enquiry & confirms", desc: "The new request appears in the CRM with a badge. Owner reviews details and confirms — a WhatsApp confirmation goes to the customer.", href: "/admin/bookings", cta: "Open Owner CRM → Bookings", tone: "bg-amber-100" },
  { n: 3, who: "Owner", title: "Assign a trainer", desc: "Owner picks from matching trainers (with availability, rating and gender preference). The job instantly lands in that trainer's app.", href: "/admin/bookings", cta: "Assign a trainer", tone: "bg-amber-100" },
  { n: 4, who: "Customer", title: "Customer sees trainer & OTP", desc: "On “Track booking”, the customer sees the trainer's profile and a 4-digit OTP to share on arrival.", href: "/my-bookings", cta: "Track booking", tone: "bg-sage-100" },
  { n: 5, who: "Trainer", title: "Arrive → Start → Complete → Depart", desc: "In the mobile trainer app: enter OTP to log arrival, start the live timer, tick delivered services, write the report, collect payment, mark departure.", href: "/trainer", cta: "Open Trainer App", tone: "bg-clay-soft" },
  { n: 6, who: "Owner", title: "Watch it live", desc: "Live tracking shows every active session, real timestamps and a running timer. The activity feed updates at each step.", href: "/admin/live", cta: "Open Live tracking", tone: "bg-amber-100" },
  { n: 7, who: "Customer", title: "Review or complaint", desc: "After departure, the customer rates the experience in 1 tap or files a complaint that flows into the CRM (New → Resolved).", href: "/my-bookings", cta: "Leave a review", tone: "bg-sage-100" },
  { n: 8, who: "Owner", title: "Events, store & WhatsApp campaigns", desc: "Paid competition registrations with Razorpay and QR tickets, equipment orders, and bulk WhatsApp campaigns with live preview.", href: "/events", cta: "Open Events", tone: "bg-amber-100" },
];

const MODULES = [
  ["Public website", "Home · Services · Service detail · Booking wizard · Store · Events · Gallery & News · Contact · Track booking · Review"],
  ["Owner CRM", "Overview · Bookings (list + calendar) · Live tracking · Customers · Trainers · Reviews & complaints · Events · Store & orders · WhatsApp marketing · Payments"],
  ["Trainer app", "My jobs · Job flow (OTP arrival, timer, report, payment, departure) · Earnings"],
];

const REFS = [
  ["Soothe", "Calm sage-and-cream look, image-led service cards", "Website home & services"],
  ["Urban Company", "OTP-verified home visits, partner app flow", "Trainer app & booking"],
  ["Zeel", "Same-day vs schedule toggle, therapist preference", "Booking wizard"],
  ["Fresha / Mindbody", "Dense CRM dashboard, metric cards, schedule", "Owner CRM"],
  ["ClassPass", "Event discovery, 1-tap review", "Events & feedback"],
  ["Hinge Health", "Care-team presentation, weekly check-ins", "Trainer profiles · Rehab (v2)"],
];

export default function DemoGuide() {
  return (
    <div className="min-h-screen bg-cream">
      <section className="bg-ink px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-5xl">
          <Logo light />
          <h1 className="font-display mt-8 text-4xl font-semibold leading-tight sm:text-5xl">JK Sports &amp; Wellness<br />interactive prototype</h1>
          <p className="mt-4 max-w-2xl text-lg text-sage-200">
            A clickable demo of the complete platform — public website, owner CRM and trainer app — all connected to one shared dataset. Everything you click here really changes the data across all three views.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn bg-white text-sage-900">Start on the website</Link>
            <Link href="/admin" className="btn border border-white/30 text-white hover:bg-white/10">Owner CRM</Link>
            <Link href="/trainer" className="btn border border-white/30 text-white hover:bg-white/10">Trainer app</Link>
          </div>
          <p className="mt-6 max-w-2xl rounded-2xl bg-white/10 p-4 text-sm text-sage-100">
            <b>Presenting tip:</b> open the Owner CRM in a second browser tab (or the Trainer App on your phone via the same browser profile). Changes sync between tabs live.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-3xl font-semibold text-sage-900">The 8-step story to walk through</h2>
        <p className="mt-2 text-sage-700/80">Follow this order for the clearest end-to-end explanation.</p>
        <div className="mt-8 space-y-4">
          {STORY.map((s) => (
            <div key={s.n} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-xl font-semibold text-sage-900 ${s.tone}`}>{s.n}</span>
              <div className="flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-clay">{s.who}</p>
                <h3 className="font-display text-lg font-semibold text-sage-900">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-sage-700/85">{s.desc}</p>
              </div>
              <Link href={s.href} className="btn btn-primary btn-sm self-start sm:self-center">{s.cta} →</Link>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-sand/60 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-3xl font-semibold text-sage-900">What&apos;s in the prototype</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {MODULES.map(([t, d]) => (
              <div key={t} className="card p-6"><h3 className="font-display text-lg font-semibold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-sage-700/85">{d}</p></div>
            ))}
          </div>

          <h2 className="font-display mt-14 text-3xl font-semibold text-sage-900">Design references</h2>
          <div className="card mt-6 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-sage-50 text-xs uppercase tracking-wider text-sage-500"><tr><th className="px-5 py-3">Inspiration</th><th className="px-5 py-3">Pattern borrowed</th><th className="px-5 py-3">Used in</th></tr></thead>
              <tbody className="divide-y divide-sage-100">{REFS.map(([a, b, c]) => <tr key={a}><td className="px-5 py-3 font-semibold">{a}</td><td className="px-5 py-3 text-sage-700">{b}</td><td className="px-5 py-3 text-sage-600">{c}</td></tr>)}</tbody>
            </table>
          </div>

          <h2 className="font-display mt-14 text-3xl font-semibold text-sage-900">Prototype vs. production</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">In this demo</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                <li>✓ Sample data stored in your browser only</li>
                <li>✓ Simulated WhatsApp messages and Razorpay checkout</li>
                <li>✓ OTPs shown on-screen for demonstration</li>
                <li>✓ Fully responsive — try it on a phone</li>
              </ul>
            </div>
            <div className="card p-6">
              <h3 className="font-display text-lg font-semibold">In the real build</h3>
              <ul className="mt-3 space-y-2 text-sm text-sage-800">
                <li>→ Secure database, logins and role-based permissions</li>
                <li>→ Real WhatsApp Business / SMS / email notifications</li>
                <li>→ Razorpay with server-side payment verification</li>
                <li>→ OTPs by SMS, GPS check-in, photo uploads, backups</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
