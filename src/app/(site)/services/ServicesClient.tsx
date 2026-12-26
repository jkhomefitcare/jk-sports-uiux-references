"use client";

import { useMemo, useState } from "react";
import ArrowFillButton from "@/components/ui/arrow-fill-button";
import Reveal from "@/components/Reveal";
import { type AdminServiceRow } from "@/lib/api";
import { inr } from "@/lib/utils";
import { type Mode, type ServiceCategory } from "@/lib/data";

const MODE_SHORT: Record<Mode, string> = {
  home: "Home",
  centre: "JK Centre",
  hospital: "Hospital",
};

// Category comes from the admin-controlled DB column; the keyword guess
// below is only a safety net for rows saved before the column existed.
function categoryFor(s: AdminServiceRow): ServiceCategory {
  if (s.category) return s.category as ServiceCategory;
  const name = s.name;
  const n = name.toLowerCase();
  if (n.includes("yoga")) return "Yoga";
  if (n.includes("massage")) return "Massage";
  if (n.includes("physio") || n.includes("rehab") || n.includes("rehabilitation")) return "Rehab";
  if (n.includes("weight") || n.includes("strength") || n.includes("training") || n.includes("sport")) return "Fitness";
  if (n.includes("pregnan") || n.includes("postpartum") || n.includes("pelvic")) return "Pregnancy";
  if (n.includes("anxiety") || n.includes("stress") || n.includes("insomnia") || n.includes("depression") || n.includes("migraine") || n.includes("mental")) return "Mental Health";
  if (n.includes("steam") || n.includes("sauna") || n.includes("hydro") || n.includes("kriya") || n.includes("mud") || n.includes("shirodhara")) return "Therapy";
  return "Therapy";
}

const CATEGORY_FILTERS: { key: "all" | ServiceCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Yoga", label: "Yoga" },
  { key: "Massage", label: "Massage" },
  { key: "Therapy", label: "Therapy" },
  { key: "Rehab", label: "Rehab" },
  { key: "Pregnancy", label: "Pregnancy" },
  { key: "Mental Health", label: "Mental health" },
  { key: "Fitness", label: "Fitness" },
];

type SortMode = "recommended" | "price-asc";

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "recommended", label: "As listed" },
  { value: "price-asc", label: "Price: Low to High" },
];

interface Props {
  initialServices: AdminServiceRow[];
}

export default function ServicesClient({ initialServices }: Props) {
  const [category, setCategory] = useState<"all" | ServiceCategory>("all");
  const [sort, setSort] = useState<SortMode>("recommended");

  const filtered = useMemo(() => {
    return initialServices.filter((s) => category === "all" || categoryFor(s) === category);
  }, [initialServices, category]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => (sort === "price-asc" ? a.pricePaise - b.pricePaise : 0));
  }, [filtered, sort]);

  return (
    <div className="w-full max-w-7xl mx-auto px-6 pt-10 pb-20">
      {/* Header */}
      <section className="mb-14 text-center">
        <div className="max-w-3xl mx-auto">
          <Reveal enter>
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">
              Services & Pricing
            </span>
            <h1 className="mt-4 font-headline-lg text-headline-lg text-on-surface">
              All Services & Prices in Rourkela
            </h1>
            <p className="mt-4 font-body-lg text-body-lg text-on-surface-variant max-w-xl mx-auto">
              Transparent INR pricing, no hidden fees. Pick a service, book your slot, and a verified
              therapist comes to your home, our JK Centre, or the hospital. For multi-session
              packages, our team schedules all sessions after booking.
            </p>
          </Reveal>
          <div
            aria-label="Service category filters"
            className="mt-6 flex flex-wrap justify-center gap-2.5"
            role="group"
          >
            {CATEGORY_FILTERS.map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => setCategory(pill.key)}
                className={`font-label-lg text-label-lg px-4 py-2 rounded-full border ${
                  category === pill.key
                    ? "bg-primary-container text-on-primary border-primary"
                    : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-center gap-3">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSort(opt.value)}
                className={`font-label-lg text-label-lg px-4 py-2 rounded-full border ${
                  sort === opt.value
                    ? "bg-primary-container text-on-primary border-primary"
                    : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing grid: one card per service, each bookable */}
      {sorted.length === 0 ? (
        <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
          <p className="font-body-lg text-body-lg text-on-surface-variant">No services available right now. Check back soon.</p>
        </section>
      ) : (
        <section aria-label="Services and prices">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {sorted.map((s) => (
              <article
                key={s.id}
                className="border border-outline-variant rounded-xl bg-surface-container-lowest overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container-low">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="w-full h-full object-cover" src={s.imageUrl} alt={s.name} />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className="bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm px-2.5 py-1 rounded-full">
                        {categoryFor(s)}
                      </span>
                      {s.isOffer && (
                        <span className="bg-clay text-white font-label-sm text-label-sm px-2.5 py-1 rounded-full">
                          Offer
                        </span>
                      )}
                      {s.modes.map((mode) => (
                        <span
                          key={mode}
                          className="bg-surface-container-low text-on-surface font-label-sm text-label-sm px-2.5 py-1 rounded-full"
                        >
                          {MODE_SHORT[mode as Mode]}
                        </span>
                      ))}
                    </div>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1.5">
                      {s.name}
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant mb-4 line-clamp-2">
                      {s.tagline}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1.5 mb-5">
                      <span className="tabular-nums">{s.durationMin}</span>
                      <span>min</span>
                    </p>
                  </div>
                  <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                    <div>
                      <span className="block font-label-sm text-label-sm text-on-surface-variant">
                        Price
                      </span>
                      <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">
                        {inr(s.pricePaise / 100)}
                      </span>
                    </div>
                    {!s.active ? (
                      <span className="rounded-full bg-tertiary-fixed px-3 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">
                        Inactive
                      </span>
                    ) : (
                      <ArrowFillButton
                        btnText="Book"
                        href={`/book?service=${s.slug ?? s.id}`}
                        size="sm"
                      />
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
