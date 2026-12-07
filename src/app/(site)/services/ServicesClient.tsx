"use client";

import Link from "next/link";
import { LikeButton } from "@/components/LikeButton";
import { useMemo, useState } from "react";

type ServiceCard = {
  name: string;
  alt: string;
  img: string;
  modes: string[];
  duration: number;
  rating: string;
  price: number;
  priceLabel: string;
  order: number;
};

const SERVICES: ServiceCard[] = [
  {
    name: "Sports Massage",
    alt: "A calm, sunlit wellness studio room in Rourkela where a certified sports massage therapist in clean forest-green attire performs targeted myofascial release on an athlete's shoulder.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAco1RIzt1U3h0_eKxPrEuhJ-drHQ3xwsnZvxKT-oAH9GfCNhGru2NQ4XlZJV0BzPOuwzF51AHJtbDjlbFqR_NeDtfG0SsFlGonlI5fdzupqEwlrwZ0iyo6mIYAIOiQnKjm-dm36R4NxIvxKQukxbOVwQcPh_lfmkEioPmW7UlosiV4q-ebaJzr8PtW2WkWWQt7447iNmhhiKTOv5Ng2Bk5Y0IInNk1Q2LP0U3cebg",
    modes: ["Home", "JK Centre"],
    duration: 60,
    rating: "4.9",
    price: 1200,
    priceLabel: "₹1,200",
    order: 1,
  },
  {
    name: "Physiotherapy",
    alt: "An experienced Indian physiotherapist guiding a patient through a gentle knee mobility assessment in a bright, airy living room in Rourkela.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuD8KQwXe2RBxprDlSd5KlD8I92GgzFBi_YVOup3PqnlBIw5r831XfaCtTgFPJjx6THOC61nBZ9TiGs8C1sWBYsrr_WYQSY0e-fqadZ3nH_vIDb9QBIw83Aocg4vJKl2qWLM8UpzdI1VBddIJp4A9TyvtiBZd9zSiHqlMYWoMKWodh7H87chOyAH4Wcm3B-7vMMfM-E0a6qxQM33qcLJFz_Agn72xNYWUmdReAyaVH8",
    modes: ["Home", "Hospital", "JK Centre"],
    duration: 45,
    rating: "4.9",
    price: 900,
    priceLabel: "₹900",
    order: 2,
  },
  {
    name: "Personal Training",
    alt: "A focused personal training session on a shaded garden terrace in Rourkela, where a supportive coach observes a client performing controlled kettlebell squats.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCZuxLnD62CV8GOj_6YWBEKaqsOEU8iYMAw1Sat3y5td4XnZX1oNCiaS5IIBLloFmJPdXsucaAnlVsyIkEp4P2Q1HhTky4zXNUNZ-Le0K-Mg3V_lYaVMxAMNKY8lXVQ4idUgCS8kMlUB7kI7c9HIh2fT-u8IPlaz0lvlPKmJS2eLRSzsle3lJOiwPlPj65RZ7wgVdBz9Gn2vbxx6avko9LW3iBRoSP42lE3EPRN9vk",
    modes: ["Home", "JK Centre"],
    duration: 60,
    rating: "4.8",
    price: 1000,
    priceLabel: "₹1,000",
    order: 3,
  },
  {
    name: "Strength Coaching",
    alt: "Inside a minimalist, sunlit strength conditioning studio with matte black barbells, wooden lifting platforms, and soft sage-tinted walls.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuC7y03CBb5-4MMycHu1R0clF1K0WffAnhTYuRAVDg-BGBsQOvC3fkhh_iKK9HKlzspqBUKRAFJl3KCi_W3gapmY_5SoDjPoWq5dQb7Fyhpyn6jdtf7l0fG_O_MsNWFSl0G4NGgyks_9W81y4ijs3DgKMFfKB6h2FeZB6c8qiwfHmlGB_hxyHihPcuvrItXmU2Uv7KLEYAOPxvQuaNwFtstGAKt1UDB4fPml7fRL0iY",
    modes: ["JK Centre", "Home"],
    duration: 60,
    rating: "4.8",
    price: 1100,
    priceLabel: "₹1,100",
    order: 4,
  },
  {
    name: "Injury-Prevention Workshop",
    alt: "A small, welcoming group workshop of local runners and athletes seated on cork yoga mats in a spacious studio in Rourkela, practicing ankle stability drills.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuB8lNveNWtdjWPm5tQgwTKtP6lzOToFLhDdN0AYnozHQE2lP3FF2hAvmwKNMpWUhxC3SgrwEVU1NuXsSaFhis5LJHgGfrdjsJQwGMm83-uWmybkJ7tXMoDEOWJUIPrJYcxBi8GitiDo96U5aszrz2BZ9qKykzEThtt1mf4n7l1rn3m_ebSQax1uYPOHW9giqfTLQmHn-eXw_0FDKSbaZ4h1E72T3jkwsf9QILHGMtQ",
    modes: ["JK Centre"],
    duration: 90,
    rating: "4.9",
    price: 600,
    priceLabel: "₹600",
    order: 5,
  },
  {
    name: "Post-Session Recovery",
    alt: "A serene post-session recovery scene featuring compression therapy sleeves and gentle assisted stretching in a quiet, sunlit room.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDFr06iO_yl4EXXi3wE7tTuVHrXPSBHU54SfXZB8WMaVSEmQHNekw0M0MDCCbLB1dPoXDSLl1xZJ8DBTBPDk_s268VMq12yO8xs0jxdAWMnv_j7_aSg3ZIP38EypP3sYJ1_uNV7CtusZsdOrTdt2QGx9WmNFphBsxNd0tLDjpp5GT7CaYXG5lkHpo57i38wAXZYi7ZtBn3ATF0XdPDemEdieBTFYTso_kliiWhx54s",
    modes: ["Home", "Hospital"],
    duration: 45,
    rating: "4.8",
    price: 850,
    priceLabel: "₹850",
    order: 6,
  },
];

const LOCALITIES = ["Sector 5", "Civil Township", "Chhend", "Koelnagar", "Udit Nagar"];

const FILTER_PILLS = [
  { key: "all", label: "All" },
  { key: "Home", label: "Home visits" },
  { key: "Hospital", label: "Hospital" },
  { key: "JK Centre", label: "JK Centre" },
];

type SortMode = "recommended" | "price-asc" | "duration-asc";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "duration-asc", label: "Duration: Shortest first" },
];

export default function ServicesClient() {
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<SortMode>("recommended");
  const [localities, setLocalities] = useState<string[]>([]);

  const toggleLocality = (locality: string) =>
    setLocalities((cur) => (cur.includes(locality) ? cur.filter((l) => l !== locality) : [...cur, locality]));

  const visible = useMemo(() => {
    let list = SERVICES.filter((s) => filter === "all" || s.modes.includes(filter));
    list = [...list].sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "duration-asc") return a.duration - b.duration;
      return a.order - b.order;
    });
    return list;
  }, [filter, sort]);

  const pillClass = (active: boolean) =>
    active
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low";

  return (
    <div className="w-full max-w-7xl mx-auto px-6 pt-10 pb-20">
      {/* Header / Hero-lite */}
      <section className="mb-10">
        <div className="max-w-3xl">
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-3">Services that come to you</h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mb-8">
            Verified professionals, transparent INR pricing, and OTP-secured visits across Rourkela.
          </p>
        </div>
        {/* Filter Pills Bar */}
        <div aria-label="Service category filters" className="flex flex-wrap items-center gap-2.5" role="group">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setFilter(pill.key)}
              className={`font-label-lg text-label-lg px-4 py-2 rounded-full transition-all duration-200 active:scale-[0.98] ${pillClass(filter === pill.key)}`}
            >
              {pill.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSort("price-asc")}
            className={`inline-flex items-center gap-1.5 font-label-lg text-label-lg px-4 py-2 rounded-full transition-all duration-200 active:scale-[0.98] ${pillClass(false)}`}
          >
            <span>Price</span>
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
          <button
            type="button"
            onClick={() => setSort("duration-asc")}
            className={`inline-flex items-center gap-1.5 font-label-lg text-label-lg px-4 py-2 rounded-full transition-all duration-200 active:scale-[0.98] ${pillClass(false)}`}
          >
            <span>Duration</span>
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </button>
        </div>
      </section>

      {/* Main 2-Column Layout */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Filter Sidebar */}
        <aside className="w-full lg:w-[260px] shrink-0 space-y-6">
          {/* Locality Filter */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">Locality in Rourkela</h2>
            <div className="space-y-3">
              {LOCALITIES.map((locality) => (
                <label key={locality} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={localities.includes(locality)}
                    onChange={() => toggleLocality(locality)}
                    className="rounded border-outline-variant text-primary focus:ring-primary h-4 w-4"
                  />
                  <span className="font-body-md text-body-md text-on-surface group-hover:text-primary transition-colors">{locality}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Price Sort Dropdown */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5">
            <label className="block font-headline-sm text-headline-sm text-on-surface mb-3" htmlFor="sort-select">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortMode)}
              className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2.5 font-body-md text-body-md text-on-surface focus:ring-2 focus:ring-primary focus:border-primary"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quick Help Card */}
          <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5">
            <div className="flex items-center gap-2 text-primary mb-2">
              <span className="material-symbols-outlined text-[20px]">support_agent</span>
              <span className="font-label-lg text-label-lg">Need help choosing?</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
              Speak with our Rourkela care coordinator for personalized guidance.
            </p>
            <div className="space-y-2">
              <a
                href="tel:+919876543200"
                className="flex items-center gap-2.5 w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2 font-label-lg text-label-lg text-on-surface hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">call</span>
                <span className="tabular-nums">+91 98765 43200</span>
              </a>
              <Link
                href="/contact"
                className="flex items-center gap-2.5 w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3.5 py-2 font-label-lg text-label-lg text-on-surface hover:bg-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-primary">chat</span>
                <span>WhatsApp us</span>
              </Link>
            </div>
          </div>
        </aside>

        {/* Right 3-Column Service Card Grid */}
        <section aria-label="Available Services" className="flex-1 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {visible.map((s) => (
              <article
                key={s.name}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col hover:shadow-md transition-shadow duration-200"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="w-full h-full object-cover" src={s.img} alt={s.alt} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5 mb-3">{s.modes.map((mode) => (<span key={mode} className="bg-surface-container-low text-on-surface font-label-sm text-label-sm px-2.5 py-1 rounded-full">{mode}</span>))}</div>
                      <LikeButton targetType="service" targetId={s.name} compact />
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1.5">{s.name}</h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 mb-4">
                      <span className="tabular-nums">{s.duration} min</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-on-surface font-medium">
                        <span className="material-symbols-outlined text-[15px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>
                          star
                        </span>
                        <span className="tabular-nums">{s.rating}</span>
                      </span>
                      <span>·</span>
                      <span className="text-primary font-medium">Verified</span>
                    </p>
                  </div>
                  <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                    <div>
                      <span className="block font-label-sm text-label-sm text-on-surface-variant">Starting at</span>
                      <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">{s.priceLabel}</span>
                    </div>
                    <Link
                      href="/book"
                      className="bg-primary-container text-on-primary font-label-lg text-label-lg px-5 py-2.5 rounded-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]"
                    >
                      Book
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
