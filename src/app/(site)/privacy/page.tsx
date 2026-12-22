import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site";
import { PRIVACY_VERSION, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Privacy Policy — JK Home Fitcare, Rourkela",
  description:
    "JK Home Fitcare privacy policy under India's DPDP Act, 2023: data we collect, purposes, WhatsApp/SMS consent and STOP opt-out, processors (Supabase, Clerk, Razorpay), security safeguards, retention, and your data-principal rights.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

const SECTIONS: { id: string; title: string; body: React.ReactNode }[] = [
  {
    id: "fiduciary",
    title: "1. Data Fiduciary & Grievance Officer",
    body: (
      <>
        <p>
          <strong className="text-on-surface">Data Fiduciary:</strong> JK Enterprises (JK Home Fitcare), JK Centre,
          Rourkela, Odisha, India.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-on-surface">Principal Officer:</strong> Jay (Founder &amp; Grievance Officer)</li>
          <li><strong className="text-on-surface">Location:</strong> JK Centre, Rourkela, Odisha, India</li>
          <li>
            <strong className="text-on-surface">Contact channel:</strong> the official support &amp; grievance desk on our{" "}
            <Link href="/contact" className="font-medium text-primary hover:underline">contact page</Link>{" "}
            (acknowledged within 48 hours and resolved within 30 days).
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "collect",
    title: "2. Personal Data We Collect",
    body: (
      <>
        <p>We collect only the personal data strictly necessary to deliver your booked wellness, therapy, event, or store services:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-on-surface">Identity &amp; contact:</strong> full name, normalized 10-digit Indian mobile number (+91), and email (when provided for receipts or account login).</li>
          <li><strong className="text-on-surface">Location &amp; visit logistics:</strong> home street address, Rourkela locality/sector, hospital name, ward/room number, and attendant contact details.</li>
          <li><strong className="text-on-surface">Wellness, pain &amp; session records:</strong> self-reported pain areas, injury/health disclosures, assigned exercise/rehab routines, completion checklists, form-correction notes, and optional progress photos.</li>
          <li><strong className="text-on-surface">Transaction &amp; order metadata:</strong> booking IDs, Razorpay order/payment IDs, payment status, coupon usage, event QR registration IDs, and store order items. We <strong className="text-on-surface">never</strong> store raw card numbers, CVVs, or UPI PINs.</li>
          <li><strong className="text-on-surface">Technical &amp; usage data:</strong> device type, IP address, session audit timestamps, and anonymized performance/error logs.</li>
        </ul>
      </>
    ),
  },
  {
    id: "purpose",
    title: "3. How & Why We Use Your Data (Purpose Limitation)",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Confirming appointments, matching you with a verified professional, and dispatching them to your chosen location;</li>
        <li>Generating and verifying 4-digit Arrival and Completion OTPs for visit security;</li>
        <li>Creating personalized exercise plans and downloadable post-session PDF progress reports;</li>
        <li>Processing payments, issuing receipts, and managing refunds or complaints;</li>
        <li>
          Sending transactional confirmations, arrival details, and feedback links — and, only where you have opted in,
          wellness updates via WhatsApp, SMS, or email.
        </li>
      </ul>
    ),
  },
  {
    id: "consent",
    title: "4. WhatsApp & SMS Communication Consent",
    body: (
      <p>
        When you place a booking, register for an event, or submit an inquiry, you provide explicit consent to receive
        transactional booking updates and OTPs via SMS and WhatsApp. Marketing broadcasts are sent{" "}
        <strong className="text-on-surface">only</strong> to customers who have opted in. You may opt out of promotional WhatsApp messages at
        any time by replying <strong className="text-on-surface">STOP</strong> or contacting our support desk.
      </p>
    ),
  },
  {
    id: "processors",
    title: "5. Data Sharing & Authorized Third-Party Processors",
    body: (
      <>
        <p>
          We <strong className="text-on-surface">never sell, rent, or trade</strong> your personal or health data to third-party advertisers. We
          share limited data strictly on a need-to-know basis with:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-on-surface">Your assigned JK professional:</strong> name, visit address/hospital ward, service type, and relevant pain/exercise notes — strictly for your active booking.</li>
          <li><strong className="text-on-surface">Infrastructure &amp; service processors:</strong> Supabase (encrypted PostgreSQL &amp; storage), Clerk (authentication), Razorpay (PCI-DSS payments), Meta WhatsApp Business Cloud API and Fast2SMS/MSG91 (transactional notifications/OTPs), Resend (email receipts/reports), and PostHog/Sentry (analytics/error monitoring).</li>
          <li><strong className="text-on-surface">Legal authorities:</strong> where required by applicable Indian law, court order, or statutory request.</li>
        </ul>
      </>
    ),
  },
  {
    id: "security",
    title: "6. Data Security Safeguards",
    body: (
      <p>
        We implement technical and organizational safeguards including HTTPS/TLS encryption in transit, server-only
        database-write architecture, role-based access control (RBAC) separating Customer, Trainer, and Owner views,
        hashed session OTPs, and HMAC-SHA256 verification for payment webhooks.
      </p>
    ),
  },
  {
    id: "retention",
    title: "7. Data Retention & Anonymization",
    body: (
      <p>
        We retain booking and invoice records for as long as required under Indian tax and accounting laws. Customer
        profiles inactive for <strong className="text-on-surface">three (3) consecutive years</strong> are systematically anonymized (scrubbing
        personal identifiers such as name, phone number, and street address) while preserving de-identified operational
        metrics.
      </p>
    ),
  },
  {
    id: "rights",
    title: "8. Your Rights Under the DPDP Act, 2023",
    body: (
      <>
        <p>As a Data Principal in India, you have the right to:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-on-surface">Access &amp; summary:</strong> request a summary of the personal data we hold and how it is processed;</li>
          <li><strong className="text-on-surface">Correction &amp; updating:</strong> request correction of inaccurate or outdated details;</li>
          <li><strong className="text-on-surface">Withdraw consent:</strong> withdraw consent for promotional communications or non-essential processing at any time;</li>
          <li><strong className="text-on-surface">Erasure / anonymization:</strong> request deletion or anonymization of your profile once active bookings and statutory retention are fulfilled;</li>
          <li><strong className="text-on-surface">Grievance redressal:</strong> escalate unresolved privacy concerns to our Grievance Officer or the Data Protection Board of India.</li>
        </ul>
        <p className="mt-2">
          See also our <Link href="/terms" className="font-medium text-primary hover:underline">Terms &amp; Conditions</Link>.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-6 py-12">
      <header className="max-w-3xl">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">JK Home Fitcare · Legal</span>
        <h1 className="mt-2 font-headline-md text-headline-md text-on-surface md:font-headline-lg md:text-headline-lg">
          Privacy Policy
        </h1>
        <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
          Effective {LEGAL_EFFECTIVE_DATE} · Version {PRIVACY_VERSION}. JK Enterprises (&ldquo;we&rdquo;) respects your
          privacy and processes your personal data in accordance with India&apos;s Digital Personal Data Protection Act,
          2023 and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data
          or Information) Rules, 2011.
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
