"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { createProduct, listAdminProducts, setOrderStatus, updateProduct, updateProductStock, useAdminData, type AdminProductRow } from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import type { Order } from "@/lib/store";
import { cn, inr } from "@/lib/utils";

const NEXT: Record<Order["status"], Order["status"] | null> = { new: "confirmed", confirmed: "delivered", delivered: null };

const ORDER_TONE: Record<Order["status"], string> = {
  new: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  confirmed: "bg-primary-fixed text-on-primary-fixed-variant",
  delivered: "bg-primary-container text-on-primary",
};

const EMPTY_FORM = { name: "", category: "Fitness", price: "", mrp: "", emoji: "🛍️", stock: "0", blurb: "" };
const PREBUILT_CATEGORIES = ["Fitness", "Strength", "Recovery", "Sports", "Rehab"];

export default function AdminStore() {
  const s = useAdminData();
  const [products, setProducts] = useState<AdminProductRow[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [edit, setEdit] = useState<AdminProductRow | null>(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const editFileRef = useRef<HTMLInputElement>(null);
  const [addFile, setAddFile] = useState<File | null>(null);
  const addFileRef = useRef<HTMLInputElement>(null);
  const [editRemoveImage, setEditRemoveImage] = useState(false);

  // Prebuilt categories + any custom categories already used by products.
  // Typing a new name in the category field creates a new category (free text).
  const categoryOptions = Array.from(new Set([
    ...PREBUILT_CATEGORIES,
    ...(products ?? []).map((p) => p.category).filter(Boolean),
  ]));

  const load = useCallback(() => {
    listAdminProducts()
      .then(setProducts)
      .catch(() => setProducts([]));
  }, []);

  useEffect(() => {
    let alive = true;
    listAdminProducts()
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

  const adjustStock = async (p: AdminProductRow, delta: number) => {
    const next = Math.max(0, p.stock + delta);
    try {
      await updateProductStock(p.id, next);
      toast(`${p.name} → ${next} in stock`);
      load();
    } catch {
      toast("Could not update stock");
    }
  };

  const save = async () => {
    if (!form.name.trim() || !form.price.trim()) return toast("Name and price are required");
    setBusy(true);
    try {
      const imageUrl = addFile ? await uploadToStorage(addFile, "products") : undefined;
      await createProduct({
        name: form.name.trim(),
        category: form.category.trim() || "Fitness",
        pricePaise: Math.round(parseFloat(form.price) * 100),
        mrpPaise: Math.round(parseFloat(form.mrp || form.price) * 100),
        emoji: form.emoji || "🛍️",
        imageUrl,
        stock: Math.max(0, parseInt(form.stock) || 0),
        blurb: form.blurb.trim() || undefined,
      });
      toast("Product added");
      setOpen(false);
      setForm(EMPTY_FORM);
      setAddFile(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (p: AdminProductRow) => {
    setEdit(p);
    setEditForm({
      name: p.name,
      category: p.category,
      price: String(p.pricePaise / 100),
      mrp: String(p.mrpPaise / 100),
      emoji: p.emoji ?? "",
      stock: String(p.stock),
      blurb: p.blurb ?? "",
    });
    setEditFile(null);
    setEditRemoveImage(false);
  };

  const saveEdit = async () => {
    if (!edit) return;
    if (!editForm.name.trim() || !editForm.price.trim()) return toast("Name and price are required");
    setEditBusy(true);
    try {
      let imageUrl: string | null = editRemoveImage ? null : (edit.imageUrl ?? null);
      if (editFile) {
        imageUrl = await uploadToStorage(editFile, "products");
      }
      await updateProduct(edit.id, {
        name: editForm.name.trim(),
        category: editForm.category.trim() || "Fitness",
        pricePaise: Math.round(parseFloat(editForm.price) * 100),
        mrpPaise: Math.round(parseFloat(editForm.mrp || editForm.price) * 100),
        emoji: editForm.emoji || "🛍️",
        stock: Math.max(0, parseInt(editForm.stock) || 0),
        blurb: editForm.blurb.trim() || null,
        imageUrl,
      });
      toast("Product updated");
      setEdit(null);
      load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Update failed — try again");
    } finally {
      setEditBusy(false);
    }
  };

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <>
      <PageHeader title="Store & orders" sub="Sports equipment catalogue, stock and incoming orders.">
        <button
          className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary"
          onClick={() => setOpen(true)}
        >
          <span className="material-symbols-outlined text-[18px]">add</span>+ Add product
        </button>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest xl:col-span-3">
          <div className="border-b border-outline-variant px-5 py-4">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Inventory ({products?.length ?? 0})</h2>
          </div>
          <table className="mt-0 w-full min-w-[560px] text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Product</th><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Price</th><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Stock</th><th className="px-5 py-3 text-right font-label-sm text-label-sm text-on-surface-variant">Edit</th></tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {(products ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-outline-variant object-cover" />
                      ) : (
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-xl">{p.emoji || "🛍️"}</span>
                      )}
                      <span className="min-w-0"><b className="block truncate font-label-lg text-label-lg text-on-surface">{p.name}</b><span className="font-body-sm text-body-sm text-on-surface-variant">{p.category}</span></span>
                    </div>
                  </td>
                  <td className="px-5 py-3 font-label-lg text-label-lg text-on-surface tabular-nums">{inr(p.pricePaise / 100)}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => adjustStock(p, -1)} aria-label={`Decrease stock for ${p.name}`}>−</button>
                      <span className={cn("min-w-[64px] text-center rounded-full px-2.5 py-1 font-label-sm text-label-sm tabular-nums", p.stock < 10 ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "bg-surface-container text-on-surface-variant")}>{p.stock} {p.stock < 10 ? "· low" : ""}</span>
                      <button className="flex h-7 w-7 items-center justify-center rounded-md border border-outline-variant font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => adjustStock(p, 1)} aria-label={`Increase stock for ${p.name}`}>+</button>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-primary transition-colors hover:bg-surface-container-low" onClick={() => openEdit(p)}>Edit</button>
                  </td>
                </tr>
              ))}
              {(products ?? []).length === 0 && (
                <tr><td colSpan={4} className="px-5 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No products yet — add your first one.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 xl:col-span-2">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Orders ({s.orders.length})</h2>
          {s.orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
              <div className="flex items-center justify-between"><b className="font-label-lg text-label-lg text-on-surface tabular-nums">{o.id}</b><span className={cn("rounded-full px-2.5 py-1 font-label-sm text-label-sm", ORDER_TONE[o.status])}>{o.status}</span></div>
              <p className="mt-1 font-body-md text-body-md text-on-surface">{o.name} · {o.phone}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{o.items.map((i) => `${(products ?? []).find((p) => p.id === i.id || p.slug === i.id)?.name ?? i.id} ×${i.qty}`).join(", ")}</p>
              <div className="mt-3 flex items-center justify-between">
                <b className="font-label-lg text-label-lg text-on-surface tabular-nums">{inr(o.total)} <span className="font-normal text-on-surface-variant">· {o.payment}</span></b>
                {NEXT[o.status] && <button className="rounded-lg bg-primary-container px-3.5 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => setOrderStatus(o.id, NEXT[o.status]!)}>Mark {NEXT[o.status]}</button>}
              </div>
            </div>
          ))}
          {s.orders.length === 0 && <p className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-body-sm text-body-sm text-on-surface-variant">No orders yet.</p>}
        </div>
      </div>

      <datalist id="product-categories">
        {categoryOptions.map((c) => <option key={c} value={c} />)}
      </datalist>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <div className="absolute left-1/2 top-1/2 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Add product</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setOpen(false)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {addFile ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={URL.createObjectURL(addFile)} alt="" className="h-16 w-16 rounded-xl border border-outline-variant object-cover" />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-container text-3xl">{form.emoji || "🛍️"}</span>
                )}
                <div>
                  <input ref={addFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setAddFile(f); }} />
                  <button className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => addFileRef.current?.click()}>
                    <span className="material-symbols-outlined mr-1 align-middle text-[16px]">add_a_photo</span>
                    {addFile ? "Change image" : "Upload image"}
                  </button>
                  {addFile && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{addFile.name}</p>}
                  <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Photo shown on the store page; emoji is the fallback.</p>
                </div>
              </div>
              <div><label className={label} htmlFor="pd-name">Name *</label><input id="pd-name" className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Premium Yoga Mat 6mm" /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pd-cat">Category</label><input id="pd-cat" className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} list="product-categories" placeholder="e.g. Fitness" /><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Pick existing or type a new name to create a category.</p></div>
                <div><label className={label} htmlFor="pd-emoji">Emoji</label><input id="pd-emoji" className={input} value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} maxLength={8} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pd-price">Selling price (₹) *</label><input id="pd-price" className={input} type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                <div><label className={label} htmlFor="pd-mrp">MRP (₹)</label><input id="pd-mrp" className={input} type="number" min="0" step="0.01" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pd-stock">Stock</label><input id="pd-stock" className={input} type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
              </div>
              <div><label className={label} htmlFor="pd-blurb">Short blurb</label><input id="pd-blurb" className={input} value={form.blurb} onChange={(e) => setForm({ ...form, blurb: e.target.value })} placeholder="e.g. Non-slip, eco-friendly TPE" /></div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={busy} onClick={save}>{busy ? "Saving…" : "Add product"}</button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setOpen(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {edit && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-on-surface/45 backdrop-blur-[2px]" onClick={() => setEdit(null)} />
          <div className="absolute left-1/2 top-1/2 max-h-[90vh] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Edit product</h2>
              <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low" onClick={() => setEdit(null)} aria-label="Close"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                {editFile ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={URL.createObjectURL(editFile)} alt="" className="h-16 w-16 rounded-xl border border-outline-variant object-cover" />
                ) : !editRemoveImage && edit.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={edit.imageUrl} alt="" className="h-16 w-16 rounded-xl border border-outline-variant object-cover" />
                ) : (
                  <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-container text-3xl">{editForm.emoji || "🛍️"}</span>
                )}
                <div>
                  <input ref={editFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) setEditFile(f); }} />
                  <button className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => editFileRef.current?.click()}>
                    <span className="material-symbols-outlined mr-1 align-middle text-[16px]">add_a_photo</span>
                    {editFile ? "Change image" : edit.imageUrl ? "Replace image" : "Upload image"}
                  </button>
                  {editFile && <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{editFile.name}</p>}
                  {(editFile || (!editRemoveImage && edit.imageUrl)) && (
                    <button className="mt-2 rounded-lg border border-error/40 px-3 py-1.5 font-label-sm text-label-sm text-error transition-colors hover:bg-error-container/40" onClick={() => { setEditFile(null); setEditRemoveImage(true); }}>
                      Remove image
                    </button>
                  )}
                  {editRemoveImage && !editFile && <p className="mt-1 font-body-sm text-body-sm text-error">Image will be removed on save.</p>}
                </div>
              </div>
              <div><label className={label} htmlFor="pe-name">Name *</label><input id="pe-name" className={input} value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pe-cat">Category</label><input id="pe-cat" className={input} value={editForm.category} onChange={(e) => setEditForm({ ...editForm, category: e.target.value })} list="product-categories" placeholder="e.g. Fitness" /><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Pick existing or type a new name to create a category.</p></div>
                <div><label className={label} htmlFor="pe-emoji">Emoji</label><input id="pe-emoji" className={input} value={editForm.emoji} onChange={(e) => setEditForm({ ...editForm, emoji: e.target.value })} maxLength={8} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pe-price">Selling price (₹) *</label><input id="pe-price" className={input} type="number" min="0" step="0.01" value={editForm.price} onChange={(e) => setEditForm({ ...editForm, price: e.target.value })} /></div>
                <div><label className={label} htmlFor="pe-mrp">MRP (₹)</label><input id="pe-mrp" className={input} type="number" min="0" step="0.01" value={editForm.mrp} onChange={(e) => setEditForm({ ...editForm, mrp: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className={label} htmlFor="pe-stock">Stock</label><input id="pe-stock" className={input} type="number" min="0" value={editForm.stock} onChange={(e) => setEditForm({ ...editForm, stock: e.target.value })} /></div>
              </div>
              <div><label className={label} htmlFor="pe-blurb">Short blurb</label><input id="pe-blurb" className={input} value={editForm.blurb} onChange={(e) => setEditForm({ ...editForm, blurb: e.target.value })} /></div>
              <div className="flex gap-2 pt-2">
                <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={editBusy} onClick={saveEdit}>{editBusy ? "Saving…" : "Save changes"}</button>
                <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEdit(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
