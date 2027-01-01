import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import { SectionTitle } from "@/components/ui";

import { SITE_URL } from "@/lib/site";
import { SERVICES, TRAINERS, OWNER_PHONE } from "@/lib/data";
import { whatsappLink } from "@/lib/utils";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About — JK Home Fitcare",
  description:
    "Clinical-grade sports physiotherapy and home-visit care in Rourkela. Meet the JK Home Fitcare team, our Sector 5 studio, hours and values.",
  alternates: { canonical: `${SITE_URL}/about` },
};

const HERO_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCdxe5Gi_tAk9COSuIVlpYpzJWP5nR7otrFpni3WETQhePGPAc4T1nkdoykltnEwr12P__HkFQ1YavelRWHSnAJ3aCV_bQQLYUxEvbLKqtFrdc3cBO7NyL4yKlPPvpojwoD7TovZmNG9hGjK9yHbi_n28P6WuEeq6Qqb5qAv2nDVnbMgr0zmRd0Fz5yaUxrv2uERpnEwp2IFw0XttkitnatCOpmLqNCuaeqT9TIQcM";
const PHILOSOPHY_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuC2DtXno1TCClRLD1uCGTafLoZs7MBL0Cov1rRD8btV8Gt6AvqK7z4TNx1FJa9fvOCIY-L32l1zwu5ug-reWPwnnVoSeZHP3o8AnLm3KK2zSKN4oZSxq3Jgfw3rZ_cVeGKIT0tXC5sCVIXCFZGDiHZQFlGUB0oE7MPW0MqHim63neXMZoMI6e4yK_xtcKiAZYLUGYkLOzMMGFRxkxQpyre3sAy01iafh7cgSZd50cE";
const MAP_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA4k6YjXYyXTrFdlOX4U9D3MrqTvEZRfc5BfNgOjf__fx-sbbspalFSbfPJ9UrAQi-3BkZtssoVyT2OuSDNjdstAmMAA9ec2irxPrWHOpP8x-j0TcPK5cPeQKThGluF_JmiYYPAk9IXV0KlJciCZytbYiGP_dAigb_zb5iMLYhPDzspQNNh_OcvfMe8vkT7ykat6NfC3Rv3PI5VgmjBD-ROM2oidYQgdEh6MuVcl9s";

const FOUNDER_IMG = "/images/founder/founder.jpg";

const FOUNDER_ROLES = [
  "Sports Coach",
  "Yoga Specialist",
  "Martial Arts Instructor",
  "Sports Therapist",
];

const FOUNDER_QUALIFICATIONS = [
  {
    title: "M.Sc. in Yogic Science",
    sub: "Advanced academic foundation in yogic science and therapeutic applications.",
    icon: "school",
  },
  {
    title: "NS-NIS Training in Yoga & Wushu",
    sub: "National Institute of Sports certification in yoga and wushu disciplines.",
    icon: "sports_martial_arts",
  },
  {
    title: "NS-NIS Training in Sports Massage Therapy",
    sub: "Certified sports massage therapy for recovery and rehabilitation.",
    icon: "spa",
  },
];

const FOUNDER_ACHIEVEMENTS = [
  { title: "Gold Medalist – Sports Yoga", icon: "fitness_center" },
  { title: "Gold Medalist – Wushu", icon: "sports_martial_arts" },
  { title: "Gold Medalist – Kickboxing", icon: "sports_martial_arts" },
  { title: "Karate Black Belt", icon: "sports_martial_arts" },
  { title: "National-Level Sports Judge & Coach", icon: "verified" },
  { title: "Judo & Pencak Silat Practitioner", icon: "sports_martial_arts" },
  { title: "Self-Defence Training Specialist", icon: "protection" },
  { title: "20+ Years Coaching Experience", icon: "schedule" },
];

const FOUNDER_EXPERIENCE = [
  {
    title: "Alternative Therapist",
    sub: "Jaiprakash Hospital & Research Centre, Rourkela — therapeutic care and sports therapy.",
    icon: "local_hospital",
  },
  {
    title: "Sports Massage Therapy",
    sub: "Certified sports massage supporting athlete recovery and injury rehabilitation.",
    icon: "spa",
  },
  {
    title: "Yoga, Fitness & Sports Training",
    sub: "Programs combining traditional and modern sports disciplines for all ages.",
    icon: "fitness_center",
  },
  {
    title: "Therapeutic Wellness & Conditioning",
    sub: "Holistic wellness plans focused on rehabilitation, conditioning and long-term vitality.",
    icon: "healing",
  },
  {
    title: "20+ Years of Experience",
    sub: "Over two decades of sports coaching, training and therapeutic practice in Rourkela.",
    icon: "schedule",
  },
];

const METRICS = [
  { value: `${SERVICES.length}`, label: "Services", sub: "Physio, massage, training & more", star: false },
  { value: `${TRAINERS.length}`, label: "Verified Professionals", sub: "ID-verified therapists & trainers", star: false },
  { value: "3", label: "Service Modes", sub: "Home · Hospital · JK Centre", star: false },
  { value: "1", label: "Rourkela Centre", sub: "Gopabandhu Palli", star: false },
];

const VALUES = [
  {
    icon: "verified",
    title: "Evidence-Based Care",
    body: "Every rehabilitation protocol is grounded in current sports medicine research—combining manual therapy, targeted strength loading, and measurable mobility benchmarks.",
  },
  {
    icon: "home_health",
    title: "Home-First Convenience",
    body: "Post-surgical or acute pain shouldn’t force a commute. Our specialists bring portable clinical equipment directly to your home across 12+ Rourkela sectors.",
  },
  {
    icon: "payments",
    title: "Transparent Pricing",
    body: "Clear session rates, upfront recovery timelines, and zero hidden package pressures. You always know what your care plan includes before we begin.",
  },
];

export default function AboutPage() {
  return (
    <div>
      {/* 1) Editorial Hero */}
      <section className="w-full max-w-7xl mx-auto px-6 pt-12 pb-16 md:pt-20 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <Reveal enter>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container-low border border-outline-variant">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                <span className="font-label-sm text-label-sm text-on-surface-variant">Our Story · Rourkela, Odisha</span>
              </div>
              <h1 className="font-display-xl-mobile text-display-xl-mobile md:font-display-xl md:text-display-xl text-on-surface">
                Clinical-grade sports physiotherapy, rooted in Rourkela.
              </h1>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                JK Home Fitcare was founded with a quiet conviction: recovery shouldn’t require traveling to a
                metro city or navigating rushed, impersonal clinics. We bring evidence-based sports rehabilitation and
                unhurried home-visit physiotherapy directly to athletes, families, and active adults across Rourkela.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#studio"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary active:scale-95"
                >
                  <span>Visit Sector 5 Studio</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </a>
                <a
                  href="#philosophy"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg hover:bg-surface-container-low active:scale-95"
                >
                  <span>Our Philosophy</span>
                </a>
              </div>
            </Reveal>
          </div>
          <div className="lg:col-span-5">
            <div className="relative rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant p-2">
              <Image
                className="w-full h-[380px] md:h-[460px] object-cover rounded-lg"
                src={HERO_IMG}
                width={720}
                height={460}
                alt="Editorial photograph of a serene, sunlit sports physiotherapy studio in Rourkela featuring natural wood treatment tables, soft mint-sage walls, and a physiotherapist calmly guiding a patient through a shoulder mobility exercise."
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3) Key Impact Metrics Strip */}
      <section className="w-full bg-surface-container-low py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {METRICS.map((m) => (
              <div key={m.label} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-1">
                <div className="flex items-center gap-1.5">
                  <p className="font-price-tabular text-price-tabular md:font-headline-lg md:text-headline-lg text-primary tabular-nums">
                    {m.value}
                  </p>
                  {m.star && (
                    <span className="material-symbols-outlined text-tertiary-container" style={{ fontVariationSettings: "'FILL' 1" }}>
                      star
                    </span>
                  )}
                </div>
                <p className="font-label-lg text-label-lg text-on-surface">{m.label}</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2) Mission & Philosophy 2-Column Section */}
      <section className="w-full max-w-7xl mx-auto px-6 py-16 md:py-24" id="philosophy">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Left Column: Founder / Clinic Imagery */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant p-2">
              <Image
                className="w-full h-[360px] md:h-[440px] object-cover rounded-lg"
                src={PHILOSOPHY_IMG}
                width={640}
                height={440}
                alt="Warm, candid editorial portrait of an Indian sports physiotherapist in a tailored deep forest green clinical polo reviewing a recovery plan with a patient in a bright, minimalist Rourkela wellness clinic."
              />
            </div>
            <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant">
              <p className="font-headline-md text-headline-md italic text-on-surface leading-snug">
                “Sustainable recovery is built on unhurried assessment, honest communication, and consistency.”
              </p>
              <p className="font-label-lg text-label-lg text-primary mt-3">— Clinical Team, JK Home Fitcare</p>
            </div>
          </div>
          {/* Right Column: Mission & Core Values */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4">
              <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">Mission &amp; Philosophy</span>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
                Built for long-term vitality, not quick fixes.
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Whether you are recovering from an ACL reconstruction, managing chronic lower-back stiffness, or preparing
                for a district-level tournament, our care model respects your time, your body, and your daily environment.
              </p>
            </div>
            <div className="space-y-4">
              {VALUES.map((v) => (
                <div
                  key={v.title}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex items-start gap-4 hover:bg-surface-container-low"
                >
                  <div className="w-11 h-11 rounded-lg bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined">{v.icon}</span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{v.title}</h3>
                    <p className="font-body-md text-body-md text-on-surface-variant">{v.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3) Founder Section */}
      <section className="w-full bg-surface-container-low py-16 md:py-24" id="founder">
        <div className="max-w-7xl mx-auto px-6">
          <SectionTitle
            eyebrow="Founder &amp; Director"
            title="Mr. Jitendra Kumar"
            sub="Sports Coach · Yoga Specialist · Martial Arts Instructor · Sports Therapist"
            center
          />

          {/* Founder Portrait & Intro */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mt-16">
            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-lg group">
                <Image
                  className="w-full h-[520px] md:h-[620px] object-cover group-hover:scale-105 transition-transform duration-500"
                  src={FOUNDER_IMG}
                  width={900}
                  height={1100}
                  alt="Mr. Jitendra Kumar, Founder & Director of JK Home Fitcare"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary/85 via-primary/30 to-transparent" />
                <div className="absolute bottom-8 left-8 right-8">
                  <h2 className="font-display text-3xl md:text-4xl font-bold text-white mb-2 leading-tight">
                    Mr. Jitendra Kumar
                  </h2>
                  <p className="font-label-lg text-primary-container font-semibold tracking-wider uppercase text-xs">
                    Founder &amp; Director | JK Home Fitcare
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {FOUNDER_ROLES.map((role) => (
                      <span
                        key={role}
                        className="px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white text-[11px] font-medium uppercase tracking-wider"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-7 space-y-6">
              <p className="font-body-lg text-body-lg text-on-surface-variant leading-relaxed">
                With over 20 years of experience in sports training, coaching, fitness and therapeutic
                practices, Mr. Jitendra Kumar brings a strong background in traditional and modern sports
                disciplines. He is dedicated to promoting physical fitness, self-defence, sports development,
                rehabilitation and holistic wellness across Rourkela and beyond.
              </p>
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 md:p-12">
                <p className="font-headline-md text-headline-md italic text-on-surface leading-snug mb-6">
                  "Sustainable recovery is built on unhurried assessment, honest communication, and
                  consistency."
                </p>
                <p className="font-label-lg text-label-lg text-primary">
                  — Mr. Jitendra Kumar, Founder &amp; Director
                </p>
              </div>
            </div>
          </div>

          {/* Qualifications */}
          <section className="mt-24">
            <div className="flex items-center justify-between mb-10">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Qualifications
                </span>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
                  Educational Qualifications &amp; Professional Training
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {FOUNDER_QUALIFICATIONS.map((q) => (
                <div
                  key={q.title}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-8 hover:bg-surface-container-low transition-colors"
                >
                  <div className="w-14 h-14 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center mx-auto mb-4">
                    <span className="material-symbols-outlined text-[32px]">{q.icon}</span>
                  </div>
                  <h4 className="font-headline-sm text-headline-sm text-on-surface mb-2">
                    {q.title}
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    {q.sub}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Achievements */}
          <section className="mt-24">
            <div className="flex items-center justify-between mb-10">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Achievements
                </span>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
                  Sports Achievements &amp; Qualifications
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {FOUNDER_ACHIEVEMENTS.map((a) => (
                <div
                  key={a.title}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center hover:bg-surface-container-low transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-[24px]">{a.icon}</span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface leading-relaxed">
                    {a.title}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Experience */}
          <section className="mt-24">
            <div className="flex items-center justify-between mb-10">
              <div>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">
                  Experience
                </span>
                <h3 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
                  Professional Experience
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {FOUNDER_EXPERIENCE.map((e) => (
                <div
                  key={e.title}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center hover:bg-surface-container-low transition-colors"
                >
                  <div className="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-[24px]">{e.icon}</span>
                  </div>
                  <h5 className="font-headline-sm text-headline-sm text-on-surface mb-1">
                    {e.title}
                  </h5>
                  <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                    {e.sub}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* CTA */}
          <section className="mt-24 pt-12 pb-8">
            <div className="bg-primary rounded-2xl p-8 md:p-12 text-center">
              <h3 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-white mb-4">
                Ready to train with the founder?
              </h3>
              <p className="font-body-md text-body-md text-primary-container/90 mb-8 max-w-xl mx-auto">
                Book a personal session with Mr. Jitendra Kumar at our Sector 5 studio or request a home
                visit across Rourkela.
              </p>
              <div className="flex flex-wrap justify-center gap-4">
                <ArrowFillButton btnText="Book a Session" href="/book" size="md" />
                <ArrowFillButton
                  btnText="Contact on WhatsApp"
                  href={whatsappLink(OWNER_PHONE, "Hello Mr. Jitendra Kumar, I'd like to book a session with you.")}
                  size="md"
                  bgColor="#ffffff"
                  textColor="#0d5c4b"
                  fillBgColor="#0d5c4b"
                  fillTextColor="#ffffff"
                  hoverFillBgColor="#0d5c4b"
                  hoverFillTextColor="#ffffff"
                />
              </div>
            </div>
          </section>
        </div>
      </section>

      {/* 4) Rourkela Studio Location & Hours Card */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-20 md:pb-28" id="studio">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-8 md:p-12 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm">
                  Rourkela Studio
                </span>
                <h2 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface">
                  Visit us in Sector 5, Rourkela
                </h2>
                <p className="font-body-md text-body-md text-on-surface-variant max-w-xl">
                  Our calm, sunlit studio is equipped for 1-on-1 biomechanical assessments, sports taping, dry needling,
                  and progressive strength rehabilitation.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-4 border-y border-outline-variant">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary mt-0.5">location_on</span>
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">Address</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">
                      Gopabandhu Palli, near Electry Office, Rourkela<br />Odisha 769001, India
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-primary mt-0.5">schedule</span>
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">Studio Hours</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                      Mon – Sun: 09:00 – 21:00
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <ArrowFillButton btnText="Book a Session" href="/book" size="md" />
                <ArrowFillButton
                  btnText="Contact Us"
                  href="/contact"
                  size="md"
                  bgColor="#ffffff"
                  textColor="#0d5c4b"
                  fillBgColor="#0d5c4b"
                  fillTextColor="#ffffff"
                  hoverFillBgColor="#0d5c4b"
                  hoverFillTextColor="#ffffff"
                />
              </div>
            </div>
            <div className="relative lg:col-span-5 bg-surface-container-low min-h-[280px] lg:min-h-full">
              <Image
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover"
                src={MAP_IMG}
                alt="Clean, minimalist architectural map illustration of Sector 5 in Rourkela, Odisha, styled in soft mint-sage and deep forest green tones with a subtle location pin marking JK Home Fitcare studio."
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
