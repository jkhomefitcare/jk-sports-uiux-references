"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { dataMode, placeOrder } from "@/lib/api";

type Product = {
  name: string;
  category: string;
  categoryLabel: string;
  priceLabel: string;
  blurb: string;
  alt: string;
  img: string;
};

const PRODUCTS: Product[] = [
  {
    name: "Textured Myofascial Roller",
    category: "mobility",
    categoryLabel: "Mobility & Foam Rollers",
    priceLabel: "₹899",
    blurb: "Recommended by Dr. Anirudh for IT-band & thoracic spine release.",
    alt: "A minimalist studio product photograph of a forest-green textured EVA foam roller resting on a clean off-white stone plinth.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCRUllrUOGi41aq1INNpNAEnHPxK6BNgesPO41YFN-F3njOlasuthAHObrD0iNUkqsrY7q9xIEI90jUoyJg_XrTZnq0_5AmfgxH-JSXronw5vWL1lxFBEQDlwjogInDVmCGOKT3uk1d0szv42Au43n_D4PlzGozO99drcxoJgxJDYEa-l9PUzQ-NSLkLgRBwxZ5oZLVC5GBnCHyJIQjGbMWEA1kZoWy34k65U4k97w",
  },
  {
    name: "Patella Stabilizer Knee Sleeve",
    category: "supports",
    categoryLabel: "Orthopedic Supports",
    priceLabel: "₹749",
    blurb: "Recommended by Dr. Anirudh for knee rehab and runner's knee.",
    alt: "A clean studio product photograph of a breathable charcoal-and-sage knit orthopedic knee compression sleeve with side stabilizers, neatly folded on a warm cream surface.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuDYQoogO_P5A60mnN9Xhveo7PYAnPAC0BS4CE5cAS0Ezn_nHvmrhV3IC06e7USUg2C5nyXntJoHt2MWKHOkIgHxscliCMuVXzNZKQZkuL_BNn7HrGrIP0OM6LcyFy14ceLd0xUCS2o9T7iJcw-Tpm7bww9aFXxx-eCpXZJZBDLxMtl1Gbjo0VTb_1qO4mCTrR_z-GXSbsp_qki8DouvdhrxQgvmUFpLMcOEA_MEelU",
  },
  {
    name: "Fabric Glute & Hip Loop Set",
    category: "bands",
    categoryLabel: "Resistance Bands",
    priceLabel: "₹599",
    blurb: "Ideal for post-ACL hip activation & non-slip lower-body rehab.",
    alt: "A studio product photograph of three graduated woven fabric resistance bands in muted sage, forest green, and warm sand tones, neatly coiled side by side on a crisp white surface.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBkGB73qo24woNc9Njlfgwm3JBeVpi7ArstgNFM-3j2ImoGYmNlOXmpI7KkqToXDmEXchv8esWc0GwIvEPRsVkhuAgoDmGNxEPxCfD7Kjk26gkj96uZrBMbY3S_AkzwTNFXF2CQvibWzQwZV8fnVaX9nZ78y5KhJ6xmDki4gLr8heFzJ7g9GGJA0l4-B_D4qUbn26IzbNvM4hTWNrXEG8QbqwmCgvagjymt_ML3-tU",
  },
  {
    name: "Cork Cervical Peanut Ball",
    category: "mobility",
    categoryLabel: "Mobility & Foam Rollers",
    priceLabel: "₹449",
    blurb: "Prescribed for desk-posture neck tension & paraspinal release.",
    alt: "An editorial close-up photograph of a natural cork double-lacrosse peanut massage ball resting on a pale mint-cream linen cloth.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuAqgY87_O_E3kYBk18Y32ueFyqq1eNrWhEA06ZkiMpdV1a9H08IhfjNI0r29m0SHhazCYJzUtm0yV6evt6h4HrjjwM65piafuLG0jvH8fDBF0Vkak5B8aeVSr3kY_REB43OUlxU_tVBLch5f42WEdu8b4Huv66mO4m-odpol2MD1oDGC-eX5FhDf0eSfRBstGSSmYiEUYRHV4yITU_PmCMXlTKX3Vd_VJUa1fAfa6U",
  },
  {
    name: "Shoulder Rehab Flat Band (2m)",
    category: "bands",
    categoryLabel: "Resistance Bands",
    priceLabel: "₹349",
    blurb: "Recommended by Coach Meera for rotator cuff & scapular control.",
    alt: "A clean studio photograph of a 2-meter latex-free physiotherapy flat resistance band in deep forest teal, draped softly over a white ceramic tray.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuC4gsbgyVpf2_FnFxyL2KQgqpam7csZbcVu3V_eDDlranToW0xaDSZBT5Lz8vlKH11aJ9qb55JwNrhVDmmc5vW0mPlPBtBLIjNOGFxPp-ozlpMsMCH9J_wcNClYCGUyREI8Ed7E4cLYL1F-L3CVjSf3QodZvf4YjfF0vy-UAp1BhhdkSnEb0tNPA7-lGnM2nFAt-FJ0Bjo40r2_9mqXDAVW_tVwD6ri5V16FejRjhs",
  },
  {
    name: "Ergonomic Wrist & Thumb Brace",
    category: "supports",
    categoryLabel: "Orthopedic Supports",
    priceLabel: "₹549",
    blurb: "Stabilizes racquet-sport wrist strain and carpal tunnel flare-ups.",
    alt: "A studio product photograph of a minimalist ergonomic wrist and thumb support brace in muted slate-green neoprene, placed on a clean off-white surface.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCSrMWyLmJEUEQAYWlBWRnk6mqM7ul7cYM2l7Gl8Cdrru22YdXBLwx5oKsMXxJmWEAV-Y0glR0nxh1u-JhlFLXFmZTh_bh33aUbZv8f-Jum8H-7sSG5gh7xH4scytgxwcS4yETB-sl85SVLearHZChGFrP3XU0wO_2ul0ph4J-RMO0dnVYLqeu856ZKBmH34u6BhLWt1pJR3pC3kbS6I86LTfkjJB0WAcFluw5nbNo",
  },
  {
    name: "Hot & Cold Joint Wrap Kit",
    category: "kits",
    categoryLabel: "Recovery Kits",
    priceLabel: "₹649",
    blurb: "Contrast therapy sleeve for acute ankle sprains & post-run swelling.",
    alt: "An editorial studio photograph of a reusable hot-and-cold gel therapy pack wrapped in a soft sage-green cotton compression sleeve, resting on a warm cream surface.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCkb2BNWx9f2eAJCzi0AGHJmeku1paofDeO1_XERTfyQIHq_q1e2juMU6awbp0rRsyMrUZ0-BOfrpXr46rT5Nke3jn274fHYbkkLw1_zAUuVYTk4uWmIHn0QsmAbMkE5ifNYNTGLJ4gx9hTWCph992X09Z-yocRFd2J4wv7for4K6jONQRzIjeL7WXIoGLu4RjRaULKMJ9fd0oNglEwkjPqTWDtH6jiIt3ZrMzwekM",
  },
  {
    name: "Plantar Arch Support Insoles",
    category: "supports",
    categoryLabel: "Orthopedic Supports",
    priceLabel: "₹699",
    blurb: "Recommended by Dr. Anirudh for plantar fasciitis & flat-foot gait.",
    alt: "A clean studio photograph of a pair of contoured cork-and-EVA arch support insoles with deep forest-green top cloth, arranged neatly on a white surface.",
    img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBe6rB_HMC22x7HqmLWKxYwSHCDvMorm9XUPjU1gj2NVzOWEWTlJjLeoCcsZywi7SUWZ2bgF7yWI44C7r9A5gFMthK6UsTz49PDwDpeocX7it1eRHQmdZR_lZ-VACWMxgX0jQhcsGoYpBswv7u9lHMCyZmTZN3-hJoJLFeT2HdPmyoZvpKaMiMeXLDnHfkb7m_JszqojhX-MjxOB98FrT83Q-JPCOPYUtCSnanV08E",
  },
];

const BUNDLE_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAcN4t70i_SrQT2PyX8fLXRTWzn1WO9NOF-XFjXUDcM1DiLQZSKZSMrj9rxUOvBnmyXvmrzRShBushd1Z6K0aypym7qTwcN8-3ZKveyswi5oRomONg-SyAB8EkjOsfa41xHlJH7UKi9txvLwmoU9CpNIkg6Rp2QJueuA78wf3JZraAZyO84PcuNyx5NJAaYPxHuH0zTtjdAU5YDXf7VTONnn1j1GSHYOGrDQmhljaM";

const CATEGORIES = [
  { key: "all", label: "All Gear" },
  { key: "mobility", label: "Mobility & Foam Rollers" },
  { key: "bands", label: "Resistance Bands" },
  { key: "supports", label: "Orthopedic Supports" },
  { key: "kits", label: "Recovery Kits" },
];

const BUNDLE_ITEMS = [
  "High-density 45cm Foam Roller",
  "3-Tier Fabric Resistance Bands",
  "Natural Cork Myofascial Ball",
  "Printed Rehab Guidebook",
];

export default function StoreClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [bagCount, setBagCount] = useState(0);
  const [bagList, setBagList] = useState<{ id: string; qty: number }[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [coName, setCoName] = useState("");
  const [coPhone, setCoPhone] = useState("");
  const [coBusy, setCoBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  const addToBag = (name: string) => {
    const id = slugify(name);
    setBagList((list) => {
      const existing = list.find((i) => i.id === id);
      return existing ? list.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i)) : [...list, { id, qty: 1 }];
    });
    setBagCount((c) => c + 1);
    setToast(`${name} added to your bag`);
  };

  const submitOrder = async () => {
    setCoBusy(true);
    try {
      if (dataMode() === "http") {
        await placeOrder({ name: coName, phone: coPhone, items: bagList, paymentMethod: "none" });
      }
      setToast("Order placed — our team will call to confirm delivery / pickup.");
      setBagList([]);
      setBagCount(0);
      setCheckoutOpen(false);
      setCoName("");
      setCoPhone("");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setCoBusy(false);
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const matchesCategory = category === "all" || p.category === category;
      const matchesQuery = !q || `${p.name} ${p.categoryLabel} ${p.blurb}`.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [query, category]);

  const pillClass = (active: boolean) =>
    active
      ? "bg-primary-container text-on-primary"
      : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-low";

  return (
    <div>
      {/* 1) Store Header with Search & Category Pills */}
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
          {/* Search & Bag Status */}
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
                className="w-full pl-11 pr-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-primary-container"
              />
            </div>
            <div className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface font-label-lg text-label-lg">
              <span className="material-symbols-outlined text-primary text-[20px]">shopping_bag</span>
              <span>
                Bag (<span className="tabular-nums">{bagCount}</span>)
              </span>
            </div>
          </div>
        </div>
        {/* Category Pills */}
        <div aria-label="Gear categories" className="flex flex-wrap items-center gap-2.5 mt-8" role="tablist">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`px-4 py-2 rounded-full font-label-lg text-label-lg transition-colors duration-200 ${pillClass(category === c.key)}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>

      {/* 2) Featured 'Home Rehab Starter Kit' Bundle Card */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-10">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[380px] bg-surface-container-low">
            <Image
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              src={BUNDLE_IMG}
              alt="An editorial overhead flat-lay photograph of a curated home physiotherapy recovery kit arranged on a warm cream linen surface, including a sage-green textured foam roller, three graduated fabric resistance bands, a natural cork massage ball, and a minimalist cotton carry pouch."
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
                onClick={() => addToBag("Home Rehab Starter Kit")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3) 4-Column Product Grid */}
      <section className="w-full max-w-7xl mx-auto px-6 pb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Clinical Gear &amp; Supports</h2>
          <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
            Showing {visible.length} item{visible.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visible.map((p) => (
            <article
              key={p.name}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-surface-container-low mb-4">
                  <Image
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                    src={p.img}
                    alt={p.alt}
                  />
                </div>
                <span className="font-label-sm text-label-sm text-primary block mb-1">{p.categoryLabel}</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface mb-1.5">{p.name}</h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">{p.blurb}</p>
              </div>
              <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
                <span className="font-price-tabular text-price-tabular tabular-nums text-on-surface">{p.priceLabel}</span>
                <button
                  type="button"
                  onClick={() => addToBag(p.name)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-primary transition-all duration-200 active:scale-[0.98]"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  Add to Bag
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 4) Same-Day Rourkela Delivery or Studio Pickup Info Strip */}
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

      {/* Bag / Checkout */}
      {bagCount > 0 && !checkoutOpen && (
        <button
          type="button"
          onClick={() => setCheckoutOpen(true)}
          className="fixed bottom-6 left-6 z-50 inline-flex items-center gap-2 rounded-full bg-primary-container px-5 py-3 font-label-lg text-label-lg text-on-primary shadow-lg transition-all duration-200 hover:bg-primary active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[20px]">shopping_bag</span>
          Bag ({bagCount}) · Checkout
        </button>
      )}
      {checkoutOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-on-surface/50 backdrop-blur-sm sm:items-center" onClick={() => setCheckoutOpen(false)}>
          <div className="w-full max-w-md rounded-t-2xl bg-surface p-6 shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Checkout</h3>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setCheckoutOpen(false)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <ul className="mb-5 max-h-48 space-y-2 overflow-auto">
              {bagList.map((i) => (
                <li key={i.id} className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2 font-body-sm text-body-sm text-on-surface">
                  <span className="truncate">{i.id.replace(/-/g, " ")}</span>
                  <span className="tabular-nums">× {i.qty}</span>
                </li>
              ))}
            </ul>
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
                {coBusy ? "Placing order…" : "Place order"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification for Add to Bag */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-inverse-surface text-inverse-on-surface shadow-lg">
          <span className="material-symbols-outlined text-inverse-primary text-[20px]">check_circle</span>
          <span className="font-body-sm text-body-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}
