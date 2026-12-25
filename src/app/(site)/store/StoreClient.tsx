"use client";

import Image from "next/image";
import posthog from "posthog-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dataMode, getPublicProducts, placeOrder, type AdminProductRow } from "@/lib/api";
import { OWNER_PHONE } from "@/lib/data";
import { cn, inr } from "@/lib/utils";

/* Premium store redesign — Apple DESIGN.md (getdesign.md) adapted to JK tokens.
   Reference: docs/design/store-apple/DESIGN.md · Plan: jk-store-premium-redesign-plan.md
   Logic (fetch/bag/checkout) unchanged; presentation only. */

const CATEGORY_LABELS: Record<string, string> = {
  Fitness: "Fitness & Essentials",
  Strength: "Strength",
  Recovery: "Recovery",
  Sports: "Sports",
  Rehab: "Rehab",
  mobility: "Mobility & Foam Rollers",
  bands: "Resistance Bands",
  supports: "Orthopedic Supports",
  kits: "Recovery Kits",
};

const BUNDLE_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAcN4t70i_SrQT2PyX8fLXRTWzn1WO9NOF-XFjXUDcM1DiLQZSKZSMrj9rxUOvBnmyXvmrzRShBushd1Z6K0aypym7qTwcN8-3ZKveyswi5oRomONg-SyAB8EkjOsfa41xHlJH7UKi9txvLwmoU9CpNIkg6Rp2QJueuA78wf3JZraAZyO84PcuNyx5NJAaYPxHuH0zTtjdAU5YDXf7VTONnn1j1GSHYOGrDQmhljaM";

const BUNDLE_ITEMS = [
  "High-density 45cm Foam Roller",
  "3-Tier Fabric Resistance Bands",
  "Natural Cork Myofascial Ball",
  "Printed Rehab Guidebook",
];

type BagItem = { id: string; name: string; qty: number; pricePaise: number };

export default function StoreClient() {
  const [products, setProducts] = useState<AdminProductRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [bag, setBag] = useState<BagItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [coName, setCoName] = useState("");
  const [coPhone, setCoPhone] = useState("");
  const [coBusy, setCoBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    getPublicProducts()
      .then((p) => {
        if (alive) setProducts(p);
      })
      .catch(() => {
        if (alive) setProducts([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (checkoutOpen) {
      const t = setTimeout(() => closeBtnRef.current?.focus(), 50);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setCheckoutOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener("keydown", onKey);
      };
    }
  }, [checkoutOpen]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    (products ?? []).forEach((p) => set.add(p.category));
    return ["all", ...Array.from(set)];
  }, [products]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (products ?? []).filter((p) => {
      const matchesCategory = category === "all" || p.category === category;
      const matchesQuery = !q || `${p.name} ${p.category} ${p.blurb ?? ""}`.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, query, category]);

  const bagCount = useMemo(() => bag.reduce((s, i) => s + i.qty, 0), [bag]);
  const bagTotal = useMemo(() => bag.reduce((s, i) => s + i.qty * i.pricePaise, 0), [bag]);

  const addToBag = useCallback((p: AdminProductRow) => {
    setBag((list) => {
      const existing = list.find((i) => i.id === p.id);
      if (existing) {
        if (existing.qty >= p.stock) return list;
        return list.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...list, { id: p.id, name: p.name, qty: 1, pricePaise: p.pricePaise }];
    });
    posthog.capture("product_added_to_bag", { product_id: p.id, product_name: p.name, category: p.category, price_inr: p.pricePaise / 100 });
    setToast(`${p.name} added to your bag`);
  }, []);

  const setQty = (id: string, qty: number) => {
    setBag((list) => {
      if (qty <= 0) return list.filter((i) => i.id !== id);
      const prod = (products ?? []).find((p) => p.id === id);
      const max = prod ? Math.max(1, prod.stock) : 99;
      return list.map((i) => (i.id === id ? { ...i, qty: Math.min(qty, max) } : i));
    });
  };

  const submitOrder = async () => {
    setCoBusy(true);
    try {
      if (dataMode() === "http") {
        await placeOrder({ name: coName, phone: coPhone, items: bag.map((i) => ({ id: i.id, qty: i.qty })), paymentMethod: "none" });
      }
      posthog.capture("store_order_placed", { item_count: bagCount, line_count: bag.length, total_inr: bagTotal / 100 });
      setToast("Order placed — our team will call to confirm delivery / pickup.");
      setBag([]);
      setCheckoutOpen(false);
      setCoName("");
      setCoPhone("");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setCoBusy(false);
    }
  };

  const pillClass = (active: boolean) =>
    active
      ? "bg-primary-container font-semibold text-on-primary shadow-sm"
      : "border border-outline-variant bg-surface-container-lowest font-medium text-on-surface-variant hover:border-primary hover:text-primary";

  const discountPct = (p: AdminProductRow) =>
    p.mrpPaise > p.pricePaise ? Math.round(((p.mrpPaise - p.pricePaise) / p.mrpPaise) * 100) : 0;

  return (
    <div>
      {/* 1) Hero tile — photography-first, chrome recedes (Apple product-tile-light) */}
      <section className="w-full bg-surface-container-lowest border-b border-outline-variant">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-6 pb-12 pt-12 md:pt-16 lg:grid-cols-2 lg:pb-16">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 font-label-sm text-label-sm font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="w-2 h-2 rounded-full bg-secondary" aria-hidden="true" />
              JK Home Fitcare Store · Rourkela
            </span>
            <h1 className="mt-4 font-display text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] text-on-surface md:text-[56px]">
              Gear our physiotherapists actually use.
            </h1>
            <p className="mt-5 font-body-lg text-body-lg text-on-surface-variant">
              Mobility tools, orthopedic supports and home-rehab essentials — hand-picked by our care team,
              stocked in Rourkela, and sized for you in studio.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#store-grid"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-primary-container px-7 text-label-lg font-semibold text-on-primary transition hover:bg-primary active:scale-[0.97]"
              >
                Shop the gear
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_downward</span>
              </a>
              <a
                href="#bundle"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest px-7 text-label-lg font-semibold text-on-surface transition hover:border-primary hover:text-primary active:scale-[0.97]"
              >
                Home Rehab Kit · ₹1,499
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-body-sm font-medium text-on-surface-variant" aria-label="Store guarantees">
              {[
                ["verified_user", "Physio-vetted gear"],
                ["inventory_2", "Genuine studio stock"],
                ["storefront", "Free studio pickup"],
              ].map(([icon, label]) => (
                <li key={label} className="inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[18px] text-primary" aria-hidden="true">{icon}</span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[18px] bg-surface-container-low shadow-[0_18px_50px_-12px_rgba(3,32,27,0.35)]">
              <Image
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                src={BUNDLE_IMG}
                alt="Home physiotherapy recovery kit flat-lay with foam roller, resistance bands, cork ball and carry pouch"
              />
            </div>
            <p className="mt-3 text-center font-label-sm text-label-sm text-on-surface-variant">
              The Home Rehab Starter Kit — our physio-curated 4-piece protocol.
            </p>
          </div>
        </div>
      </section>

      {/* 2) Sticky store sub-nav — categories · search · bag (Apple sub-nav-frosted) */}
      <div className="sticky top-16 z-40 border-b border-outline-variant bg-surface/85 backdrop-blur-md md:top-[72px]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center">
          <div aria-label="Gear categories" className="hide-scroll -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-0.5 lg:flex-1">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full px-4 font-label-lg text-label-lg transition active:scale-[0.97] ${pillClass(category === c)}`}
              >
                {c === "all" ? "All Gear" : CATEGORY_LABELS[c] ?? c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 lg:w-64 lg:flex-none">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px]" aria-hidden="true">
                search
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rollers, bands, braces…"
                aria-label="Search products"
                className="h-[44px] w-full rounded-full border border-outline-variant bg-surface-container-lowest pl-11 pr-4 font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              disabled={bagCount === 0}
              aria-label={bagCount === 0 ? "Your bag is empty" : `Open bag, ${bagCount} items`}
              className={cn(
                "inline-flex h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 font-label-lg text-label-lg font-semibold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
                bagCount > 0
                  ? "bg-primary-container text-on-primary hover:bg-primary"
                  : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant",
              )}
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">shopping_bag</span>
              Bag (<span className="tabular-nums">{bagCount}</span>)
            </button>
          </div>
        </div>
      </div>

      {/* 3) Featured bundle — dark tile (Apple product-tile-dark, JK inverse-surface) */}
      <section id="bundle" className="w-full scroll-mt-36 bg-surface px-4 py-10 sm:px-6 md:py-14">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 overflow-hidden rounded-[24px] bg-inverse-surface text-inverse-on-surface lg:grid-cols-2">
          <div className="relative min-h-[280px] lg:min-h-[440px]">
            <Image
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              src={BUNDLE_IMG}
              alt="Home physiotherapy recovery kit flat-lay with foam roller, resistance bands, cork ball and carry pouch"
            />
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest/95 px-3.5 py-1.5 font-label-sm text-label-sm font-semibold text-primary shadow-sm">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_awesome</span>
              Physio-Curated Bundle
            </span>
          </div>
          <div className="flex flex-col justify-between p-7 md:p-12">
            <div>
              <p className="font-label-sm text-label-sm font-semibold uppercase tracking-[0.14em] text-inverse-primary">
                Complete 4-piece home protocol
              </p>
              <h2 className="mt-3 font-display text-[32px] font-semibold leading-[1.12] tracking-[-0.015em] md:text-[40px]">
                Home Rehab Starter Kit
              </h2>
              <p className="mt-4 font-body-lg text-body-lg text-inverse-on-surface/80">
                Everything needed to continue your studio mobility and strength work between sessions — our
                medium-density EVA foam roller, 3-level fabric resistance loop set, cork trigger-point ball, and
                Dr. Anirudh&apos;s illustrated 15-minute daily recovery guide.
              </p>
              <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {BUNDLE_ITEMS.map((item) => (
                  <li key={item} className="flex items-center gap-2 font-body-sm text-body-sm">
                    <span className="material-symbols-outlined text-[19px] text-inverse-primary" aria-hidden="true">check_circle</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-10 flex flex-col gap-4 border-t border-inverse-on-surface/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="block font-label-sm text-label-sm text-inverse-on-surface/70">Bundle price</span>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="font-price-tabular text-[28px] font-bold tabular-nums">₹1,499</span>
                  <span className="font-body-md text-body-md tabular-nums text-inverse-on-surface/60 line-through">₹1,850</span>
                  <span className="rounded-full bg-inverse-on-surface/10 px-2.5 py-1 font-label-sm text-label-sm font-semibold text-inverse-primary">Save ₹351</span>
                </div>
              </div>
              <a
                href={`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent("Hi JK Home Fitcare, I'd like to enquire about the Home Rehab Starter Kit (₹1,499).")}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => setToast("Bundle availability — ask our team at pickup or via WhatsApp.")}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-surface-container-lowest px-7 font-label-lg text-label-lg font-semibold text-primary transition hover:bg-surface-container-low active:scale-[0.97]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chat</span>
                Enquire about the kit
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4) Product grid — store utility cards (Apple: 18px radius, hairline, image-first) */}
      <section id="store-grid" className="w-full scroll-mt-36 bg-surface">
        <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-2 sm:px-6 md:pb-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-label-sm text-label-sm font-semibold uppercase tracking-[0.14em] text-primary">The store</p>
              <h2 className="mt-2 font-display text-[30px] font-semibold leading-tight tracking-[-0.015em] text-on-surface md:text-[36px]">
                Clinical gear &amp; supports
              </h2>
            </div>
            <span className="font-body-sm text-body-sm tabular-nums text-on-surface-variant" aria-live="polite">
              {products === null ? "Loading…" : <>Showing {visible.length} item{visible.length === 1 ? "" : "s"}</>}
            </span>
          </div>

          {products === null ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-[18px] border border-outline-variant bg-surface-container-lowest">
                  <div className="shimmer aspect-[4/3]" />
                  <div className="space-y-3 p-5">
                    <div className="shimmer h-3 w-1/3 rounded-full" />
                    <div className="shimmer h-5 w-3/4 rounded-full" />
                    <div className="shimmer h-4 w-full rounded-full" />
                    <div className="shimmer h-[44px] w-full rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {visible.map((p) => {
                const out = p.stock <= 0;
                const low = !out && p.stock < 10;
                const off = discountPct(p);
                return (
                  <article
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-[18px] border border-outline-variant bg-surface-container-lowest transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_20px_45px_-18px_rgba(3,32,27,0.28)]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface-container-low">
                      {p.imageUrl ? (
                        <Image
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          className="object-cover transition duration-500 group-hover:scale-[1.05]"
                          src={p.imageUrl}
                          alt={p.name}
                        />
                      ) : (
                        <div
                          className="flex h-full w-full flex-col items-center justify-center gap-3"
                          style={{ background: p.tint ?? "var(--color-surface-container-low)" }}
                          aria-hidden="true"
                        >
                          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-container-lowest/90 font-display text-[28px] font-semibold text-primary shadow-sm">
                            {p.name.trim().charAt(0).toUpperCase() || "J"}
                          </span>
                          <span className="material-symbols-outlined text-[22px] text-primary/60">fitness_center</span>
                        </div>
                      )}
                      {off > 0 && !out && (
                        <span className="absolute left-3 top-3 rounded-full bg-surface-container-lowest/95 px-2.5 py-1 font-label-sm text-label-sm font-bold text-secondary shadow-sm">
                          {off}% off
                        </span>
                      )}
                      {out && (
                        <span className="absolute inset-0 flex items-center justify-center bg-on-surface/50 font-label-lg text-label-lg font-semibold text-surface">
                          Out of stock
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <span className="font-label-sm text-label-sm font-semibold uppercase tracking-[0.12em] text-primary">
                        {CATEGORY_LABELS[p.category] ?? p.category}
                      </span>
                      <h3 className="mt-1.5 line-clamp-2 min-h-[3.25rem] font-headline-sm text-headline-sm leading-snug text-on-surface">
                        {p.name}
                      </h3>
                      {p.blurb && (
                        <p className="mt-1 line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{p.blurb}</p>
                      )}
                      <p className="mb-4 mt-3 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
                        <span
                          aria-hidden="true"
                          className={cn("h-2 w-2 rounded-full", out ? "bg-outline" : low ? "bg-secondary" : "bg-primary")}
                        />
                        {low ? (
                          <span className="font-semibold text-secondary">Only {p.stock} left in studio</span>
                        ) : out ? (
                          "Restocking soon"
                        ) : (
                          "In stock — ready today"
                        )}
                      </p>
                      <div className="mt-auto flex items-end justify-between gap-3 border-t border-outline-variant pt-4">
                        <div className="min-w-0">
                          <span className="block truncate font-price-tabular text-[20px] font-bold tabular-nums text-on-surface">
                            {inr(p.pricePaise / 100)}
                          </span>
                          {p.mrpPaise > p.pricePaise && (
                            <span className="font-body-sm text-body-sm tabular-nums text-outline line-through">
                              {inr(p.mrpPaise / 100)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => addToBag(p)}
                          disabled={out}
                          aria-label={out ? `${p.name} is out of stock` : `Add ${p.name} to bag`}
                          className="inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary-container px-5 font-label-lg text-label-lg font-semibold text-on-primary transition hover:bg-primary active:scale-[0.96] disabled:cursor-not-allowed disabled:border disabled:border-outline-variant disabled:bg-transparent disabled:text-on-surface-variant"
                        >
                          <span className="material-symbols-outlined text-[19px]" aria-hidden="true">{out ? "notifications_off" : "add"}</span>
                          {out ? "Sold out" : "Add"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {visible.length === 0 && (
                <div className="col-span-full rounded-[18px] border border-outline-variant bg-surface-container-lowest px-6 py-14 text-center">
                  <span className="material-symbols-outlined text-[44px] text-on-surface-variant" aria-hidden="true">search_off</span>
                  <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">No gear matches that search</p>
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                    Try a different keyword — or ask us on{" "}
                    <a
                      className="font-semibold text-primary underline underline-offset-2"
                      href={`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent("Hi JK Home Fitcare, I'm looking for a product from your store.")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>{" "}
                    and we&apos;ll check studio stock for you.
                  </p>
                  <button
                    type="button"
                    onClick={() => { setQuery(""); setCategory("all"); }}
                    className="mt-5 inline-flex min-h-[44px] items-center rounded-full border border-outline-variant px-6 font-label-lg text-label-lg font-semibold text-primary transition hover:border-primary active:scale-[0.97]"
                  >
                    Clear search &amp; filters
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 5) Trust band — circular proof badges on parchment (Oura-inspired pacing, JK colors) */}
      <section className="w-full bg-surface">
        <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 md:pb-20">
          <div className="rounded-[24px] bg-surface-container-low px-6 py-10 md:px-10 md:py-12">
            <p className="text-center font-label-sm text-label-sm font-semibold uppercase tracking-[0.14em] text-primary">
              Buy with confidence
            </p>
            <h2 className="mt-2 text-center font-display text-[28px] font-semibold tracking-[-0.015em] text-on-surface md:text-[34px]">
              Studio stock, clinician guidance, zero guesswork.
            </h2>
            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
              {[
                {
                  icon: "local_shipping",
                  title: "Same-day Rourkela delivery",
                  body: "Order before 2:00 PM for evening doorstep delivery across Civil Township, Chhend, and Sector areas.",
                },
                {
                  icon: "storefront",
                  title: "Free studio pickup",
                  body: "Collect your gear at our Civil Township reception desk — before or after your physiotherapy session.",
                },
                {
                  icon: "verified_user",
                  title: "Clinician-guided fit",
                  body: "Not sure which resistance level or brace size fits best? Our care team will size it for you at pickup.",
                },
              ].map((item) => (
                <div key={item.title} className="flex flex-col items-center text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary shadow-sm">
                    <span className="material-symbols-outlined text-[26px]" aria-hidden="true">{item.icon}</span>
                  </span>
                  <h3 className="mt-4 font-headline-sm text-headline-sm text-on-surface">{item.title}</h3>
                  <p className="mt-1.5 max-w-xs font-body-sm text-body-sm text-on-surface-variant">{item.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Fit-help strip */}
          <div className="mt-5 flex flex-col items-start justify-between gap-5 rounded-[24px] border border-outline-variant bg-surface-container-lowest p-7 md:flex-row md:items-center md:p-8">
            <div className="max-w-xl">
              <h3 className="font-display text-[24px] font-semibold tracking-[-0.01em] text-on-surface">
                Not sure which size or resistance level?
              </h3>
              <p className="mt-1.5 font-body-md text-body-md text-on-surface-variant">
                Tell us what you&apos;re recovering from and we&apos;ll recommend the right gear — no obligation to buy.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://wa.me/${OWNER_PHONE}?text=${encodeURIComponent("Hi JK Home Fitcare, I need help choosing the right gear from your store.")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-primary-container px-7 font-label-lg text-label-lg font-semibold text-on-primary transition hover:bg-primary active:scale-[0.97]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">chat</span>
                Ask on WhatsApp
              </a>
              <a
                href="tel:+919776414450"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-outline-variant px-7 font-label-lg text-label-lg font-semibold text-on-surface transition hover:border-primary hover:text-primary active:scale-[0.97]"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">call</span>
                Call the studio
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Bag Button */}
      {bagCount > 0 && !checkoutOpen && (
        <button
          type="button"
          onClick={() => setCheckoutOpen(true)}
          aria-label={`Open bag, ${bagCount} items, total ${inr(bagTotal / 100)}. Checkout.`}
          className="fixed bottom-5 left-1/2 z-50 inline-flex min-h-[52px] -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-inverse-surface px-6 font-label-lg text-label-lg font-semibold text-inverse-on-surface shadow-[0_18px_40px_-10px_rgba(3,32,27,0.5)] transition hover:bg-primary active:scale-[0.97] sm:left-6 sm:translate-x-0"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">shopping_bag</span>
          Bag ({bagCount}) · {inr(bagTotal / 100)} · Checkout
        </button>
      )}

      {/* Checkout Drawer */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-on-surface/50 backdrop-blur-sm sm:items-center" onClick={() => setCheckoutOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Your bag and checkout"
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-[24px] bg-surface p-6 shadow-2xl sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Your bag ({bagCount})</h3>
              <button ref={closeBtnRef} className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setCheckoutOpen(false)} aria-label="Close bag">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            {bag.length === 0 ? (
              <p className="py-8 text-center font-body-sm text-body-sm text-on-surface-variant">Your bag is empty.</p>
            ) : (
              <>
                <ul className="mb-5 space-y-3">
                  {bag.map((i) => (
                    <li key={i.id} className="rounded-[18px] border border-outline-variant bg-surface-container-lowest p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0 truncate font-body-md text-body-md text-on-surface">{i.name}</span>
                        <span className="shrink-0 font-label-lg text-label-lg text-on-surface tabular-nums">{inr((i.pricePaise * i.qty) / 100)}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-md border border-outline-variant">
                          <button type="button" aria-label={`Decrease quantity of ${i.name}`} onClick={() => setQty(i.id, i.qty - 1)} className="flex h-8 w-8 items-center justify-center font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">−</button>
                          <span className="w-8 text-center font-label-lg text-label-lg text-on-surface tabular-nums">{i.qty}</span>
                          <button type="button" aria-label={`Increase quantity of ${i.name}`} onClick={() => setQty(i.id, i.qty + 1)} className="flex h-8 w-8 items-center justify-center font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">+</button>
                        </div>
                        <button type="button" className="font-label-sm text-label-sm text-error transition-colors hover:underline" onClick={() => setQty(i.id, 0)}>Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mb-5 flex items-center justify-between border-t border-outline-variant pt-3">
                  <span className="font-label-lg text-label-lg text-on-surface">Total</span>
                  <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{inr(bagTotal / 100)}</span>
                </div>
                <div className="space-y-3">
                  <input className="input" placeholder="Your name" value={coName} onChange={(e) => setCoName(e.target.value)} aria-label="Name" />
                  <input className="input" type="tel" inputMode="numeric" placeholder="Mobile number" value={coPhone} onChange={(e) => setCoPhone(e.target.value)} aria-label="Mobile number" />
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Same-day delivery (before 2 PM) or free studio pickup — our team will confirm by phone.
                  </p>
                  <button
                    onClick={submitOrder}
                    disabled={coName.trim().length < 2 || coPhone.replace(/\D/g, "").length < 10 || coBusy}
                    className="min-h-[48px] w-full rounded-full bg-primary-container px-4 font-label-lg text-label-lg font-semibold text-on-primary transition hover:bg-primary active:scale-[0.98] disabled:opacity-45"
                  >
                    {coBusy ? "Placing order…" : `Place order · ${inr(bagTotal / 100)}`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[70] inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-lg">
          <span className="material-symbols-outlined text-inverse-primary text-[20px]">check_circle</span>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}
