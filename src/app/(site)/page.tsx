import Image from "next/image";
import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import HeroOffer from "@/components/HeroOffer";
import RealStats from "@/components/RealStats";
import Reveal from "@/components/Reveal";
import ReviewsSection from "@/components/ReviewsSection";
import ServiceRating from "@/components/ServiceRating";
import TestimonialCarousel from "./TestimonialCarousel";
import { BUSINESS, FAQS, SERVICES as CATALOG_SERVICES } from "@/lib/data";
import { getCurrentUserRole } from "@/lib/auth-server";

const slugOf = (name: string) => CATALOG_SERVICES.find((x) => x.name === name)?.id;

/* Local optimized hero imagery (WebP) */
const HERO_IMG = "/carewell-home-physiotherapy-session.webp";
const TESTIMONIAL_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBaCdXwGDzhFZmHPpR6JwnRgdwtqF0lDwWW0mqNWzp6p8BnJinZQJvuBFumBqevbt6WzVjPqs6uJh3oc3W4kYswHIjKsxZHnZpUBkgH_lW-pEB0QAv2bYsgG3M6WykuTW73-Ht0ferTnJr05TQ4qwbvfUnZKH864YM6vW4dqO2ga-hrp-Qo5Z9uc-WvU69vdFC0iujPidRAv99-KAAmJf8S4uyhXbeK5n4Dg1tvoxM";
const VIDEO_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDPP_K78aSqvxPvjXKBSZaeKk_N33g_w7A61hROav-HB6TrdKVuZzf8hdDjv6pXZov_T0MKS2BEeM_7j5XjGSYdXl43L6i8X1zwm_FurXlOSdea6Fh7DhXrczg3NvEHUIRAncCtbjeqPRsY-6UK9-W08vv1C0sviYTJOfi91oBY6eu-HqnMY2yXy5edYMToygH1s6q3sJYSGY2VZ7b57YK_-9GgNjDmh0Lx107yfMQ";

const SERVICE_IMGS = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDxI_bZlc61rhdYTcSYu2r4enJkVRrT3QEMIdB2xBwhK6I8u5FPE3o8YJNi4viWIy3tjOVNG9axOVjDk4a5sbJUipU9OVlUyNr3zqMG4xJjmeCoz0sDrfm1PG1_07tbF1F1WXA1Jm69I-ruFu-fxWHGAqrFau6xy7o6opG4WpyDPtUsbQXc_bYV_np5wNmYJ3r1UF-JSzo-Jx99aFQAN_junAOvFYMmXIQr30fINNU",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAXPlH2agFI13_rA6Dr8vyFRwqrJ7wk9UQBlOF-yRf-FKhiAKc3SOtNzjg1Cv5eyJCFjnv2710k2DgLZKfn4dOWV6PTBifTQxWLZkMp1ULvtVmZGwUy6QikyejERBgc4ptm_JmQzsFRtAmgyc8_JfdCKwfyKXHPP20iT9SuTyl0_s1K1CjFZJwCQ6wGynDOypSVUpyn_V_Fe7bW9bP-5d6rPCtXmHxOytNKHRKPokw",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA12oFOnrzd6rLLySwknmFSfc0m5iC7T7QZ-i5BtRtyQuZl8q_B9FsHlf9PunZE9NiI5RzxvEUqnK5eo8w7xGVDqquaTuruyTKSOJK96-Rwlc1sXNGybh8iHhuTHafBGfo44Vdo-TNpCOeaFW54u0QCMWfHuxnkzVmJ5hwZS5MtSDQIzUsEY5c5LnDiKHdSL_Giq40LUrAxvwfAQJM_4RoadfMpFUFPzEkzor6OUBU",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuBrJNXOedB-5zUD2rzx6E7eMNASk1iQkbln8PCFbKWDyrW0scawZGrMwstmbghraDTTNkTLZfXbVttSQwJ6P6SAvUFL6ZdEKUdefyLxuaayxckKQarE1KUjpzQh7kTzE1saNdiJHHzL3TjUBqb0yNqvgTvGHPyKolt0BBNKb80trO6OsgQVyK8zVzbT-zESwDrzlK4ccmmFPnUgjht_kMxXVmlP9uR_GQlB3VGJ3Ck",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDTxQQ8GJ-EnUm6ySs-xgb_uP-b3TJpPkffneewH7qZsYMVZ7uSKeYPOF-hyMBX-adCOjdxDzYOsvEhfELoMwvdCZEtL4X0X48862p1MwBE1SFdB8g_F1LbLg_3M3laO_ohRlv-vButsYwAyyYrj3fdHGGtOUnhfbSXKuSYIPiJwDmP5dXxLrloLvCd1v6TaA0n0TynCxMuOltGopFsrrVuHffFz3J_-iCukVeIcrk",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAqqgyTZy6GLc6S-CRVW56fk86p-fohbP49xX-T5X2j038GpuxKAoiX5p6PNKZn5TqUsj6WqCF24KqV_0G40mH3c6WNZqyf4vIrkI5UWGGjQZetqQSYPEhtDcV2mT49SCSoeWxHh0g5a_5DV-kZpDd0grFYrnhgvjUQs6ZUyF0pHHRYqHr7Olb7AUQjMXMtf4A_6EZzE238Tms1Rh9O0XtCtjvljuAzpNvpOvIhm3M",
];

const SERVICES = [
  { name: "Sports Massage", desc: "Deep tissue release for faster muscle recovery and mobility.", mins: "60 min", rating: "4.9", price: "₹1,200", modes: ["Home", "JK Centre"] },
  { name: "Physiotherapy", desc: "Evidence-based pain relief, post-op rehab, and joint care.", mins: "45 min", rating: "4.9", price: "₹900", modes: ["Home", "Hospital", "JK Centre"] },
  { name: "Personal Training", desc: "1-on-1 sustainable conditioning tailored to your energy and goals.", mins: "60 min", rating: "4.8", price: "₹1,000", modes: ["Home", "JK Centre"] },
  { name: "Strength Coaching", desc: "Progressive overload and posture-first strength programming.", mins: "60 min", rating: "4.8", price: "₹1,100", modes: ["JK Centre", "Home"] },
  { name: "Injury-Prevention Workshop", desc: "Movement screening and joint resilience for runners & teams.", mins: "90 min", rating: "4.9", price: "₹600", modes: ["JK Centre"] },
  { name: "Post-Session Recovery", desc: "Assisted stretching, cupping, and guided breathwork at home.", mins: "45 min", rating: "4.8", price: "₹850", modes: ["Home", "Hospital"] },
];

const STEPS = [
  { icon: "smartphone", title: "Book (phone only)", desc: "Pick your service and preferred time. No app download or account required." },
  { icon: "support_agent", title: "We confirm & assign", desc: "Our Rourkela care coordinator calls personally to match you with a specialist." },
  { icon: "shield_lock", title: "OTP-secured visit", desc: "Your session only begins when you share your 4-digit OTP at the door." },
  { icon: "rate_review", title: "Review & relax", desc: "Pay via UPI, card, or cash after your session and receive your recovery notes." },
];

const COACHES = [
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCmpSq2ZkPnUP89tFtc4SZmyIN5njfHibvigJnd-BBhglE9riBf6DV_6vgdgwkElGphEY5-iauGD4oGfH1yWTG6NSz_TfQjCRjUL4I8fX7-yQGQ3qoxbAqd9cbi2WPVNoZzBol6W5w4OFdyL8nsTkqKldH9VZuxYAO7IQezwNwh1qY-WOe2VK0yM84E59suRjJYKvIs4P5VDt3czHmN86joduH5UP2ZU1QMwkJpLcY", name: "Dr. Anirudh Mohanty", role: "MPT Sports Physiotherapy · 8 yrs exp", langs: "Odia, Hindi, English", rating: "4.9", next: "Open 7 AM – 8 PM daily" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuA4lhL01cWV4da3_mmOI6l0GFyskqTfZfuNlr4y9n4gFz4jp708kAagCGU5uw_avNI-85WylvJ_Np6INd-QK9u_CPmKP5bPtms3rvxpys16YmzDM7yqYpTybSxYimdS-EnzLAuDsj2s1S9p4Nr8tWW9WT_3XUHkUxEZirfPPE9sgUshtjCxr00mVA_qQg-2AWQLKoT7gQCEjNdJmh_x8kaopug5SNwyBH9b746iqZk", name: "Priyanka Patra", role: "Certified Strength & Mobility Coach · 6 yrs exp", langs: "Odia, Hindi, English", rating: "4.8", next: "Open 7 AM – 8 PM daily" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCgkUuXGWL7u5hnQv8Cb_W2qC2UMmosegQM3EP8DXKogpMukdc2T5yOg_TJ4KdERjzMnA4JjawIYSwPkjHRkizE5CgLCvLysI6bu_mazpOepO6M66sqi1NvOgYYzw0BzJ1zi39F1OOlmyJTt7wfizv1a1eB-8UeGt5TnpxFTyWUj5OW0SuMx4qfeNX7uf1KyLmn-m-_GluXAIXQlAivx1391qyZSwIeGeC38mN_SwA", name: "Subham Nayak", role: "Sports Massage & Recovery Specialist · 5 yrs exp", langs: "Odia, Hindi", rating: "4.9", next: "Open 7 AM – 8 PM daily" },
];

const EVENTS = [
  { badge: "Sun, 18 May · 6:00 AM", spots: "Registration open", name: "Rourkela 5K Run", venue: "Ispat Stadium Loop, Sector 6", price: "₹299" },
  { badge: "Starts 1 June", spots: "Registration open", name: "21-Day Fitness Challenge", venue: "JK Centre, Civil Township + Home", price: "₹1,499" },
  { badge: "Sat, 24 May · 4:00 PM", spots: "Registration open", name: "Injury-Prevention Workshop", venue: "JK Centre, Sector 5", price: "₹499" },
];

const PRODUCTS = [
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCGPWzjqyV7mSK6PoEct7LytXAGgSn90hCr117Fgh3xXxnHYnAe-6INwq_txPXwXIBDAiZ4336zH1wqecUxqUv2KsoIZMyd8304z-EHCxJlqO6-P9YBnc2WGNt2BNPjYdC2ND01Qo5u_nAqdp0QGukNZCTS5vR8om4zFeaPUaCVqd2YaNtSdvcUUzdAi0MmHcjFzQIPkV_13fYfA6v0E6RtnnJa4KN949ffn2OChXE", stock: "In stock", name: "Fabric Resistance Bands", price: "₹799" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD4h5k2Hr9d_ubOHN-6xfrzVtijzI6Hf6PUJg-0gM7yM_01u-O41NGXvhpxPMQRZeg58H19AgkgOa8Rd5aO9xlHOKUx0MPeGxf0Qo6NdZal3k872wyiiDy9mVHEjyUv-XPEcnmYUvaaTGwvSR8_21U0CJE4d_e00eGdgORwkjZUKIJ3ep9QsPeszNqMmWDyQb3kOBL8tTJOaFoxkCkLPOiiS1MDgVOZdjPwM-VwHCk", stock: "In stock", name: "High-Density Foam Roller", price: "₹1,150" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBd720pvWvmLgLs4uWR07FGuCHKufu85WwEzAXryDtqZBWU083JH8nzKOQlYa8JcJN9sWEFWfNeRpj41qqwcivckk2WySr7DTVFHCsmnPWJQiQs1G-vhyZ-c9SaioQMRZ93XOZ82D5Je_siQ43V_vRQH9hc3fdLEkot1VXtsuiq7NjmMb4OhseV7tdPMDisi585Tlrf3gIAoY08LszsEWloT9f7eAgLd83od31GMh4", stock: "In stock", name: "Cork Mobility Block Set", price: "₹950" },
  { img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD-KbzqPBCgLFsskAarxHzeFRUSoLgZJBhdzZ7rbYntbGzThFsnWGAPuodg7dYyfERlloak01KwoCw3OTZE-rCMq2SNjWYai1xpdE7gMMBY7RlJr-wS_RXgCsEN8VDEW3PZ3O70PWJw7VOYZDG3ZjHEBCsfAxXEYvcTQ0nuS-mA7YI922vMcSUCqXdGtu8EkT5g4TodJ_6y-mkZkMzRLuoHN-JRB41tUS3nCiuFGwI", stock: "Low stock", name: "Deep Tissue Massage Gun", price: "₹3,499" },
];

const AREAS = ["Sector 5", "Civil Township", "Chhend", "Koelnagar", "Udit Nagar"];

export default async function HomePage() {
  const userRole = await getCurrentUserRole();

  return (
    <>
      {/* 1. Cinematic Editorial Hero */}
      <section className="relative w-full overflow-hidden bg-inverse-surface">
        <div className="relative flex min-h-[calc(100svh-140px)] items-center lg:min-h-[760px]">
          <Image
            fill
            priority
            sizes="100vw"
            src={HERO_IMG}
            alt="Physiotherapist guiding a client through an in-home session"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-inverse-surface/85 lg:w-[50%] lg:bg-inverse-surface/90" />
          <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-6 py-10 lg:grid-cols-12 lg:py-24">
            <Reveal className="space-y-6 text-inverse-on-surface lg:col-span-6">
              <p className="font-label-sm text-label-sm uppercase tracking-widest text-primary-fixed">Home · Hospital · JK Centre — Rourkela</p>
              <h1 className="font-display-xl-mobile text-display-xl-mobile text-on-primary md:font-display-xl md:text-display-xl">
                Care that <span className="italic text-secondary-fixed-dim">comes to you.</span>
              </h1>
              <p className="max-w-xl font-body-lg text-body-lg text-on-primary md:text-on-primary/80">Wellness that comes to you. Sports massage, physiotherapy and personal training at home, hospital or JK Centre — verified professionals, transparent prices, OTP-secured visits in Rourkela.</p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {userRole ? (
                  <ArrowFillButton
                    btnText={userRole === "owner" ? "Owner CRM" : userRole === "trainer" ? "Trainer App" : "My Bookings"}
                    href={userRole === "owner" ? "/admin" : userRole === "trainer" ? "/trainer" : "/my-bookings"}
                  />
                ) : (
                  <ArrowFillButton btnText="Book a session" href="/book" />
                )}
                <div className="font-body-sm text-body-sm text-inverse-on-surface/85">
                  Prefer to talk? <a className="font-semibold underline hover:text-primary-fixed" href="tel:+919876543200">+91 98765 43200</a> · <a className="font-semibold underline hover:text-primary-fixed" href="/contact">WhatsApp us</a>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-4">
                {[
                  ["check_circle", "Verified professionals"],
                  ["verified_user", "OTP-secured visits"],
                  ["payments", "Transparent prices"],
                  ["home_health", "Home · Hospital · JK Centre"],
                ].map(([icon, label]) => (
                  <span key={label} className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant/30 bg-surface-container-lowest/10 px-3 py-1.5 font-label-sm text-label-sm text-inverse-on-surface">
                    <span className="material-symbols-outlined text-[16px] text-primary-fixed">{icon}</span>
                    {label}
                  </span>
                ))}
              </div>
            </Reveal>
            <div className="flex flex-col gap-4 lg:col-span-6 lg:items-end">
              <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-on-surface">
                <div>
                  <p className="font-label-sm text-label-sm uppercase text-primary">Availability</p>
                  <p className="mt-0.5 font-headline-sm text-headline-sm text-on-surface">Physiotherapy · usually available today</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Confirm your slot in under a minute</p>
                </div>
                <ArrowFillButton btnText="Book" href="/book" size="sm" />
              </div>
              <div className="grid w-full max-w-sm grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 text-on-surface">
                  <div className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="h-9 w-9 rounded-full object-cover" src={TESTIMONIAL_IMG} alt="Verified client testimonial photo" />
                    <div className="flex text-tertiary">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <span key={i} className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      ))}
                    </div>
                  </div>
                  <p className="font-body-sm text-body-sm italic text-on-surface">“Punctual, gentle, and genuinely attentive.”</p>
                  <div className="flex items-center justify-between border-t border-outline-variant/60 pt-2 font-label-sm text-label-sm text-on-surface-variant">
                    <span>Verified Review</span>
                    <span className="font-bold tabular-nums text-primary">4.8 / 5</span>
                  </div>
                </div>
                <div className="group relative min-h-[140px] cursor-pointer overflow-hidden rounded-xl border border-outline-variant bg-inverse-surface">
                  <Image
                    fill
                    sizes="(max-width: 640px) 100vw, 340px"
                    src={VIDEO_IMG}
                    alt="How a verified visit works — explainer video thumbnail"
                    className="h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-inverse-surface/40 p-3 text-center">
                    <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-surface-container-lowest text-primary">
                      <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }}>play_arrow</span>
                    </span>
                    <span className="font-label-sm text-label-sm text-on-primary">How a verified visit works</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <HeroOffer />

      {/* 2. Services */}
      <section className="bg-surface py-12 lg:py-20" id="services">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end lg:mb-12">
            <div>
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Our Services</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">What we bring to your door</h2>
            </div>
            <p className="max-w-md font-body-md text-body-md text-on-surface-variant">Every session is delivered by an ID-verified specialist with transparent pricing and zero hidden charges.</p>
          </div>
          <Reveal className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <article key={s.name} className="flex flex-col justify-between overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest transition-shadow hover:shadow-md">
                <div>
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <Image
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      src={SERVICE_IMGS[i]}
                      alt={`${s.name} service — ${s.desc}`}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {s.modes.map((m) => (
                        <span key={m} className="rounded-full bg-surface-container-lowest/95 px-2.5 py-1 font-label-sm text-label-sm text-on-surface">{m}</span>
                      ))}
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{s.name}</h3>
                    <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{s.desc}</p>
                    <div className="mt-4 flex items-center gap-3 font-label-sm text-label-sm tabular-nums text-on-surface-variant">
                      <span>{s.mins}</span>
                      <span>·</span>
                      <ServiceRating slug={slugOf(s.name)} compact />
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-primary"><span className="material-symbols-outlined text-[15px]">verified</span> Verified</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-outline-variant/50 px-6 pb-6 pt-4">
                  <div>
                    <span className="block font-body-sm text-body-sm text-on-surface-variant">Starting at</span>
                    <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{s.price}</span>
                  </div>
                  <ArrowFillButton btnText="Book" href={`/services/${slugOf(s.name)}`} size="sm" />
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 3. How a verified visit works */}
      <section className="relative overflow-hidden bg-surface-container-low py-20">
        <div aria-hidden="true" className="pointer-events-none absolute -top-6 left-4 select-none font-display-xl text-[120px] font-bold leading-none tracking-tight text-surface-variant/60 md:text-[180px]">TRUST</div>
        <div className="relative z-10 mx-auto max-w-7xl px-6">
          <div className="mb-14 max-w-2xl">
            <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-primary">How it works</p>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">How a verified visit works</h2>
          </div>
          <Reveal className="relative grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="absolute left-12 right-12 top-7 hidden h-px bg-outline-variant md:block" />
            {STEPS.map((st, i) => (
              <div key={st.title} className="relative flex flex-col items-start">
                <div className="z-10 mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary">
                  <span className="material-symbols-outlined text-[24px]">{st.icon}</span>
                </div>
                <span className="mb-1 font-label-sm text-label-sm text-secondary">Step 0{i + 1}</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">{st.title}</h3>
                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{st.desc}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 4. Bold Stat Band */}
      <section className="diagonal-edge bg-primary-container py-16 text-on-primary lg:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <Reveal>
            <RealStats />
          </Reveal>
        </div>
      </section>

      {/* 5. Meet your care team */}
      <section className="bg-surface py-12 lg:py-20" id="care-team">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 lg:mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Care Team</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Meet your care team</h2>
            </div>
            <Link href="/care-team" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
              <span>View all</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <Reveal className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {COACHES.map((c) => (
              <article key={c.name} className="flex flex-col justify-between gap-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="h-20 w-20 rounded-xl object-cover" src={c.img} alt={c.name} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 font-label-sm text-label-sm text-primary">
                      <span className="material-symbols-outlined text-[14px]">verified</span> ID-verified
                    </span>
                  </div>
                  <h3 className="mt-4 font-headline-sm text-headline-sm text-secondary">{c.name}</h3>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">{c.role}</p>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{c.langs}</p>
                  <div className="mt-3 flex items-center gap-3 font-label-sm text-label-sm tabular-nums">
                    <span className="inline-flex items-center gap-1 text-tertiary">
                      <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span> {c.rating}
                    </span>
                    <span className="text-on-surface-variant">· {c.next}</span>
                  </div>
                </div>
                <Link href="/care-team" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
                  <span>View profile</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </Link>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 6. Events & Workshops */}
      <section className="bg-surface-container-low py-12 lg:py-20" id="events">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 lg:mb-12">
            <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-tertiary">Community</p>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Events &amp; workshops</h2>
          </div>
          <Reveal className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {EVENTS.map((e) => (
              <article key={e.name} className="flex flex-col justify-between gap-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-tertiary-fixed px-3 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">{e.badge}</span>
                    <span className="font-label-sm text-label-sm tabular-nums text-secondary">{e.spots}</span>
                  </div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">{e.name}</h3>
                  <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{e.venue}</p>
                </div>
                <div className="flex items-center justify-between border-t border-outline-variant/50 pt-4">
                  <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{e.price}</span>
                  <ArrowFillButton btnText="Register now" href="/events" size="sm" />
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 7. Equipment Store Preview */}
      <section className="bg-surface py-12 lg:py-20" id="store">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 lg:mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Recovery Gear</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Equipment store preview</h2>
            </div>
            <Link href="/store" className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
              <span>Visit store</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <Reveal className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCTS.map((p) => (
              <article key={p.name} className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="mb-4 aspect-square w-full rounded-lg object-cover" src={p.img} alt={p.name} />
                  <span className={`font-label-sm text-label-sm ${p.stock === "Low stock" ? "text-tertiary" : "text-primary"}`}>{p.stock}</span>
                  <h3 className="mt-1 font-headline-sm text-headline-sm text-on-surface">{p.name}</h3>
                  <p className="mt-1 font-price-tabular text-price-tabular tabular-nums text-on-surface">{p.price}</p>
                </div>
                <div className="flex flex-wrap gap-1.5 border-t border-outline-variant/50 pt-2">
                  {["Pickup", "COD", "UPI"].map((t) => (
                    <span key={t} className="rounded bg-surface-container-low px-2 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{t}</span>
                  ))}
                </div>
              </article>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 7b. Verified reviews (real data) */}
      <ReviewsSection />

      {/* 8. Testimonial Warmth Block */}
      <section className="relative overflow-hidden bg-secondary-fixed/50 py-12 lg:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute -top-10 right-8 select-none font-display-xl text-[220px] leading-none text-secondary/10">”</div>
        <TestimonialCarousel />
      </section>

      {/* 9. Service Area + Contact */}
      <section className="bg-surface py-12 lg:py-20" id="contact">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-12 px-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div>
              <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Service Area</p>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Serving Rourkela neighbourhoods</h2>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {AREAS.map((a) => (
                <span key={a} className="rounded-full border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-lg text-label-lg text-on-surface">{a}</span>
              ))}
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant">Home visits, hospital bedside care, and in-centre sessions across Rourkela, Odisha.</p>
          </div>
          <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-8 lg:col-span-6">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">JK Home Fitcare Centre</h3>
            <div className="space-y-3 font-body-md text-body-md text-on-surface-variant">
              <p className="flex items-start gap-3">
                <span className="material-symbols-outlined mt-0.5 text-[20px] text-primary">location_on</span>
                <span>{BUSINESS.address}</span>
              </p>
              <p className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary">call</span>
                <a className="font-semibold text-on-surface hover:text-primary" href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`}>{BUSINESS.phone}</a>
              </p>
              <p className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary">mail</span>
                <a className="hover:text-primary" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
              </p>
              <p className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
                <span>Mon – Sun · {BUSINESS.hours}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Final CTA Band */}
      <section className="bg-inverse-surface py-12 text-inverse-on-surface lg:py-20" id="book">
        <div className="mx-auto max-w-4xl space-y-6 px-6 text-center">
          <Reveal>
            <h2 className="font-display-xl-mobile text-display-xl-mobile text-on-primary md:font-display-xl md:text-display-xl">Ready when you are.</h2>
          </Reveal>
          <div>
            {userRole ? (
              <ArrowFillButton
                btnText={userRole === "owner" ? "Owner CRM" : userRole === "trainer" ? "Trainer App" : "My Bookings"}
                href={userRole === "owner" ? "/admin" : userRole === "trainer" ? "/trainer" : "/my-bookings"}
                bgColor="#ffffff"
                textColor="#0d5c4b"
                fillBgColor="#0d5c4b"
                fillTextColor="#ffffff"
                hoverFillBgColor="#0d5c4b"
                hoverFillTextColor="#ffffff"
              />
            ) : (
              <ArrowFillButton btnText="Book a session" href="/book" bgColor="#ffffff" textColor="#0d5c4b" fillBgColor="#0d5c4b" fillTextColor="#ffffff" hoverFillBgColor="#0d5c4b" hoverFillTextColor="#ffffff" />
            )}
          </div>
          <p className="font-body-md text-body-md text-inverse-on-surface/80">
            {userRole ? "Your dashboard is ready." : "No account needed. We confirm every booking personally."}
          </p>
        </div>
      </section>

      {/* 11. FAQ + FAQPage schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }),
        }}
      />
      <section className="bg-surface py-12 lg:py-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8">
            <p className="mb-2 font-label-sm text-label-sm uppercase tracking-wider text-secondary">FAQ</p>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Frequently Asked Questions</h2>
          </div>
          <Reveal className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FAQS.map((f) => (
              <article key={f.q} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">{f.q}</h3>
                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">{f.a}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </section>
    </>
  );
}
