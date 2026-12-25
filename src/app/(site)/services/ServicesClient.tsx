"use client";

import ArrowFillButton from "@/components/ui/arrow-fill-button";
import {
  CHART_GROUPS,
  SERVICES,
  type Mode,
  type Service,
  type ServiceCategory,
} from "@/lib/data";
import { inr } from "@/lib/utils";
import { useMemo, useState } from "react";

const MODE_SHORT: Record<Mode, string> = {
  home: "Home",
  centre: "JK Centre",
  hospital: "Hospital",
};

const GROUP_ORDER: string[] = [
  "core",
  "yoga",
  "massage",
  "endocrine",
  "weight",
  "kriya",
  "hydro",
  "rehab",
  "pregnancy",
  "mental",
  "misc",
];

const GROUP_LABELS: Record<string, string> = {
  core: "Everyday Services",
  yoga: "Yoga Fitness Classes",
  massage: "Massage Therapy",
  endocrine: "Yogic Therapy — Endocrine Health",
  weight: "Weight Management",
  kriya: "Yogic Cleansing (Shatkarma)",
  hydro: "Hydro & Water Therapy",
  rehab: "Rehabilitation Packages",
  pregnancy: "Pregnancy & Postpartum",
  mental: "Stress & Mental Wellness",
  misc: "Specialised Therapies",
};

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

export default function ServicesClient() {
  const [category, setCategory] = useState<"all" | ServiceCategory>("all");
  const [sort, setSort] = useState<SortMode>("recommended");

  const servicesByGroup = useMemo(() => {
    const map = new Map<string, Service[]>();
    for (const s of SERVICES) {
      if (category !== "all" && s.category !== category) continue;
      const key = s.group ?? "core";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [category]);

  const sortServices = (list: Service[]) =>
    [...list].sort((a, b) => (sort === "price-asc" ? a.price - b.price : 0));

  return (
    <div className="w-full max-w-7xl mx-auto px-6 pt-10 pb-20">
      {/* Header */}
      <section className="mb-14 text-center">
        <div className="max-w-3xl mx-auto">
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
                className={`font-label-lg text-label-lg px-4 py-2 rounded-full border transition-colors duration-200 ${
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
                className={`font-label-lg text-label-lg px-4 py-2 rounded-full border transition-colors duration-200 ${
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

      {/* Pricing chart: one section per service group, each service bookable */}
      <section aria-label="Services and prices">
        {GROUP_ORDER.map((groupKey) => {
          const list = sortServices(servicesByGroup.get(groupKey) ?? []);
          if (list.length === 0) return null;
          const groupMeta =
            groupKey === "core"
              ? { emoji: "🌿" }
              : CHART_GROUPS[groupKey as keyof typeof CHART_GROUPS];
          return (
            <section key={groupKey} className="mb-16">
              <div className="flex items-center gap-2.5 mb-6">
                <span className="text-2xl">{groupMeta.emoji}</span>
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  {GROUP_LABELS[groupKey]}
                </h2>
                <p className="ml-auto font-body-sm text-body-sm text-on-surface-variant">
                  {list.length} services
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {list.map((s) => (
                  <article
                    key={s.id}
                    className="border border-outline-variant rounded-xl bg-surface-container-lowest overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-surface-container-low">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="w-full h-full object-cover" src={s.image} alt={s.name} />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          <span className="bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm px-2.5 py-1 rounded-full">
                            {s.category}
                          </span>
                          {s.modes.map((mode) => (
                            <span
                              key={mode}
                              className="bg-surface-container-low text-on-surface font-label-sm text-label-sm px-2.5 py-1 rounded-full"
                            >
                              {MODE_SHORT[mode]}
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
                          <span className="tabular-nums">{s.duration}</span>
                          <span>min</span>
                        </p>
                      </div>
                      <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                        <div>
                          <span className="block font-label-sm text-label-sm text-on-surface-variant">
                            Price
                          </span>
                          <span className="font-price-tabular text-price-tabular text-on-surface tabular-nums">
                            {inr(s.price)}
                          </span>
                        </div>
                        <ArrowFillButton
                          btnText="Book"
                          href={`/book?service=${s.id}`}
                          size="sm"
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </section>
    </div>
  );
}
