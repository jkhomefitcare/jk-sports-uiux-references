"use client";

import Image from "next/image";
import posthog from "posthog-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dataMode, getPublicProducts, placeOrder, type AdminProductRow } from "@/lib/api";
import { cn, inr } from "@/lib/utils";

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
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low";

  const discountPct = (p: AdminProductRow) =>
    p.mrpPaise > p.pricePaise ? Math.round(((p.mrpPaise - p.pricePaise) / p.mrpPaise) * 100) : 0;

  return (
    <div>
      {/* 1) Store Header with Search & Bag */}
      <section className="w-full max-w-7xl mx-auto px-6 pt-10 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 font-label-sm text-label-sm text-primary mb-3">
              <span className="w-2 h-2 rounded-full bg-secondary"></span>
              Rourkela Studio Apothecary &amp; Gear
            </span>
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile md:font-headline-lg md:text-headline-lg text-on-surface mb-3">
              Wellness &amp; Recovery Gear
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant">
              Clinically vetted mobility tools, orthopedic supports, and home rehab essentials selected by our
              physiotherapists.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-72">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                search
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search rollers, bands, braces..."
                aria-label="Search products"
                className="w-full pl-11 pr-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
              />
            </div>
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              disabled={bagCount === 0}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg transition-colors hover:bg-surface-container-low disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-primary text-[20px]">shopping_bag</span>
              <span>
                Bag (<span className="tabular-nums">{bagCount}</span>)
              </span>
            </button>
          </div>
        </div>
        <div aria-label="Gear categories" role="tablist" className="flex flex-wrap items-center gap-2.5 mt-8">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-full font-label-lg text-label-lg transition-colors duration-200 ${pillClass(category === c)}`}
            >
              {c === "all" ? "All Gear" : CATEGORY_LABELS[c] ?? c}
            </button>
          ))}
        </div>
      </section>

      {/* 2) Featured Bundle Card */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-10">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px] bg-surface-container-low">
            <Image
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              src={BUNDLE_IMG}
              alt="Home physiotherapy recovery kit flat-lay with foam roller, resistance bands, cork ball and carry pouch"
            />
            <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm">
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              Physio-Curated Bundle
            </span>
          </div>
          <div className="lg:col-span-6 p-6 md:p-10 flex flex-col justify-between">
            <div>
              <p className="font-label-sm text-label-sm text-secondary mb-2">Complete 4-Piece Home Protocol</p>
              <h2 className="font-headline-md text-headline-md text-on-surface mb-3">Home Rehab Starter Kit</h2>
              <p className="font-body-md text-body-md text-on-surface-variant mb-6">
                Everything needed to continue your studio mobility and strength work between sessions. Includes our
                medium-density EVA foam roller, 3-level fabric resistance loop set, cork trigger-point ball, and Dr.
                Anirudh&apos;s illustrated 15-minute daily recovery guide.
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
                {BUNDLE_ITEMS.map((item) => (
                  <li key={item} className="flex items-center gap-2 font-body-sm text-body-sm text-on-surface">
                    <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-outline-variant">
              <div>
                <span className="font-label-sm text-label-sm text-on-surface-variant block">Bundle Price</span>
                <div className="flex items-baseline gap-2.5">
                  <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">₹1,499</span>
                  <span className="font-body-sm text-body-sm text-outline line-through tabular-nums">₹1,850</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setToast("Bundle availability — ask our team at pickup or via WhatsApp.")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[20px]">chat</span>
                Enquire about Bundle
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3) Product Grid */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Clinical Gear &amp; Supports</h2>
          <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
            Showing {visible.length} item{visible.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visible.map((p) => {
            const out = p.stock <= 0;
            const low = !out && p.stock < 10;
            const off = discountPct(p);
            return (
              <article
                key={p.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden mb-4 bg-surface-container-low">
                    {p.imageUrl ? (
                      <Image fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover" src={p.imageUrl} alt={p.name} />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center" style={{ background: p.tint ?? "var(--color-surface-container-low)" }}>
                        <span className="text-[56px]">{p.emoji || "🛍️"}</span>
                      </div>
                    )}
                    {off > 0 && !out && (
                      <span className="absolute top-3 left-3 rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">
                        {off}% off
                      </span>
                    )}
                    {out && (
                      <span className="absolute inset-0 flex items-center justify-center bg-on-surface/45 font-label-lg text-label-lg text-surface">
                        Out of stock
                      </span>
                    )}
                  </div>
                  <span className="font-label-sm text-label-sm text-primary block mb-1">{CATEGORY_LABELS[p.category] ?? p.category}</span>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1.5">{p.name}</h3>
                  {p.blurb && <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">{p.blurb}</p>}
                  <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">
                    {low ? <span className="font-semibold text-tertiary">Only {p.stock} left</span> : out ? "Restocking soon" : "In stock"}
                  </p>
                </div>
                <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
                  <div>
                    <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{inr(p.pricePaise / 100)}</span>
                    {p.mrpPaise > p.pricePaise && (
                      <span className="ml-2 font-body-sm text-body-sm text-outline line-through tabular-nums">{inr(p.mrpPaise / 100)}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => addToBag(p)}
                    disabled={out}
                    aria-label={`Add ${p.name} to bag`}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    Add
                  </button>
                </div>
              </article>
            );
          })}
          {visible.length === 0 && (
            <div className="col-span-full rounded-xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
              <span className="material-symbols-outlined text-[44px] text-on-surface-variant">search_off</span>
              <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">No gear matches</p>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Try a different search or category.</p>
            </div>
          )}
        </div>
      </section>

      {/* 4) Delivery Info Strip */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-16">
        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0 text-primary">
              <span className="material-symbols-outlined">local_shipping</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Same-Day Rourkela Delivery</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Order before 2:00 PM for evening doorstep delivery across Civil Township, Chhend, and Sector areas.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0 text-primary">
              <span className="material-symbols-outlined">storefront</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Free Studio Pickup</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Collect your gear directly at our Civil Township reception desk before or after your physiotherapy session.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center shrink-0 text-primary">
              <span className="material-symbols-outlined">verified_user</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1">Clinician-Guided Fit</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Not sure which resistance level or brace size fits best? Our care team will size it for you at pickup.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Bag Button */}
      {bagCount > 0 && !checkoutOpen && (
        <button
          type="button"
          onClick={() => setCheckoutOpen(true)}
          className="fixed bottom-6 left-6 z-50 inline-flex items-center gap-2 rounded-full bg-primary-container px-5 py-3 font-label-lg text-label-lg text-on-primary shadow-lg transition-all duration-200 hover:bg-primary active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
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
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-2xl sm:rounded-2xl"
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
                    <li key={i.id} className="rounded-lg border border-outline-variant bg-surface-container-lowest p-3">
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
                    className="w-full rounded-lg bg-primary-container px-4 py-3 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45"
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
