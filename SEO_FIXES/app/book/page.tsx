import Link from 'next/link';
import { SchemaMarkup } from '@/components/SEO/SchemaMarkup';
import { metadata as bookMetadata } from './metadata';

export default function BookPage() {
  return (
    <>
      <SchemaMarkup type="faq" />

      <header className="bg-surface dark:bg-inverse-surface sticky top-0 w-full z-50">
        <div className="flex justify-between items-center w-full max-w-7xl mx-auto px-6 py-4">
          <Link className="font-headline-sm text-headline-sm text-on-surface dark:text-inverse-on-surface font-bold tracking-tight flex items-center gap-2" href="/">
            <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block"></span>
            <span>JK Home Fitcare</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link className="font-label-lg text-label-lg text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/services">
              Services
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/care-team">
              Care Team
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/events">
              Events
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/store">
              Store
            </Link>
            <Link className="font-label-lg text-label-lg text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/about">
              About
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <a ariaLabel="Call JK Home Fitcare" className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface hover:text-primary transition-colors duration-200" href="tel:+919876543200">
              <span className="material-symbols-outlined text-[20px]">call</span>
            </a>
            <a ariaLabel="Chat on WhatsApp" className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-low text-on-surface hover:text-primary transition-colors duration-200" href="#contact">
              <span className="material-symbols-outlined text-[20px]">chat</span>
            </a>
            <Link className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors duration-200 active:scale-95" href="/book">
              Book a session
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <section className="mb-12">
          <h1 className="font-display-xl-mobile text-display-xl-mobile md:font-display-xl md:text-display-xl text-on-surface mb-4">
            Book a Session
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mb-8">
            No app download or account required. Choose your service below and our Rourkela care coordinator will confirm your slot personally.
          </p>
        </section>

        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 mb-12">
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-6">
            Choose Your Service
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { name: 'Sports Massage', price: '₹1,200', duration: '60 min', link: '/services/sports-massage' },
              { name: 'Physiotherapy', price: '₹900', duration: '45 min', link: '/services/physiotherapy' },
              { name: 'Personal Training', price: '₹1,000', duration: '60 min', link: '/services/personal-training' },
              { name: 'Strength Coaching', price: '₹1,100', duration: '60 min', link: '/services/strength-coaching' },
              { name: 'Injury-Prevention Workshop', price: '₹600', duration: '90 min', link: '/services/injury-prevention-workshop' },
              { name: 'Post-Session Recovery', price: '₹850', duration: '45 min', link: '/services/post-session-recovery' },
            ].map((s) => (
              <article key={s.name} className="rounded-lg border border-outline-variant p-5 hover:shadow-md transition-shadow">
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">{s.name}</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">{s.duration}</p>
                <div className="flex items-center justify-between">
                  <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{s.price}</span>
                  <Link className="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-colors" href={s.link}>
                    Book
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-8 mb-12">
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-6">
            How Booking Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '1', title: 'Choose Service', desc: 'Pick your service and preferred date & time.' },
              { step: '2', title: 'We Confirm', desc: 'Our Rourkela care coordinator calls you personally to confirm.' },
              { step: '3', title: 'OTP Secured', desc: 'Share a 4-digit OTP at the door when the specialist arrives.' },
              { step: '4', title: 'Pay & Review', desc: 'Pay by UPI, card, or cash after the session.' },
            ].map((s) => (
              <div key={s.step} className="flex flex-col items-start">
                <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-primary font-bold mb-3">
                  {s.step}
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">{s.title}</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-primary-container text-on-primary rounded-xl p-8 text-center">
          <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg mb-4">
            Prefer to talk first?
          </h2>
          <p className="font-body-lg text-body-lg text-on-primary-container mb-6">
            Call or WhatsApp our Rourkela care coordinator directly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors" href="tel:+919876543200">
              <span className="material-symbols-outlined text-[20px] mr-2">call</span>
              +91 98765 43200
            </a>
            <a className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-surface-container-lowest text-on-surface font-label-lg text-label-lg hover:bg-surface-container transition-colors" href="https://wa.me/919876543200">
              <span className="material-symbols-outlined text-[20px] mr-2">chat</span>
              WhatsApp
            </a>
          </div>
        </section>
      </main>

      <footer className="w-full bg-surface-container-low dark:bg-inverse-surface mt-auto">
        <div className="w-full max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-8 border-b border-outline-variant">
            <div>
              <span className="font-headline-sm text-headline-sm text-on-surface dark:text-inverse-on-surface font-bold tracking-tight block mb-1">
                JK Home Fitcare
              </span>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Plot 42, Sector 5, Rourkela, Odisha 769002 · Verified Care & Recovery
              </p>
            </div>
            <nav ariaLabel="Footer Navigation" className="flex flex-wrap gap-6">
              <Link className="font-label-sm text-label-sm text-primary dark:text-inverse-primary font-semibold hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/services">
                Services
              </Link>
              <Link className="font-label-sm text-label-sm text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/care-team">
                Care Team
              </Link>
              <Link className="font-label-sm text-label-sm text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/events">
                Events
              </Link>
              <Link className="font-label-sm text-label-sm text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/store">
                Store
              </Link>
              <Link className="font-label-sm text-label-sm text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/about">
                About
              </Link>
              <Link className="font-label-sm text-label-sm text-on-surface-variant dark:text-surface-variant hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/contact">
                Contact
              </Link>
            </nav>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <a className="font-label-sm text-label-sm text-primary hover:underline" href="tel:+919876543200">+91 98765 43200</a>
              <a className="font-label-sm text-label-sm text-primary hover:underline" href="mailto:hello@jkhomefitcare.in">hello@jkhomefitcare.in</a>
              <a className="font-label-sm text-label-sm text-primary hover:underline" href="https://wa.me/919876543200">WhatsApp us</a>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              © 2026 JK Home Fitcare, Rourkela. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
