"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/admin";
import { Avatar, Drawer, Stars, toast } from "@/components/ui";
import { decideTrainer, markTrainerPaid, setTrainerAccess, toggleTrainerOff, updateTrainerProfile, useAdminData } from "@/lib/api";
import { AREAS } from "@/lib/data";
import { uploadToStorage } from "@/lib/supabase";
import { trainerStatus } from "@/lib/store";
import { cn, whatsappLink } from "@/lib/utils";

const ROLES = [
  { key: "physiotherapy", label: "Physiotherapist", services: ["physiotherapy", "rehab-program", "hospital-care"] },
  { key: "sports-massage", label: "Sports Massage Therapist", services: ["sports-massage", "home-massage"] },
  { key: "strength", label: "Strength & Conditioning Coach", services: ["strength-conditioning", "sports-training"] },
  { key: "wellness", label: "Wellness / Yoga Practitioner", services: ["home-massage", "steam-sauna"] },
];

const SPECIALTIES = ["Sports rehab", "Back pain", "Post-op care", "Mobility", "Deep tissue", "Elder care", "Yoga / breathwork", "Nutrition"];

const CATS: { key: string; label: string; match: (services: string[]) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "physio", label: "Physiotherapy", match: (s) => s.some((id) => ["physiotherapy", "rehab-program", "hospital-care"].includes(id)) },
  { key: "sports", label: "Sports & Strength", match: (s) => s.some((id) => ["sports-training", "strength-conditioning", "sports-massage"].includes(id)) },
  { key: "wellness", label: "Wellness & Care", match: (s) => s.some((id) => ["home-massage", "steam-sauna"].includes(id)) },
];

export default function TrainersPage() {
  const s = useAdminData();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [profile, setProfile] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectNotice, setRejectNotice] = useState("");
  const [editDraft, setEditDraft] = useState<{
    name: string; phone: string; photo?: string; listed: boolean;
    role: string; specialties: string[]; services: string[]; exp: number;
    languages: string[]; areas: string[]; bio: string; commissionPct: number;
  } | null>(null);
  const [accessBusy, setAccessBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  const applied = s.trainers.filter((t) => t.status === "applied");
  const onboarded = s.trainers.filter((t) => t.status === "approved");

  const rows = useMemo(() => {
    // DB-backed directory only (applications approved + seeded trainer rows).
    // Demo-mode: s.trainers comes from the demo store, so this still works there.
    const all = onboarded.map((t) => ({
      id: t.id, name: t.name, role: t.role, area: t.areas[0] ?? "Rourkela",
      services: t.services, specialties: t.specialties, photo: t.photo, color: "#2f7563",
      exp: t.exp, rating: t.rating ?? 0, reviews: t.reviews ?? 0, bio: t.bio, languages: t.languages, areas: t.areas,
      phone: t.phone, listed: t.listed ?? true, clerkUserId: t.clerkUserId ?? null, commissionPct: t.commissionPct ?? 60,
      source: "onboarded" as const,
    }));
    const c = CATS.find((x) => x.key === cat)!;
    return all.filter((t) => c.match(t.services) && `${t.name} ${t.role} ${t.area}`.toLowerCase().includes(q.toLowerCase()));
  }, [cat, q, onboarded]);

  const activeToday = onboarded.filter((t) => trainerStatus(s, t.id) !== "off").length;
  const rated = onboarded.filter((t) => (t as { rating?: number }).rating);
  const avgRating = rated.length
    ? (rated.reduce((a, t) => a + Number((t as { rating?: number }).rating ?? 0), 0) / rated.length).toFixed(1)
    : "—";
  const sectors = new Set(onboarded.flatMap((t) => t.areas ?? [])).size;

  const sel = onboarded.find((t) => t.id === profile);

  const runAccess = async (id: string, action: Parameters<typeof setTrainerAccess>[1], label: string) => {
    setAccessBusy(true);
    try {
      await setTrainerAccess(id, action);
      toast(label);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Access change failed");
    } finally {
      setAccessBusy(false);
    }
  };
  const selLoad = sel ? s.bookings.filter((b) => b.trainerId === sel.id && ["assigned", "arrived", "in_service", "completed"].includes(b.status)).length : 0;

  const pill = (active: boolean) =>
    cn("whitespace-nowrap rounded-full px-4 py-2 font-label-lg text-label-lg transition-colors", active ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container");

  const statusPill = (st: "available" | "on_job" | "off") => (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label-sm text-label-sm", st === "available" ? "bg-primary-fixed text-on-primary-fixed-variant" : st === "on_job" ? "bg-tertiary-fixed text-on-tertiary-fixed-variant" : "bg-surface-container-high text-on-surface-variant")}>
      <span className={cn("h-1.5 w-1.5 rounded-full", st === "available" ? "bg-primary" : st === "on_job" ? "bg-tertiary" : "bg-outline")} />
      {st === "available" ? "Available" : st === "on_job" ? "In Session" : "Off Duty"}
    </span>
  );

  return (
    <>
      <PageHeader title="Care Team" sub="Manage specialists, sector assignments, trainer applications, and daily clinical availability across Rourkela.">
        <Link href="/join" target="_blank" className="inline-flex items-center gap-2 rounded-lg bg-primary-container px-5 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">
          <span className="material-symbols-outlined text-[18px]">add</span>+ Add Specialist
        </Link>
      </PageHeader>

      {/* applications */}
      {applied.length > 0 && (
        <section className="mb-6 rounded-xl border border-tertiary-fixed-dim bg-tertiary-fixed/20 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-tertiary">badge</span>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">Trainer applications ({applied.length})</h2>
            </div>
            <span className="font-label-sm text-label-sm text-tertiary">Awaiting your review</span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {applied.map((t) => (
              <div key={t.id} className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
                <div className="flex items-start gap-3.5">
                  {t.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.photo} alt="" className="h-14 w-14 rounded-full border-2 border-primary-fixed object-cover" />
                  ) : (
                    <Avatar name={t.name} color="#2f7563" size={56} />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-headline-sm text-headline-sm text-on-surface">{t.name}</p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant">{t.role} · {t.exp} yrs</p>
                    <p className="mt-0.5 truncate font-body-sm text-body-sm text-on-surface-variant">{t.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.specialties.slice(0, 3).map((sp) => (
                    <span key={sp} className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{sp}</span>
                  ))}
                  <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{t.areas[0]}</span>
                  {t.refCode && <span className="rounded-full bg-secondary-fixed px-2.5 py-0.5 font-label-sm text-label-sm text-on-secondary-fixed-variant">referred by {t.refCode}</span>}
                </div>
                <p className="mt-3 line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{t.bio}</p>
                {t.agreementVersion && (
                  <p className="mt-2 font-label-sm text-label-sm text-on-surface-variant">
                    Agreement {t.agreementVersion} · accepted {t.agreementAcceptedAt ? new Date(t.agreementAcceptedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                    {t.agreementAcceptedIp ? ` · IP ${t.agreementAcceptedIp}` : ""}
                  </p>
                )}
                <div className="mt-4 flex gap-2 border-t border-outline-variant/60 pt-4">
                  <a className="rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" target="_blank" rel="noreferrer" href={whatsappLink(t.phone, `Hi ${t.name.split(" ")[0]}, we received your trainer application at JK Home Fitcare and are reviewing it. Our owner will confirm here shortly. — JK Home Fitcare`)}>WhatsApp</a>
                  <button className="flex-1 rounded-lg bg-primary-container px-3 py-2 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => { decideTrainer(t.id, "approved"); toast(`${t.name} approved — can sign in now`); }}>
                    Approve
                  </button>
                  {rejectId === t.id ? (
                    <div className="flex-1 space-y-2">
                      <input
                        className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/60"
                        placeholder="Reason (optional)"
                        value={rejectNotice}
                        autoFocus
                        onChange={(e) => setRejectNotice(e.target.value)}
                      />
                      <div className="flex gap-1.5">
                        <button className="flex-1 rounded-lg bg-tertiary px-3 py-2 font-label-sm text-label-sm text-on-tertiary transition-colors hover:bg-tertiary-container" onClick={() => { decideTrainer(t.id, "rejected", rejectNotice.trim() || undefined); setRejectId(null); setRejectNotice(""); toast(`${t.name} rejected — notice sent`); }}>
                          Confirm
                        </button>
                        <button className="flex-1 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => { setRejectId(null); setRejectNotice(""); }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button className="flex-1 rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => { setRejectId(t.id); setRejectNotice(""); }}>
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
          <input className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary" placeholder="Search by specialist name or sector..." aria-label="Search specialists" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {CATS.map((c) => <button key={c.key} className={pill(cat === c.key)} onClick={() => setCat(c.key)}>{c.label}</button>)}
        </div>
      </section>

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
          <div><p className="font-label-lg text-label-lg text-on-surface-variant">Total Specialists</p><p className="mt-2 font-price-tabular text-price-tabular text-on-surface tabular-nums">{onboarded.length}</p><p className="mt-1 font-body-sm text-body-sm text-primary">Full-time, visiting &amp; onboarded</p></div>
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-fixed text-on-primary-fixed"><span className="material-symbols-outlined">clinical_notes</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
          <div><p className="font-label-lg text-label-lg text-on-surface-variant">Active Today</p><p className="mt-2 font-price-tabular text-price-tabular text-on-surface tabular-nums">{activeToday}</p><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Ready for assignment</p></div>
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-container-high text-primary"><span className="material-symbols-outlined">verified_user</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
          <div><p className="font-label-lg text-label-lg text-on-surface-variant">Avg Rating</p><p className="mt-2 font-price-tabular text-price-tabular text-on-surface tabular-nums">{avgRating}★</p><p className="mt-1 font-body-sm text-body-sm text-tertiary">Across verified specialists</p></div>
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-tertiary-fixed text-on-tertiary-fixed"><span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span></div>
        </div>
        <div className="flex items-start justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
          <div><p className="font-label-lg text-label-lg text-on-surface-variant">Sectors Covered</p><p className="mt-2 font-price-tabular text-price-tabular text-on-surface tabular-nums">{sectors}+ Sectors</p><p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Civil Township to Chhend</p></div>
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-secondary-fixed text-on-secondary-fixed"><span className="material-symbols-outlined">location_on</span></div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
        <div className="flex items-center justify-between border-b border-outline-variant px-6 py-4">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Specialist Directory</h2>
          <span className="font-label-sm text-label-sm text-on-surface-variant">Showing {rows.length} of {onboarded.length} specialists</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low">
                <th className="px-6 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Specialist</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Specialty</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Assigned Sector</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Today&apos;s Load</th>
                <th className="px-4 py-3.5 font-label-sm text-label-sm text-on-surface-variant">Status</th>
                <th className="px-6 py-3.5 text-right font-label-sm text-label-sm text-on-surface-variant">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {rows.map((t) => {
                const st = trainerStatus(s, t.id);
                const mine = s.bookings.filter((b) => b.trainerId === t.id);
                const today = mine.filter((b) => ["assigned", "arrived", "in_service", "completed"].includes(b.status)).length;
                const pct = Math.min(100, (today / 6) * 100);
                return (
                  <tr key={t.id} className="transition-colors hover:bg-surface-container-low/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3.5">
                        {t.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={t.photo} alt="" className="h-11 w-11 shrink-0 rounded-full border-2 border-primary-fixed object-cover" />
                        ) : (
                          <Avatar name={t.name} color={t.color} size={44} />
                        )}
                        <div>
                          <p className="font-label-lg text-label-lg text-on-surface">{t.name}</p>
                          <p className="font-body-sm text-body-sm text-on-surface-variant">{t.role} · {t.exp} yrs exp{t.source === "onboarded" ? " · onboarded" : ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-body-md text-body-md text-on-surface">{t.specialties[0]}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-label-sm text-on-surface-variant">{t.area}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="w-32">
                        <div className="mb-1 flex items-center justify-between"><span className="font-body-sm text-body-sm text-on-surface tabular-nums">{today}/6 slots</span></div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                          <div className={cn("h-full rounded-full", pct >= 100 ? "bg-tertiary" : "bg-primary")} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">{statusPill(st)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setProfile(t.id)}>View Profile</button>
                        <button className="rounded-lg border border-outline-variant px-3 py-1.5 font-label-sm text-label-sm text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => {
                          setEditId(t.id);
                          setEditDraft({
                            name: t.name, phone: t.phone ?? "", photo: t.photo, listed: t.listed ?? true,
                            role: t.role, specialties: t.specialties, services: t.services, exp: t.exp,
                            languages: t.languages, areas: t.areas, bio: t.bio, commissionPct: t.commissionPct ?? 60,
                          });
                        }}>Edit</button>
                        <button className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary transition-colors hover:bg-primary" onClick={() => { toggleTrainerOff(t.id); toast(`${t.name} marked ${st === "off" ? "available" : "off duty"}`); }}>{st === "off" ? "Set available" : "Set off duty"}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={6} className="px-6 py-10 text-center font-body-sm text-body-sm text-on-surface-variant">No specialists match.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <Drawer open={!!sel} onClose={() => setProfile(null)} title={sel?.name ?? ""} width="max-w-md">
        {sel && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {sel.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sel.photo} alt="" className="h-14 w-14 shrink-0 rounded-full border-2 border-primary-fixed object-cover" />
              ) : (
                <Avatar name={sel.name} color="#2f7563" size={56} />
              )}
              <div>
                <p className="font-headline-sm text-headline-sm text-on-surface">{sel.role}</p>
                <div className="mt-1 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface"><Stars value={sel.rating ?? 0} size={12} /> {sel.rating ?? "New"} <span className="text-on-surface-variant">({sel.reviews ?? 0} reviews)</span></div>
              </div>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
              <p className="font-label-sm text-label-sm text-on-surface-variant">Today&apos;s Session Load</p>
              <p className="mt-1 font-price-tabular text-price-tabular text-primary tabular-nums">{selLoad}/6 slots</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Assigned Sector</p>
              <p className="mt-1 font-body-md text-body-md text-on-surface">{sel.areas?.[0] ?? "Rourkela"}</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Specialties</p>
              <p className="mt-1 font-body-md text-body-md text-on-surface">{sel.specialties.join(" · ")}</p>
            </div>
            <div>
              <p className="font-label-sm text-label-sm text-on-surface-variant">About</p>
              <p className="mt-1 font-body-md text-body-md text-on-surface">{sel.bio}</p>
            </div>
            <div className="rounded-xl border border-outline-variant bg-surface-container-low p-4">
              <p className="font-label-sm text-label-sm text-on-surface-variant">Panel access &amp; visibility</p>
              <p className="mt-2 font-body-sm text-body-sm text-on-surface">
                Website listing: <strong>{sel.listed === false ? "Hidden" : "Visible"}</strong>
                {" · "}Login linked: <strong>{sel.clerkUserId ? "Yes" : "No"}</strong>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm disabled:opacity-45"
                  disabled={accessBusy}
                  onClick={async () => {
                    try { await updateTrainerProfile(sel.id, { listed: sel.listed === false }); toast(sel.listed === false ? "Profile now visible on website" : "Profile hidden from website"); }
                    catch (e) { toast(e instanceof Error ? e.message : "Update failed"); }
                  }}
                >
                  {sel.listed === false ? "Show on website" : "Hide from website"}
                </button>
                <a className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm" target="_blank" rel="noreferrer" href={whatsappLink(sel.phone, `Hi ${sel.name.split(" ")[0]}, this is JK Home Fitcare. Please open your Trainer App for your next assignment. — JK Home Fitcare`)}>WhatsApp trainer</a>
                <button
                  className="rounded-lg bg-primary-container px-3 py-1.5 font-label-sm text-label-sm text-on-primary disabled:opacity-45"
                  disabled={accessBusy}
                  onClick={async () => {
                    setAccessBusy(true);
                    try {
                      const r = await markTrainerPaid(sel.id);
                      toast(r.count ? `Paid out ${r.count} jobs · ₹${r.totalRupees} marked paid` : "No unpaid completed jobs");
                    } catch (e) {
                      toast(e instanceof Error ? e.message : "Payout failed");
                    } finally { setAccessBusy(false); }
                  }}
                >
                  Mark earnings paid
                </button>
                {sel.clerkUserId ? (
                  <>
                    <button className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm disabled:opacity-45" disabled={accessBusy} onClick={() => void runAccess(sel.id, "trainer-on", `${sel.name} can now use the trainer app`)}>Trainer app: On</button>
                    <button className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm disabled:opacity-45" disabled={accessBusy} onClick={() => void runAccess(sel.id, "trainer-off", `${sel.name}'s trainer app access revoked`)}>Trainer app: Off</button>
                    <button className="rounded-lg border border-error/40 px-3 py-1.5 font-label-sm text-label-sm text-error disabled:opacity-45" disabled={accessBusy} onClick={() => { if (window.confirm(`Suspend ${sel.name}'s login completely? They will not be able to sign in at all.`)) void runAccess(sel.id, "suspend", `${sel.name}'s login suspended`); }}>Suspend login</button>
                    <button className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm disabled:opacity-45" disabled={accessBusy} onClick={() => void runAccess(sel.id, "unsuspend", `${sel.name}'s login restored`)}>Unsuspend</button>
                    <button className="rounded-lg border border-tertiary/50 px-3 py-1.5 font-label-sm text-label-sm text-tertiary disabled:opacity-45" disabled={accessBusy} onClick={() => { if (window.confirm(`Grant ${sel.name} full ADMIN panel access? This is powerful — only do this for trusted people.`)) void runAccess(sel.id, "admin-grant", `${sel.name} now has admin panel access`); }}>Grant admin panel</button>
                    <button className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 font-label-sm text-label-sm disabled:opacity-45" disabled={accessBusy} onClick={() => void runAccess(sel.id, "admin-revoke", `${sel.name}'s admin access revoked`)}>Revoke admin</button>
                  </>
                ) : (
                  <p className="font-body-sm text-body-sm text-on-surface-variant">No login linked yet — trainer access buttons unlock after they sign up with their application email (linking is automatic).</p>
                )}
              </div>
            </div>
            <div className="flex gap-2 border-t border-outline-variant pt-5">
              <Link href={`/trainer?as=${sel.id}`} className="flex-1 rounded-lg bg-primary-container py-2.5 text-center font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">Open in Trainer App</Link>
            </div>
          </div>
        )}
      </Drawer>

      {/* edit onboarded trainer */}
      <Drawer open={!!editId} onClose={() => setEditId(null)} title="Edit trainer profile" width="max-w-lg">
        {editDraft && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="edit-name">Full name</label>
                <input id="edit-name" className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" value={editDraft.name} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="edit-phone">Phone</label>
                <input id="edit-phone" className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" value={editDraft.phone} onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })} />
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Profile photo</p>
              <div className="flex items-center gap-3">
                {editDraft.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={editDraft.photo} alt="" className="h-14 w-14 rounded-full border-2 border-primary-fixed object-cover" />
                ) : (
                  <Avatar name={editDraft.name || "?"} color="#2f7563" size={56} />
                )}
                <label className="cursor-pointer rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm hover:bg-surface-container-low">
                  Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        const url = await uploadToStorage(f, "trainers");
                        setEditDraft({ ...editDraft, photo: url });
                        toast("Photo uploaded — remember to Save");
                      } catch (err) {
                        toast(err instanceof Error ? err.message : "Upload failed");
                      }
                    }}
                  />
                </label>
                <label className="flex items-center gap-2 font-label-sm text-label-sm text-on-surface">
                  <input type="checkbox" checked={editDraft.listed} onChange={(e) => setEditDraft({ ...editDraft, listed: e.target.checked })} />
                  Listed on website
                </label>
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Role</p>
              <div className="flex flex-wrap gap-2">
                {ROLES.map((r) => (
                  <button key={r.key} type="button" onClick={() => setEditDraft({ ...editDraft, role: r.label, services: r.services })} className={cn("rounded-full px-4 py-2 font-label-sm text-label-sm transition-colors", editDraft.role === r.label ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Specialties</p>
              <div className="flex flex-wrap gap-2">
                {SPECIALTIES.map((sp) => (
                  <button key={sp} type="button" onClick={() => setEditDraft({ ...editDraft, specialties: editDraft.specialties.includes(sp) ? editDraft.specialties.filter((x) => x !== sp) : [...editDraft.specialties, sp] })} className={cn("rounded-full px-3.5 py-1.5 font-label-sm text-label-sm transition-colors", editDraft.specialties.includes(sp) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                    {sp}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Languages</p>
                <div className="flex flex-wrap gap-1.5">
                  {["Odia", "Hindi", "English", "Bengali"].map((l) => (
                    <button key={l} type="button" onClick={() => setEditDraft({ ...editDraft, languages: editDraft.languages.includes(l) ? editDraft.languages.filter((x) => x !== l) : [...editDraft.languages, l] })} className={cn("rounded-full px-3 py-1.5 font-label-sm text-label-sm transition-colors", editDraft.languages.includes(l) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="edit-exp">Experience (years)</label>
                <input id="edit-exp" type="number" min={0} max={40} className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" value={editDraft.exp} onChange={(e) => setEditDraft({ ...editDraft, exp: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="edit-commission">Commission share (%)</label>
              <input id="edit-commission" type="number" min={0} max={100} className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" value={editDraft.commissionPct} onChange={(e) => setEditDraft({ ...editDraft, commissionPct: Number(e.target.value) })} />
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Trainer earns this % of each completed job’s billed amount.</p>
            </div>
            <div>
              <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Service areas</p>
              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {AREAS.map((a) => (
                  <button key={a} type="button" onClick={() => setEditDraft({ ...editDraft, areas: editDraft.areas.includes(a) ? editDraft.areas.filter((x) => x !== a) : [...editDraft.areas, a] })} className={cn("rounded-full px-3 py-1.5 font-label-sm text-label-sm transition-colors", editDraft.areas.includes(a) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="edit-bio">Bio</label>
              <textarea id="edit-bio" rows={4} className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container" value={editDraft.bio} onChange={(e) => setEditDraft({ ...editDraft, bio: e.target.value })} />
            </div>
            <div className="flex gap-2 border-t border-outline-variant pt-5">
              <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={saving} onClick={async () => {
                setSaving(true);
                try {
                  await updateTrainerProfile(editId!, editDraft);
                  setEditId(null);
                  toast("Trainer profile updated");
                } catch (err) {
                  toast(err instanceof Error ? err.message : "Save failed");
                } finally {
                  setSaving(false);
                }
              }}>
                Save changes
              </button>
              <button className="flex-1 rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEditId(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
