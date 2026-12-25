import Link from 'next/link';
import { SchemaMarkup } from '@/components/SEO/SchemaMarkup';
import { metadata as servicesMetadata } from './metadata';

export default function ServicesPage() {
  return (
    <>
      <SchemaMarkup type="service" serviceName="Sports Massage" serviceDescription="Deep tissue release for faster muscle recovery and mobility." price={1200} duration="60" serviceArea={['Home','JK Centre']} />
      <SchemaMarkup type="service" serviceName="Physiotherapy" serviceDescription="Evidence-based pain relief, post-op rehab, and joint care." price={900} duration="45" serviceArea={['Home','Hospital','JK Centre']} />
      <SchemaMarkup type="service" serviceName="Personal Training" serviceDescription="1-on-1 sustainable conditioning tailored to your energy and goals." price={1000} duration="60" serviceArea={['Home','JK Centre']} />
      <SchemaMarkup type="service" serviceName="Strength Coaching" serviceDescription="Progressive overload and posture-first strength programming." price={1100} duration="60" serviceArea={['JK Centre','Home']} />
      <SchemaMarkup type="service" serviceName="Injury-Prevention Workshop" serviceDescription="Movement screening and joint resilience for runners & teams." price={600} duration="90" serviceArea={['JK Centre']} />
      <SchemaMarkup type="service" serviceName="Post-Session Recovery" serviceDescription="Assisted stretching, cupping, and guided breathwork at home." price={850} duration="45" serviceArea={['Home','Hospital']} />

      <header className="bg-surface dark:bg-inverse-surface sticky top-0 w-full z-50">
        <div className="flex justify-between items-center w-full max-w-7xl mx-auto px-6 py-4">
          <Link className="font-headline-sm text-headline-sm text-on-surface dark:text-inverse-on-surface font-bold tracking-tight flex items-center gap-2" href="/">
            <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block"></span>
            <span>JK Home Fitcare</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link className="font-label-lg text-label-lg text-primary dark:text-inverse-primary font-semibold hover:text-primary dark:hover:text-inverse-primary transition-colors duration-200" href="/services">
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
            <a ariaLabel="Call JK Home Fitcare" className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors duration-200 active:scale-95" href="tel:+919876543200">
              <span className="material-symbols-outlined text-[20px]" dataIcon="call">call</span>
            </a>
            <a ariaLabel="Chat with JK Home Fitcare" className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors duration-200 active:scale-95" href="#contact">
              <span className="material-symbols-outlined text-[20px]" dataIcon="chat">chat</span>
            </a>
            <Link className="bg-primary-container text-on-primary font-label-lg text-label-lg px-5 py-2.5 rounded-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]" href="/book">
              Book a session
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-6 pt-10 pb-20">
        <section className="mb-10">
          <div className="max-w-3xl">
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-3">
              Services that come to you
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-8">
              Verified professionals, transparent INR pricing, and OTP-secured visits across Rourkela.
            </p>
          </div>
          <div ariaLabel="Service category filters" className="flex flex-wrap items-center gap-2.5" id="filter-pills" role="group">
            <button className="filter-pill bg-primary-container text-on-primary font-label-lg text-label-lg px-4 py-2 rounded-full transition-all duration-200 active:scale-[0.98]" dataFilter="all" type="button">
              All
            </button>
            <button className="filter-pill bg-surface-container-lowest text-on-surface border border-outline-variant font-label-lg text-label-lg px-4 py-2 rounded-full hover:bg-surface-container-low transition-all duration-200 active:scale-[0.98]" dataFilter="Home" type="button">
              Home visits
            </button>
            <button className="filter-pill bg-surface-container-lowest text-on-surface border border-outline-variant font-label-lg text-label-lg px-4 py-2 rounded-full hover:bg-surface-container-low transition-all duration-200 active:scale-[0.98]" dataFilter="Hospital" type="button">
              Hospital
            </button>
            <button className="filter-pill bg-surface-container-lowest text-on-surface border border-outline-variant font-label-lg text-label-lg px-4 py-2 rounded-full hover:bg-surface-container-low transition-all duration-200 active:scale-[0.98]" dataFilter="JK Centre" type="button">
              JK Centre
            </button>
          </div>
        </section>

        <section ariaLabel="Available Services" className="flex-1 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6" id="services-grid">
            {[
              {
                name: 'Sports Massage',
                desc: 'Deep tissue release for faster muscle recovery and mobility.',
                price: '₹1,200',
                duration: '60 min',
                rating: '4.9',
                modes: ['Home', 'JK Centre'],
                link: '/services/sports-massage',
                imgAlt: 'A sports massage therapist performing targeted myofascial release on an athlete shoulder in a serene naturally lit room',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAco1RIzt1U3h0_eKxPrEuhJ-drHQ3xwsnZvxKT-oAH9GfCNhGru2NQ4XlZJV0BzPOuwzF51AHJtbDjlbFqR_NeDtfG0SsFlGonlI5fdzupqEwlrwZ0iyo6mIYAIOiQnKjm-dm36R4NxIvxKQukxbOVwQcPh_lfmkEioPmW7UlosiV4q-ebaJzr8PtW2WkWWQt7447iNmhhiKTOv5Ng2Bk5Y0IInNk1Q2LP0U3cebg',
              },
              {
                name: 'Physiotherapy',
                desc: 'Evidence-based pain relief, post-op rehab, and joint care.',
                price: '₹900',
                duration: '45 min',
                rating: '4.9',
                modes: ['Home', 'Hospital', 'JK Centre'],
                link: '/services/physiotherapy',
                imgAlt: 'A certified physiotherapist assisting a senior client with gentle knee rehabilitation exercises',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD8KQwXe2RBxprDlSd5KlD8I92GgzFBi_YVOup3PqnlBIw5r831XfaCtTgFPJjx6THOC61nBZ9TiGs8C1sWBYsrr_WYQSY0e-fqadZ3nH_vIDb9QBIw83Aocg4vJKl2qWLM8UpzdI1VBddIJp4A9TyvtiBZd9zSiHqlMYWoMKWodh7H87chOyAH4Wcm3B-7vMMfM-E0a6qxQM33qcLJFz_Agn72xNYWUmdReAyaVH8',
              },
              {
                name: 'Personal Training',
                desc: '1-on-1 sustainable conditioning tailored to your energy and goals.',
                price: '₹1,000',
                duration: '60 min',
                rating: '4.8',
                modes: ['Home', 'JK Centre'],
                link: '/services/personal-training',
                imgAlt: 'A personal fitness trainer coaching a client through kettlebell swings on a terrace in Rourkela',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCZuxLnD62CV8GOj_6YWBEKaqsOEU8iYMAw1Sat3y5td4XnZX1oNCiaS5IIBLloFmJPdXsucaAnlVsyIkEp4P2Q1HhTky4zXNUNZ-Le0K-Mg3V_lYaVMxAMNKY8lXVQ4idUgCS8kMlUB7kI7c9HIh2fT-u8IPlaz0lvlPKmJS2eLRSzsle3lJOiwPlPj65RZ7wgVdBz9Gn2vbxx6avko9LW3iBRoSP42lE3EPRN9vk',
              },
              {
                name: 'Strength Coaching',
                desc: 'Progressive overload and posture-first strength programming.',
                price: '₹1,100',
                duration: '60 min',
                rating: '4.8',
                modes: ['JK Centre', 'Home'],
                link: '/services/strength-coaching',
                imgAlt: 'An athlete performing controlled barbell strength training with a watchful coach',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC7y03CBb5-4MMycHu1R0clF1K0WffAnhTYuRAVDg-BGBsQOvC3fkhh_iKK9HKlzspqBUKRAFJl3KCi_W3gapmY_5SoDjPoWq5dQb7Fyhpyn6jdtf7l0fG_O_MsNWFSl0G4NGgyks_9W81y4ijs3DgKMFfKB6h2FeZB6c8qiwfHmlGB_hxyHihPcuvrItXmU2Uv7KLEYAOPxvQuaNwFtstGAKt1UDB4fPml7fRL0iY',
              },
              {
                name: 'Injury-Prevention Workshop',
                desc: 'Movement screening and joint resilience for runners & teams.',
                price: '₹600',
                duration: '90 min',
                rating: '4.9',
                modes: ['JK Centre'],
                link: '/services/injury-prevention-workshop',
                imgAlt: 'A small group of runners practicing warm-up mobility drills led by a physiotherapist',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB8lNveNWtdjWPm5tQgwTKtP6lzOToFLhDdN0AYnozHQE2lP3FF2hAvmwKNMpWUhxC3SgrwEVU1NuXsSaFhis5LJHgGfrdjsJQwGMm83-uWmybkJ7tXMoDEOWJUIPrJYcxBi8GitiDo96U5aszrz2BZ9qKykzEThtt1mf4n7l1rn3m_ebSQax1uYPOHW9giqfTLQmHn-eXw_0FDKSbaZ4h1E72T3jkwsf9QILHGMtQ',
              },
              {
                name: 'Post-Session Recovery',
                desc: 'Assisted stretching, cupping, and guided breathwork at home.',
                price: '₹850',
                duration: '45 min',
                rating: '4.8',
                modes: ['Home', 'Hospital'],
                link: '/services/post-session-recovery',
                imgAlt: 'A serene post-session recovery setup with compression sleeves and gentle assisted stretching',
                imgSrc: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDFr06iO_yl4EXXi3wE7tTuVHrXPSBHU54SfXZB8WMaVSEmQHNekw0M0MDCCbLB1dPoXDSLl1xZJ8DBTBPDk_s268VMq12yO8xs0jxdAWMnv_j7_aSg3ZIP38EypP3sYJ1_uNV7CtusZsdOrTdt2QGx9WmNFphBsxNd0tLDjpp5GT7CaYXG5lkHpo57i38wAXZYi7ZtBn3ATF0XdPDemEdieBTFYTso_kliiWhx54s',
              },
            ].map((service) => (
              <article key={service.name} className="service-card bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow duration-200" dataDuration="60" dataModes={service.modes.join(',')} dataOrder={1} dataPrice={service.price.replace('₹','')}>
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container-low">
                  <img className="w-full h-full object-cover" alt={service.imgAlt} src={service.imgSrc} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {service.modes.map((mode) => (
                        <span key={mode} className="bg-surface-container-low text-on-surface font-label-sm text-label-sm px-2.5 py-1 rounded-full">
                          {mode}
                        </span>
                      ))}
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1.5">{service.name}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 mb-4">
                      <span className="tabular-nums">{service.duration}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-on-surface font-medium">
                        <span className="material-symbols-outlined text-[15px] text-tertiary" dataIcon="star" dataWeight="fill" style={{ fontVariationSettings: `'FILL' 1` }}>star</span>
                        <span className="tabular-nums">{service.rating}</span>
                      </span>
                      <span>·</span>
                      <span className="text-primary font-medium">Verified</span>
                    </p>
                  </div>
                  <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                    <div>
                      <span className="block font-label-sm text-label-sm text-on-surface-variant">Starting at</span>
                      <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{service.price}</span>
                    </div>
                    <Link className="bg-primary-container text-on-primary font-label-lg text-label-lg px-5 py-2.5 rounded-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]" href={service.link}>
                      Book
                    </Link>
                  </div>
                </div>
              </article>
            ))}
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
