import { TRAINER_AGREEMENT_VERSION, LEGAL_EFFECTIVE_DATE } from "@/lib/legal";

/**
 * Trainer Partner, Confidentiality & Non-Circumvention Agreement (v1.0-2026-12).
 * Rendered in /join (scrollable viewer before the mandatory checkbox) and in
 * the /trainer gate modal for trainers who have not yet signed this version.
 * Keep text in sync with the version constant in src/lib/legal.ts.
 */
export default function TrainerAgreementContent() {
  return (
    <div className="space-y-5 font-body-md text-body-md text-on-surface-variant">
      <header>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">
          Trainer Partner, Confidentiality &amp; Non-Circumvention Agreement
        </h2>
        <p className="mt-1 font-body-sm text-body-sm">
          JK Enterprises (JK Home Fitcare), Rourkela, Odisha · Version {TRAINER_AGREEMENT_VERSION} · Effective {LEGAL_EFFECTIVE_DATE}
        </p>
        <p className="mt-2">
          This Agreement is between <strong className="text-on-surface">JK Enterprises</strong>, operating as JK Home Fitcare at
          JK Centre, Rourkela, Odisha (the &ldquo;Company&rdquo;), and the verified service professional registered on the
          JK Home Fitcare Trainer Platform (the &ldquo;Partner&rdquo; / &ldquo;Trainer&rdquo;).
        </p>
      </header>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">1. Purpose &amp; Independent Partner Relationship</h3>
        <p className="mt-1">
          The Company operates a technology-enabled sports-therapy, physiotherapy, massage and fitness platform connecting
          customers in Rourkela with verified professionals across home, hospital and JK Centre locations. The Partner is
          engaged strictly as an independent service professional on a revenue-sharing basis. Nothing in this Agreement
          creates an employer–employee relationship, partnership or joint venture. The Partner is solely responsible for
          their personal income-tax filings and statutory obligations.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">2. Mandatory Platform Workflow &amp; OTP Verification</h3>
        <p className="mt-1">
          Every assigned session must be executed strictly through the JK Home Fitcare Trainer App. The Partner must verify
          arrival using the 4-digit Arrival OTP, run the live session timer for the booked duration (30, 45 or 60
          minutes), complete the assigned service/workout checklist, and close the visit using the Completion OTP (or
          approved supervisor sign-off). The Partner shall carry valid government-issued ID and wear official JK Home
          Fitcare identification or attire during all visits.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">3. Strict Non-Circumvention &amp; Anti-Poaching Covenant</h3>
        <p className="mt-1">
          Every customer introduced through the JK Home Fitcare website, WhatsApp channel, phone desk or JK Centre is a
          proprietary customer relationship built through the Company&apos;s investment. The Partner shall <strong className="text-on-surface">never</strong> share
          personal mobile numbers, personal WhatsApp numbers, social-media handles, personal UPI IDs/QR codes, clinic
          addresses or visiting cards with any Company customer or their family/attendants.
        </p>
        <p className="mt-1">
          During the active term of this Agreement and for a cooling-off period of <strong className="text-on-surface">twelve (12) months</strong> following
          the last session delivered to a specific customer through JK Home Fitcare, the Partner shall not directly or
          indirectly solicit, accept or deliver private sessions to that customer outside the platform; offer discounted
          cash or direct-transfer rates to bypass the booking system; or divert Company customers to any competing gym,
          clinic, spa or independent practitioner.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">4. Mandatory Routing of Extensions, Add-Ons &amp; Packages</h3>
        <p className="mt-1">
          If a customer requests extra duration (extend), treatment for an additional family member, or conversion into a
          multi-session program, the Partner must log the extension in the Trainer App (pro-rata pricing) or obtain prior
          confirmation from JK Admin <strong className="text-on-surface">before</strong> delivering the extra service. Collecting cash, personal UPI
          transfers or gifts in lieu of official fees for extended time, extra services or subsequent visits without Admin
          approval is misappropriation of Company revenue and a material breach.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">5. Revenue Share, Door-Cash Ledger &amp; Payout Terms</h3>
        <p className="mt-1">
          For every validly completed and verified session, the Partner earns <strong className="text-on-surface">sixty percent (60%)</strong> of the net
          collected session fee; the Company retains 40% as its platform, marketing and operational fee. Where a customer
          pays cash at the door (Pay After Service), the Partner retains their 60% share and holds the Company&apos;s 40% share
          in trust, remitting it via official Company UPI/bank transfer within <strong className="text-on-surface">48 hours</strong> or before the unremitted
          balance reaches <strong className="text-on-surface">₹2,000</strong>, whichever is earlier. Net payouts from online (Razorpay) bookings are settled
          on a weekly cycle after reconciling door-cash balances and verified completion logs.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">6. Remedies, Liquidated Damages &amp; Legal Enforcement</h3>
        <p className="mt-1">
          Any breach of Clauses 3, 4, 5 or 7 entitles the Company to immediately suspend or terminate the Partner&apos;s access
          and delist them, without prior notice; and to withhold pending commissions and set off unremitted 40% platform
          fees, undeclared extension collections, or verified losses. Because quantifying exact lost lifetime value from a
          poached customer is difficult, the Parties agree that a breach of Clause 3 or 4 carries <strong className="text-on-surface">₹20,000 per
          solicited customer or unreported transaction</strong> as a genuine, reasonable pre-estimate of liquidated damages (not a
          penalty), in addition to disgorging all unauthorized fees collected. Nothing limits the Company&apos;s right to
          injunctive relief, recovery suits, or action under the Bharatiya Nyaya Sanhita, 2023 and the Information
          Technology Act, 2000.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">7. Confidentiality &amp; Customer Data Protection (DPDP Act, 2023)</h3>
        <p className="mt-1">
          Customer names, phone numbers, home addresses, hospital ward details, pain notes and workout records accessed via
          the Trainer App are strictly confidential property of JK Enterprises. Saving customer phone numbers to a personal
          device, exporting screenshots of customer details, or contacting customers outside active booking workflows
          violates this Agreement and India&apos;s Digital Personal Data Protection Act, 2023.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">8. Partner Benefits &amp; Mutual Protections</h3>
        <p className="mt-1">
          Provided the Partner complies, the Company guarantees transparent ledger visibility in the Trainer App earnings
          view, timely weekly disbursements, and strict enforcement of booked session durations so customers cannot demand
          unpaid overtime. The Partner may decline or immediately terminate an on-site visit (retaining their 60% share upon
          Admin verification) if confronted with abusive behaviour, harassment, intoxication, or unsafe premises.
        </p>
      </section>

      <section>
        <h3 className="font-label-lg text-label-lg text-on-surface">9. Governing Law &amp; Exclusive Rourkela Jurisdiction</h3>
        <p className="mt-1">
          This Agreement is governed by the laws of India. Disputes shall first be referred to a sole arbitrator appointed
          by JK Enterprises under the Arbitration and Conciliation Act, 1996, seated at Rourkela, Odisha; subject to
          arbitration, the courts at Rourkela, Odisha have exclusive jurisdiction.
        </p>
      </section>

      <p className="border-t border-outline-variant pt-3 font-body-sm text-body-sm">
        Digital acceptance of this version ({TRAINER_AGREEMENT_VERSION}) is recorded with your account ID, timestamp, IP
        address and user-agent as your binding electronic signature under the Information Technology Act, 2000.
      </p>
    </div>
  );
}
