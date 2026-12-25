"use client";

import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import {
  bulkCreateCoupons, createCoupon, createOffer, deleteCoupon, deleteOffer,
  getPublicPromos, listAdminOffers, listCoupons, setPromoBroadcast, toggleCoupon, updateOffer, useAdminData,
} from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const STYLES = [
  { key: "bar", label: "Top bar" },
  { key: "hero", label: "Homepage banner" },
  { key: "card", label: "Card" },
];

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

interface OfferView {
  id: string;
  title: string;
  subtitle?: string | null;
  style: "bar" | "hero" | "card";
  imageUrl?: string | null;
  couponCode?: string | null;
  discountPct: number;
  discountFlatPaise: number;
  linkHref: string;
  startsAt?: string | null;
  endsAt?: string | null;
  active: boolean;
  sortOrder: number;
}
type DraftView = Partial<OfferView>;

interface CouponView {
  code: string;
  discountPct: number;
  active: boolean;
  usedCount: number;
  maxUses?: number | null;
}

function statusOf(o: OfferView) {
  const now = Date.now();
  if (!o.active) return { label: "Off", cls: "bg-surface-container-high text-on-surface-variant" };
  if (o.startsAt && new Date(o.startsAt).getTime() > now) return { label: "Scheduled", cls: "bg-tertiary-fixed text-on-tertiary-fixed-variant" };
  if (o.endsAt && new Date(o.endsAt).getTime() < now) return { label: "Ended", cls: "bg-surface-container-high text-on-surface-variant" };
  return { label: "Live", cls: "bg-primary-fixed text-on-primary-fixed-variant" };
}

export default function AdminOffers() {
  const s = useAdminData();
  const [tab, setTab] = useState<"offers" | "coupons">("offers");
  const [offers, setOffers] = useState<OfferView[] | null>(null);
  const [coupons, setCoupons] = useState<CouponView[] | null>(null);
  const [editor, setEditor] = useState<{ id?: string } | null>(null);
  const [draft, setDraft] = useState<DraftView>({});
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const [bulk, setBulk] = useState({ prefix: "JKMEGA", count: 10, discountPct: 20 });
  const [newCoupon, setNewCoupon] = useState({ code: "", discountPct: 10, maxUses: "" });
  const [broadcast, setBroadcast] = useState<boolean | null>(null);
  const [broadcastBusy, setBroadcastBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getPublicPromos()
      .then((r) => {
        if (alive) setBroadcast(r.enabled);
      })
      .catch(() => {
        if (alive) setBroadcast(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const load = async () => {
    if (tab === "offers") setOffers((await listAdminOffers()) as OfferView[]);
    else setCoupons((await listCoupons()) as CouponView[]);
  };

  useEffect(() => {
    let alive = true;
    listAdminOffers()
      .then((o) => {
        if (alive) setOffers(o as OfferView[]);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const switchTab = async (t: "offers" | "coupons") => {
    setTab(t);
    await (t === "offers" ? setOffers((await listAdminOffers()) as OfferView[]) : setCoupons((await listCoupons()) as CouponView[]));
  };

  const openNew = () => {
    setEditor({});
    setDraft({ style: "bar", discountPct: 10, active: false, linkHref: "/book" });
    setPhotoFile(null);
    setPhotoPreview(null);
  };
  const openEdit = (o: OfferView) => {
    setEditor({ id: o.id });
    setDraft({ ...o });
    setPhotoFile(null);
    setPhotoPreview(o.imageUrl ?? null);
  };

  const saveOffer = async () => {
    if (!draft.title || busy) return toast("Title is required");
    setBusy(true);
    try {
      let imageUrl = draft.imageUrl ?? undefined;
      if (photoFile) imageUrl = await uploadToStorage(photoFile, "offers");
      const payload = {
        title: draft.title, subtitle: draft.subtitle || undefined,
        style: draft.style ?? "bar", imageUrl,
        couponCode: draft.couponCode || undefined,
        discountPct: Number(draft.discountPct ?? 0),
        discountFlatPaise: Number(draft.discountFlatPaise ?? 0),
        linkHref: draft.linkHref ?? "/book",
        startsAt: draft.startsAt || undefined,
        endsAt: draft.endsAt || undefined,
        active: Boolean(draft.active),
        sortOrder: Number(draft.sortOrder ?? 0),
      };
      if (editor?.id) await updateOffer(editor.id, payload);
      else await createOffer(payload);
      toast(editor?.id ? "Offer updated" : "Offer created");
      setEditor(null);
      await load();
    } catch {
      toast("Save failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const toggleOffer = async (o: OfferView) => {
    await updateOffer(o.id, { active: !o.active });
    toast(`${o.title} is now ${o.active ? "hidden" : "live on the website"}`);
    await load();
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <>
      <PageHeader title="Offers & Banners" sub="Create promo offers, coupon codes and homepage banners. Toggle a switch to show or hide them on the public site instantly.">
        <div className="inline-flex rounded-lg border border-outline-variant bg-surface-container-lowest p-0.5">
          <button className={cn("rounded-md px-4 py-1.5 font-label-lg text-label-lg transition-colors", tab === "offers" ? "bg-primary-fixed text-on-primary-fixed" : "text-on-surface-variant hover:text-on-surface")} onClick={() => switchTab("offers")}>Offers</button>
          <button className={cn("rounded-md px-4 py-1.5 font-label-lg text-label-lg transition-colors", tab === "coupons" ? "bg-primary-fixed text-on-primary-fixed" : "text-on-surface-variant hover:text-on-surface")} onClick={() => switchTab("coupons")}>Coupons</button>
        </div>
        {tab === "offers" && (
          <button className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary" onClick={openNew}>
            <span className="material-symbols-outlined text-[18px]">add</span> New offer
          </button>
        )}
        {broadcast !== null && (
          <button
            type="button"
            disabled={broadcastBusy}
            aria-pressed={broadcast}
            onClick={async () => {
              setBroadcastBusy(true);
              try {
                const next = !broadcast;
                await setPromoBroadcast(next);
                setBroadcast(next);
                toast(next ? "Live-deal popups turned ON for visitors" : "Live-deal popups turned OFF");
              } catch {
                toast("Could not update broadcast setting");
              } finally {
                setBroadcastBusy(false);
              }
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 font-label-lg text-label-lg transition-colors disabled:opacity-50",
              broadcast ? "border-primary-container bg-primary-fixed text-on-primary-fixed" : "border-outline-variant bg-surface-container-lowest text-on-surface-variant",
            )}
          >
            <span className="material-symbols-outlined text-[18px]">{broadcast ? "notifications_active" : "notifications_off"}</span>
            {broadcast ? "Live-deal popups: ON" : "Live-deal popups: OFF"}
          </button>
        )}
      </PageHeader>

      {tab === "offers" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(offers ?? []).map((o) => {
            const offer = o;
            const st = statusOf(offer);
            return (
              <div key={offer.id as string} className="flex flex-col rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={cn("rounded-full px-2.5 py-0.5 font-label-sm text-label-sm", st.cls)}>{st.label}</span>
                      <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{STYLES.find((x) => x.key === offer.style)?.label ?? "Top bar"}</span>
                    </div>
                    <h3 className="mt-2 font-headline-sm text-headline-sm text-on-surface">{offer.title as string}</h3>
                    {offer.subtitle && <p className="mt-0.5 line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{offer.subtitle as string}</p>}
                  </div>
                  {/* master switch */}
                  <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                    <input type="checkbox" className="peer sr-only" checked={Boolean(offer.active)} onChange={() => toggleOffer(offer)} />
                    <span className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors", offer.active ? "bg-primary-container" : "bg-outline-variant")} />
                    <span className={cn("absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform", offer.active && "translate-x-5")} />
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {offer.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={offer.imageUrl as string} alt="" className="h-14 w-20 rounded-lg object-cover" />
                  )}
                  {Number(offer.discountPct) > 0 && (
                    <span className="rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">{offer.discountPct}% off</span>
                  )}
                  {Number(offer.discountFlatPaise) > 0 && (
                    <span className="rounded-full bg-tertiary-fixed px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed-variant">₹{Number(offer.discountFlatPaise) / 100} off</span>
                  )}
                  {offer.couponCode && (
                    <span className="rounded-full border border-outline-variant bg-surface-container-lowest px-2.5 py-1 font-label-sm text-label-sm tabular-nums text-on-surface">Code · {offer.couponCode as string}</span>
                  )}
                </div>
                <p className="mt-2 font-body-sm text-body-sm text-on-surface-variant">Valid {fmtDate(offer.startsAt as string)} → {fmtDate(offer.endsAt as string)}</p>
                <div className="mt-4 flex gap-2 border-t border-outline-variant/60 pt-4">
                  <button className="flex-1 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => openEdit(offer)}>Edit</button>
                  <button className="flex-1 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-error transition-colors hover:bg-error/10" onClick={async () => { await deleteOffer(offer.id as string); toast("Offer deleted"); await load(); }}>Delete</button>
                </div>
              </div>
            );
          })}
          {(offers ?? []).length === 0 && (
            <div className="col-span-full rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center">
              <span className="material-symbols-outlined text-[40px] text-surface-variant">local_offer</span>
              <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">No offers yet</p>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Create your first offer — toggle it on to show it on the website.</p>
            </div>
          )}
        </div>
      )}

      {tab === "coupons" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* create + bulk */}
          <div className="space-y-5 lg:col-span-1">
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Create a coupon</h3>
              <div className="mt-4 space-y-3">
                <div>
                  <label className={label} htmlFor="cc-code">Code</label>
                  <input id="cc-code" className={input} placeholder="e.g. SUMMER25" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} />
                </div>
                <div>
                  <label className={label} htmlFor="cc-pct">Discount %</label>
                  <input id="cc-pct" type="number" min={0} max={100} className={input} value={newCoupon.discountPct} onChange={(e) => setNewCoupon({ ...newCoupon, discountPct: Number(e.target.value) })} />
                </div>
                <button className="w-full rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy || !newCoupon.code} onClick={async () => {
                  setBusy(true);
                  try { await createCoupon({ code: newCoupon.code, discountPct: newCoupon.discountPct }); toast("Coupon created"); setNewCoupon({ code: "", discountPct: 10, maxUses: "" }); await switchTab("coupons"); }
                  catch { toast("Create failed"); } finally { setBusy(false); }
                }}>Create coupon</button>
              </div>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">Bulk generate codes</h3>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Create many unique codes from one prefix (e.g. JKMEGA → JKMEGA4X9K2).</p>
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className={label} htmlFor="bk-prefix">Prefix</label>
                    <input id="bk-prefix" className={input} value={bulk.prefix} onChange={(e) => setBulk({ ...bulk, prefix: e.target.value })} />
                  </div>
                  <div>
                    <label className={label} htmlFor="bk-count">Count</label>
                    <input id="bk-count" type="number" min={1} max={200} className={input} value={bulk.count} onChange={(e) => setBulk({ ...bulk, count: Number(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <label className={label} htmlFor="bk-pct">Discount %</label>
                  <input id="bk-pct" type="number" min={0} max={100} className={input} value={bulk.discountPct} onChange={(e) => setBulk({ ...bulk, discountPct: Number(e.target.value) })} />
                </div>
                <button className="w-full rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={async () => {
                  setBusy(true);
                  try { await bulkCreateCoupons(bulk); toast(`${bulk.count} codes generated`); await switchTab("coupons"); }
                  catch { toast("Generate failed"); } finally { setBusy(false); }
                }}>Generate {bulk.count} codes</button>
              </div>
            </div>
          </div>
          {/* coupon list */}
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest lg:col-span-2">
            <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Coupon codes ({coupons?.length ?? 0})</h2>
              <span className="font-label-sm text-label-sm text-on-surface-variant">Applied at booking via code entry</span>
            </div>
            <div className="divide-y divide-outline-variant">
              {(coupons ?? []).map((c) => {
                const cp = c;
                return (
                  <div key={cp.code as string} className="flex items-center gap-4 px-6 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-label-lg text-label-lg tabular-nums text-on-surface">{cp.code as string}</p>
                      <p className="font-body-sm text-body-sm text-on-surface-variant">{cp.discountPct}% off · {cp.usedCount as number ?? 0} used{cp.maxUses ? ` / ${cp.maxUses}` : ""}</p>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 font-label-sm text-label-sm", cp.active ? "bg-primary-fixed text-on-primary-fixed-variant" : "bg-surface-container-high text-on-surface-variant")}>
                      {cp.active ? "Active" : "Disabled"}
                    </span>
                    <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                      <input type="checkbox" className="peer sr-only" checked={Boolean(cp.active)} onChange={() => { toggleCoupon(cp.code as string, !cp.active); toast(`${cp.code} ${cp.active ? "disabled" : "enabled"}`); switchTab("coupons"); }} />
                      <span className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors", cp.active ? "bg-primary-container" : "bg-outline-variant")} />
                      <span className={cn("absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform", cp.active && "translate-x-5")} />
                    </label>
                    <button className="rounded-full p-1.5 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error" aria-label="Delete coupon" onClick={async () => { await deleteCoupon(cp.code as string); toast("Coupon deleted"); await switchTab("coupons"); }}>
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                );
              })}
              {(coupons ?? []).length === 0 && (
                <p className="p-10 text-center font-body-sm text-body-sm text-on-surface-variant">No coupons yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* offer editor drawer */}
      {editor && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setEditor(null)} />
          <aside className="slide-in absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-surface shadow-2xl">
            <header className="flex items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6 py-4">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">{editor.id ? "Edit offer" : "New offer"}</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setEditor(null)} aria-label="Close">
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div>
                <label className={label} htmlFor="of-title">Offer title *</label>
                <input id="of-title" className={input} placeholder="e.g. 10% off your first booking" value={(draft.title as string) ?? ""} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="of-sub">Subtitle</label>
                <input id="of-sub" className={input} placeholder="e.g. Use code JK10 at checkout" value={(draft.subtitle as string) ?? ""} onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} />
              </div>
              <div>
                <p className={label}>Style</p>
                <div className="flex flex-wrap gap-2">
                  {STYLES.map((st) => (
                    <button key={st.key} type="button" onClick={() => setDraft({ ...draft, style: st.key as "bar" | "hero" | "card" })} className={cn("rounded-full px-4 py-2 font-label-lg text-label-lg transition-colors", draft.style === st.key ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className={label}>Image (optional — used for hero/card)</p>
                <div className="flex items-center gap-4">
                  {photoPreview && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoPreview} alt="" className="h-16 w-24 rounded-lg border border-outline-variant object-cover" />
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setPhotoFile(f);
                    setPhotoPreview(URL.createObjectURL(f));
                  }} />
                  <button className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => fileRef.current?.click()}>
                    <span className="material-symbols-outlined text-[18px] text-primary">add_a_photo</span>
                    {photoFile || photoPreview ? "Change image" : "Upload image"}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label} htmlFor="of-pct">Discount %</label>
                  <input id="of-pct" type="number" min={0} max={100} className={input} value={Number(draft.discountPct ?? 0)} onChange={(e) => setDraft({ ...draft, discountPct: Number(e.target.value) })} />
                </div>
                <div>
                  <label className={label} htmlFor="of-flat">Flat ₹ off (optional)</label>
                  <input id="of-flat" type="number" min={0} className={input} value={Number(draft.discountFlatPaise ?? 0) / 100} onChange={(e) => setDraft({ ...draft, discountFlatPaise: Number(e.target.value) * 100 })} />
                </div>
              </div>
              <div>
                <label className={label} htmlFor="of-code">Coupon code (optional)</label>
                <input id="of-code" className={input} placeholder="e.g. JK10" value={(draft.couponCode as string) ?? ""} onChange={(e) => setDraft({ ...draft, couponCode: e.target.value })} />
              </div>
              <div>
                <label className={label} htmlFor="of-link">Button link</label>
                <input id="of-link" className={input} value={(draft.linkHref as string) ?? "/book"} onChange={(e) => setDraft({ ...draft, linkHref: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={label} htmlFor="of-start">Starts</label>
                  <input id="of-start" type="date" className={input} value={(draft.startsAt as string) ?? ""} onChange={(e) => setDraft({ ...draft, startsAt: e.target.value })} />
                </div>
                <div>
                  <label className={label} htmlFor="of-end">Ends</label>
                  <input id="of-end" type="date" className={input} value={(draft.endsAt as string) ?? ""} onChange={(e) => setDraft({ ...draft, endsAt: e.target.value })} />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
                <div>
                  <p className="font-label-lg text-label-lg text-on-surface">Show on public site</p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">Toggle on to display this offer immediately.</p>
                </div>
                <label className="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center">
                  <input type="checkbox" className="peer sr-only" checked={Boolean(draft.active)} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
                  <span className={cn("pointer-events-none absolute inset-0 rounded-full transition-colors", draft.active ? "bg-primary-container" : "bg-outline-variant")} />
                  <span className={cn("absolute left-1 h-5 w-5 rounded-full bg-white shadow transition-transform", draft.active && "translate-x-5")} />
                </label>
              </div>
            </div>
            <div className="flex gap-2 border-t border-outline-variant bg-surface-container-lowest px-6 py-4">
              <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={saveOffer}>
                {busy ? "Saving…" : editor.id ? "Save changes" : "Create offer"}
              </button>
              <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEditor(null)}>Cancel</button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
