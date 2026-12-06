"use client";

import { PageHeader } from "@/components/admin";
import { setOrderStatus, useAdminData } from "@/lib/api";
import { PRODUCTS } from "@/lib/data";
import type { Order } from "@/lib/store";
import { cn, inr } from "@/lib/utils";

const NEXT: Record<Order["status"], Order["status"] | null> = { new: "confirmed", confirmed: "delivered", delivered: null };

const ORDER_TONE: Record<Order["status"], string> = {
  new: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  confirmed: "bg-primary-fixed text-on-primary-fixed-variant",
  delivered: "bg-primary-container text-on-primary",
};

export default function AdminStore() {
  const s = useAdminData();
  return (
    <>
      <PageHeader title="Store & orders" sub="Sports equipment catalogue, stock and incoming orders.">
        <button className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary" disabled title="Coming soon">
          <span className="material-symbols-outlined text-[18px]">add</span>+ Add product
        </button>
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest xl:col-span-3">
          <div className="border-b border-outline-variant px-5 py-4">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Inventory</h2>
          </div>
          <table className="mt-0 w-full min-w-[480px] text-left">
            <thead className="border-b border-outline-variant bg-surface-container-low">
              <tr><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Product</th><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Price</th><th className="px-5 py-3 font-label-sm text-label-sm text-on-surface-variant">Stock</th></tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {PRODUCTS.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3"><span className="mr-2 text-xl">{p.emoji}</span><b className="font-label-lg text-label-lg text-on-surface">{p.name}</b><span className="ml-2 font-body-sm text-body-sm text-on-surface-variant">{p.category}</span></td>
                  <td className="px-5 py-3 font-label-lg text-label-lg text-on-surface tabular-nums">{inr(p.price)}</td>
                  <td className="px-5 py-3"><span className={cn("rounded-full px-2.5 py-1 font-label-sm text-label-sm", p.stock < 10 ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "bg-surface-container text-on-surface-variant")}>{p.stock} {p.stock < 10 ? "· low" : ""}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 xl:col-span-2">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Orders ({s.orders.length})</h2>
          {s.orders.map((o) => (
            <div key={o.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
              <div className="flex items-center justify-between"><b className="font-label-lg text-label-lg text-on-surface tabular-nums">{o.id}</b><span className={cn("rounded-full px-2.5 py-1 font-label-sm text-label-sm", ORDER_TONE[o.status])}>{o.status}</span></div>
              <p className="mt-1 font-body-md text-body-md text-on-surface">{o.name} · {o.phone}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{o.items.map((i) => `${PRODUCTS.find((p) => p.id === i.id)?.name} ×${i.qty}`).join(", ")}</p>
              <div className="mt-3 flex items-center justify-between">
                <b className="font-label-lg text-label-lg text-on-surface tabular-nums">{inr(o.total)} <span className="font-normal text-on-surface-variant">· {o.payment}</span></b>
                {NEXT[o.status] && <button className="rounded-lg bg-primary-container px-3.5 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => setOrderStatus(o.id, NEXT[o.status]!)}>Mark {NEXT[o.status]}</button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
