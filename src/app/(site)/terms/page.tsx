import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { TERMS_VERSION, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Terms & Conditions — JK Home Fitcare, Rourkela",
  description:
    "JK Home Fitcare terms: services and transparent pricing, platform-exclusivity for follow-ups and extensions, OTP verification, session durations, payments, refunds, health disclosure, and Rourkela jurisdiction.",
  alternates: { canonical: `${SITE_URL}/terms` },
};

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: "scope",
    title: "1. Scope of Services & Platform Role",
    body: (
      <p>
        JK Home Fitcare provides verified, ID-checked massage therapists, physiotherapists, sports trainers, and strength
        coaches for scheduled appointments at your <strong>home</strong>, <strong>hospital room</strong>, or{" "}
        <strong>JK Centre (Rourkela, Odisha)</strong>. JK Enterprises operates the booking, verification, payment, and
        support platform; your assigned professional delivers the session you book.
      </p>
    ),
  },
  {
    id: "pricing",
    title: "2. Services, Transparent Pricing & Coupons",
    body: (
      <>
        <p>All service prices are inclusive of applicable charges with no hidden fees:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Home Massage (60 min, Home): ₹899</li>
          <li>Sports Recovery Massage (60 min, Home / Centre): ₹1,199</li>
          <li>Physiotherapy Session (45 min, Home / Centre / Hospital): ₹799</li>
          <li>Rehabilitation Program — 4 Weeks / 12 Sessions (60 min each, Home / Centre): ₹4,999</li>
          <li>Personal Sports Training (60 min, Home / Centre): ₹599</li>
          <li>Strength &amp; Conditioning (60 min, Home / Centre): ₹699</li>
          <li>Steam &amp; Sauna (30 min, Centre): ₹499</li>
          <li>Hospital &amp; Elder-Care Visit (60 min, Hospital / Home): ₹999</li>
        </ul>
        <p className="mt-2">
          Promotional coupons (such as <span className="font-semibold text-on-surface">JK10</span> for 10% off) are valid
          at one coupon per booking, applied prior to final payment, and cannot be combined with other offers.
        </p>
      </>
    ),
  },
  {
    id: "exclusivity",
    title: "3. Platform Exclusivity & No Direct Off-Platform Hiring",
    body: (
      <>
        <p>
          <strong className="text-on-surface">3.1 Book exclusively through JK Home Fitcare.</strong> All initial appointments, follow-up visits,
          session time extensions, and package renewals with any professional introduced through JK Home Fitcare must be
          booked and paid strictly through our official website, the Trainer App extension workflow, or the Admin desk.
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">3.2 Loss of protection on direct engagements.</strong> Please do not exchange personal phone
          numbers or make direct cash/UPI arrangements with trainers outside the platform. Any private, off-platform
          engagement is strictly at your own risk and immediately voids JK Home Fitcare&apos;s service guarantee,
          verified-professional backing, safety escalation, and complaint-resolution support.
        </p>
      </>
    ),
  },
  {
    id: "otp",
    title: "4. OTP Security & Session Boundaries",
    body: (
      <>
        <p>
          <strong className="text-on-surface">4.1 Mandatory OTP verification.</strong> Upon arrival, your assigned professional will request
          the 4-digit Arrival OTP sent to your registered phone/WhatsApp. Do not permit entry or begin a session without
          matching the professional&apos;s verified profile and exchanging the Arrival OTP. A Completion OTP is required at
          the end of the session to record service completion.
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">4.2 Session duration &amp; extensions.</strong> Each session runs for the exact booked duration (30,
          45, or 60 minutes) tracked on the Trainer App timer. If you wish to extend a session on the spot, the extension
          must be logged through the Trainer App or approved by JK Admin at standard pro-rata charges.
        </p>
      </>
    ),
  },
  {
    id: "payments",
    title: "5. Payments, Refunds & 12-Session Packages",
    body: (
      <>
        <p>
          <strong className="text-on-surface">5.1 Payment modes.</strong> You may pay online in advance via Razorpay (UPI, cards, netbanking) or
          choose <strong>Pay After Service</strong> (cash or official JK UPI at the door upon completion).
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">5.2 Multi-session Rehabilitation Program.</strong> The 4-week Rehabilitation Program (₹4,999) covers
          12 scheduled sessions to be utilized within 45 days of the first session unless extended on medical grounds by
          JK Admin.
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">5.3 Cancellations &amp; refunds.</strong> Cancellations or reschedules made at least{" "}
          <strong>3 hours</strong> prior to the scheduled slot incur zero penalty (full refund for prepaid bookings).
          Cancellations within 3 hours of the slot after a professional has already been dispatched may incur a ₹150
          conveyance deduction. Approved refunds for online Razorpay payments are processed back to the original payment
          source within 5–7 business days.
        </p>
      </>
    ),
  },
  {
    id: "health",
    title: "6. Health Disclosure & Wellness Disclaimer",
    body: (
      <>
        <p>
          <strong className="text-on-surface">6.1 Mandatory health disclosure.</strong> You must accurately disclose any recent surgeries,
          fractures, acute spinal/disc conditions, cardiovascular issues, skin infections, allergies, or pregnancy in
          the booking notes and to your professional prior to the session.
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">6.2 Not emergency medical care.</strong> JK Home Fitcare provides rehabilitative physiotherapy,
          wellness massage, and fitness coaching. Our services do not replace emergency medical care or physician
          diagnosis. You participate voluntarily within your disclosed physical limits.
        </p>
      </>
    ),
  },
  {
    id: "conduct",
    title: "7. Safe Environment & Code of Conduct",
    body: (
      <p>
        Customers must provide a clean, respectful, and safe space (and obtain necessary hospital visitor permissions for
        hospital visits). Our professionals are instructed to immediately discontinue any session — with the full session
        fee remaining payable — if subjected to inappropriate conduct, harassment, intoxication, or unsafe conditions.
      </p>
    ),
  },
  {
    id: "events-store",
    title: "8. Events & Fitness Equipment Store",
    body: (
      <>
        <p>
          <strong className="text-on-surface">Events &amp; workshops:</strong> registrations are confirmed upon payment and issuance of a unique
          QR ticket. Entry requires presenting a valid QR code at the venue. Event fees are non-refundable unless the
          event is cancelled by JK Enterprises.
        </p>
        <p className="mt-2">
          <strong className="text-on-surface">Equipment store:</strong> items are sold at listed prices (MRP shown for comparison) via UPI or Cash
          on Delivery/Pickup at JK Centre. Unused items in original packaging may be exchanged within 7 days for
          manufacturing defects.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "9. Limitation of Liability & Governing Law",
    body: (
      <p>
        To the maximum extent permitted by Indian law, JK Enterprises&apos; aggregate liability for any claim arising from a
        booking or purchase shall not exceed the fee paid by you for that specific booking or order. These Terms are
        governed by the laws of India, with exclusive jurisdiction vested in the courts of{" "}
        <strong className="text-on-surface">Rourkela, Odisha</strong>. Questions about these Terms: see our{" "}
        <Link href="/contact" className="font-medium text-primary hover:underline">contact page</Link> or the{" "}
        <Link href="/privacy" className="font-medium text-primary hover:underline">Privacy Policy</Link>.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      <header className="max-w-3xl">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">JK Home Fitcare · Legal</span>
        <h1 className="mt-2 font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg">
          Terms &amp; Conditions
        </h1>
        <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
          Effective {LEGAL_EFFECTIVE_DATE} · Version {TERMS_VERSION} · Operated by JK Enterprises (JK Home Fitcare),
          Rourkela, Odisha, India. By accessing our website, booking a session, registering for an event, or purchasing
          equipment, you agree to be bound by these Terms &amp; Conditions.
        </p>
      </header>

      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-outline-variant bg-surface-container-lowest px-3.5 py-1.5 font-label-sm text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface"
          >
            {s.title}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-6">
        {SECTIONS.map((s) => (
          <section
            key={s.id}
            id={s.id}
            className="scroll-mt-32 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 md:p-8"
          >
            <h2 className="font-headline-sm text-headline-sm text-on-surface">{s.title}</h2>
            <div className="mt-3 space-y-2 font-body-md text-body-md text-on-surface-variant">{s.body}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
