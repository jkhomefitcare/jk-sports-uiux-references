"use client";

import { useEffect, useState } from "react";
import { LogoutButton } from "@/components/AuthGate";
import { Avatar, Drawer, toast } from "@/components/ui";
import { dataMode, toggleTrainerOff, updateTrainerProfile, useAdminData } from "@/lib/api";
import { AREAS, TRAINERS } from "@/lib/data";
import { uploadToStorage } from "@/lib/supabase";
import { getTrainer } from "@/lib/store";
import { cn } from "@/lib/utils";
import { useTrainerLang } from "../lang";

const LANGS = ["Odia", "Hindi", "English", "Bengali"];
const SPECIALTIES_ALL = ["Sports rehab", "Back pain", "Post-op care", "Mobility", "Deep tissue", "Elder care", "Yoga / breathwork", "Nutrition"];

const SETTINGS: { icon: string; label: string; anchor?: string; href?: string }[] = [
  { icon: "workspace_premium", label: "Credentials & Certifications", anchor: "prof-sec-creds" },
  { icon: "account_balance", label: "Payout Bank & UPI Details", anchor: "prof-sec-payout" },
  { icon: "shield_lock", label: "Arrival OTP & Safety Guidelines", anchor: "prof-sec-safety" },
  { icon: "support_agent", label: "Support & Clinic Desk", href: `https://wa.me/919776414450?text=${encodeURIComponent("Hi JK Home Fitcare clinic desk, I need trainer support.")}` },
];

type Prof = {
  id: string; name: string; role: string; bio?: string; photo?: string;
  rating?: number; reviews?: number; areas?: string[]; area?: string;
  languages?: string[]; specialties?: string[]; exp?: number;
  workingHours?: string; payoutUpi?: string | null; offDuty?: boolean;
  credentials?: string[];
};

export default function TrainerProfile() {
  const { t } = useTrainerLang();
  const s = useAdminData();
  const prof = ((s.trainers.find((x) => x.id === s.activeTrainerId) ?? getTrainer(s.activeTrainerId) ?? TRAINERS[0]) as unknown) as Prof;
  const areasList = prof.areas?.length ? prof.areas : prof.area ? [prof.area] : [];
  const isOff = prof.offDuty ?? s.offTrainers.includes(prof.id);
  const [available, setAvailable] = useState(true);
  const [prevOff, setPrevOff] = useState(isOff);
  if (isOff !== prevOff) { setPrevOff(isOff); setAvailable(!isOff); }

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<{
    bio: string; photo?: string; areas: string[]; languages: string[];
    specialties: string[]; exp: number; workingHours: string; payoutUpi: string;
    credentials: string[];
  }>({ bio: "", areas: [], languages: [], specialties: [], exp: 0, workingHours: "", payoutUpi: "", credentials: [] });

  const completenessChecks: { label: string; ok: boolean }[] = [
    { label: "Profile photo", ok: !!prof.photo },
    { label: "About you (bio)", ok: (prof.bio ?? "").trim().length > 20 },
    { label: "Service areas", ok: areasList.length > 0 },
    { label: "Languages", ok: (prof.languages?.length ?? 0) > 0 },
    { label: "Specialties", ok: (prof.specialties?.length ?? 0) > 0 },
    { label: "Experience years", ok: (prof.exp ?? 0) > 0 },
    { label: "Payout UPI ID", ok: !!prof.payoutUpi },
    { label: "Certificate uploaded", ok: (prof.credentials?.length ?? 0) > 0 },
  ];
  const completeness = Math.round((completenessChecks.filter((c) => c.ok).length / completenessChecks.length) * 100);
  const missing = completenessChecks.filter((c) => !c.ok).map((c) => c.label);
  const referralLink = `https://www.jkhomefitcare.in/join?ref=${prof.id}`;

  const [pendingAnchor, setPendingAnchor] = useState<string | null>(null);
  useEffect(() => {
    if (!editOpen || !pendingAnchor) return;
    const target = pendingAnchor;
    const timer = setTimeout(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setPendingAnchor(null);
    }, 80);
    return () => clearTimeout(timer);
  }, [editOpen, pendingAnchor]);

  const openEdit = (anchor?: string) => {
    setPendingAnchor(anchor ?? null);
    setDraft({
      bio: prof.bio ?? "",
      photo: prof.photo,
      areas: areasList,
      languages: prof.languages ?? [],
      specialties: prof.specialties ?? [],
      exp: prof.exp ?? 0,
      workingHours: prof.workingHours ?? "Mon-Sat 07:00-20:00",
      payoutUpi: prof.payoutUpi ?? "",
      credentials: prof.credentials ?? [],
    });
    setEditOpen(true);
  };

  const toggleAvail = async () => {
    const next = !available;
    setAvailable(next);
    try {
      if (dataMode() === "demo") await toggleTrainerOff(prof.id);
      else await updateTrainerProfile(prof.id, { offDuty: !next });
    } catch {
      setAvailable(!next);
      toast("Could not update availability — try again");
    }
  };

  const toggleList = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const save = async () => {
    setSaving(true);
    try {
      await updateTrainerProfile(prof.id, {
        bio: draft.bio,
        photo: draft.photo,
        areas: draft.areas,
        languages: draft.languages,
        specialties: draft.specialties,
        exp: draft.exp,
        workingHours: draft.workingHours,
        payoutUpi: draft.payoutUpi,
        credentials: draft.credentials,
      });
      setEditOpen(false);
      toast("Profile updated");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const chip = (active: boolean) =>
    cn("inline-flex min-h-11 items-center rounded-full px-4 font-label-sm text-label-sm transition-colors", active ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low");
  const fieldInput = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";

  return (
    <div className="flex flex-col">
      {/* header */}
      <header className="flex items-center justify-between pb-4 pt-2">
        <h1 className="font-headline-lg-mobile text-headline-lg-mobile font-bold tracking-tight text-on-surface">{t("profile")}</h1>
        <button onClick={() => openEdit()} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 font-label-lg text-label-lg text-primary transition-colors duration-200 hover:bg-surface-container active:scale-95">
          <span className="material-symbols-outlined text-[18px]">edit</span>
          <span>{t("edit")}</span>
        </button>
      </header>

      <main className="grid items-start gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
        {/* profile card */}
        <section aria-label="Specialist Profile" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              {prof.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="h-20 w-20 rounded-full border-2 border-primary-fixed object-cover" src={prof.photo} alt="" />
              ) : (
                <Avatar name={prof.name} color="#2f7563" size={80} />
              )}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary-container text-on-primary ring-2 ring-surface-container-lowest" title="Verified Specialist">
                <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-headline-sm text-headline-sm leading-tight text-on-surface">{prof.name}</h2>
              </div>
              <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">{prof.role}{prof.exp ? ` · ${prof.exp} yrs experience` : ""}</p>
              {prof.bio && <p className="mt-2 font-body-sm text-body-sm leading-relaxed text-on-surface-variant">{prof.bio}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed/50 px-2.5 py-1 font-label-sm text-label-sm text-on-tertiary-fixed">
                  <span className="material-symbols-outlined text-[15px] text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                  <span className="font-bold tabular-nums">{prof.rating ?? "New"}</span>
                  <span className="font-normal text-on-tertiary-fixed-variant">({prof.reviews ?? 0} sessions)</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-fixed/60 px-2.5 py-1 font-label-sm text-label-sm text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-[15px]">verified_user</span>
                  Verified
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* profile strength */}
        <section aria-label="Profile Strength" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">{t("profileStrength")}</h3>
            <span className="font-label-lg text-label-lg tabular-nums text-primary">{completeness}%</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${completeness}%` }} />
          </div>
          {missing.length ? (
            <p className="mt-2.5 font-body-sm text-body-sm text-on-surface-variant">
              Add: {missing.slice(0, 3).join(" · ")}{missing.length > 3 ? ` · +${missing.length - 3} more` : ""} — complete profiles get picked first for jobs.
            </p>
          ) : (
            <p className="mt-2.5 font-body-sm text-body-sm text-primary">Profile complete — great work!</p>
          )}
          <button onClick={() => openEdit()} className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-outline-variant px-3.5 font-label-sm text-label-sm hover:bg-surface-container-low active:scale-[0.98]">Complete profile</button>
        </section>

        {/* referral */}
        <section aria-label="Invite Trainers" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Invite fellow trainers</h3>
          <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Share your personal join link. Applications from your link show “referred by {prof.id}” to the owner.</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate rounded-lg bg-surface-container px-3 py-2 font-body-sm text-body-sm text-on-surface-variant">{referralLink}</span>
            <button
              className="shrink-0 rounded-lg bg-primary-container px-3 py-2 font-label-sm text-label-sm text-on-primary"
              onClick={async () => {
                try { await navigator.clipboard.writeText(referralLink); toast("Referral link copied"); }
                catch { toast(referralLink); }
              }}
            >
              Copy
            </button>
          </div>
        </section>

        </div>
        <div className="space-y-5 lg:col-span-7">
        {/* assigned sectors */}
        <section aria-label="Assigned Rourkela Sectors" className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-primary">location_on</span>
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{t("assignedSectors")}</h3>
            </div>
          </div>
          {areasList.length ? (
            <div className="flex flex-wrap gap-2">
              {areasList.map((area) => (
                <span key={area} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-label-lg text-label-lg border border-outline-variant bg-surface-container-low text-on-surface">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                  {area}
                </span>
              ))}
            </div>
          ) : (
            <p className="font-body-sm text-body-sm text-on-surface-variant">No sectors set yet — tap Edit to add your service areas.</p>
          )}
        </section>

        {/* working hours */}
        <section aria-label="Working Hours and Availability" className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-primary">schedule</span>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">{t("workingHours")}</h3>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low px-3.5 py-2.5">
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Working hours</p>
              <p className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">{prof.workingHours ?? "Mon-Sat 07:00-20:00"}</p>
            </div>
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-label-sm text-label-sm text-on-primary", available ? "bg-primary-container" : "bg-outline-variant text-on-surface-variant")}>{available ? "Active" : "Off duty"}</span>
          </div>
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="font-body-md text-body-md font-medium text-on-surface">Home Visit &amp; Studio</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant">Accepting both home &amp; clinic bookings</p>
            </div>
            <button
              aria-checked={available}
              aria-label="Toggle Home Visit and Studio availability"
              role="switch"
              onClick={() => void toggleAvail()}
              className={cn("relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2", available ? "bg-primary-container" : "bg-outline-variant")}
            >
              <span className={cn("pointer-events-none inline-block h-6 w-6 transform rounded-full bg-on-primary shadow transition duration-200", available ? "translate-x-5" : "translate-x-0")} />
            </button>
          </div>
        </section>

        {/* quick settings */}
        <section aria-label="Quick Settings" className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
          <div className="divide-y divide-outline-variant">
            {SETTINGS.map((item) => (
              <button key={item.label} type="button" onClick={() => (item.href ? window.open(item.href, "_blank", "noopener") : openEdit(item.anchor))} className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors duration-150 hover:bg-surface-container-low">
                <div className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-container-low text-primary">
                    <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  </span>
                  <span className="font-body-md text-body-md text-on-surface">{item.label}</span>
                </div>
                <span className="material-symbols-outlined text-[20px] text-on-surface-variant">chevron_right</span>
              </button>
            ))}
          </div>
        </section>

        {/* sign out */}
        <LogoutButton className="flex w-full items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3.5 font-label-lg text-label-lg text-error transition-colors duration-200 hover:bg-error-container/40 active:scale-98">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>{t("signOut")}</span>
        </LogoutButton>
        </div>
      </main>

      {/* self edit */}
      <Drawer open={editOpen} onClose={() => setEditOpen(false)} title="Edit your profile" width="max-w-lg">
        <div className="space-y-5">
          <div id="prof-sec-photo">
            <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Profile photo</p>
            <div className="flex items-center gap-3">
              {draft.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={draft.photo} alt="" className="h-14 w-14 rounded-full border-2 border-primary-fixed object-cover" />
              ) : (
                <Avatar name={prof.name} color="#2f7563" size={56} />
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
                      setDraft((d) => ({ ...d, photo: url }));
                      toast("Photo uploaded — remember to Save");
                    } catch (err) {
                      toast(err instanceof Error ? err.message : "Upload failed");
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div id="prof-sec-bio">
            <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="prof-bio">About you</label>
            <textarea id="prof-bio" rows={4} className={fieldInput} value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          </div>

          <div id="prof-sec-safety" className="rounded-lg bg-surface-container-low p-3">
            <p className="font-label-lg text-label-lg text-on-surface">Arrival OTP &amp; safety</p>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
              Sessions start only after the customer shares their 4-digit arrival OTP (or scans their QR). Never share OTPs from your side, and escalate any unsafe situation to the clinic desk immediately.
            </p>
          </div>

          <div id="prof-sec-areas">
            <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Service areas (Rourkela)</p>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
              {AREAS.map((a) => (
                <button key={a} type="button" className={chip(draft.areas.includes(a))} onClick={() => setDraft({ ...draft, areas: toggleList(draft.areas, a) })}>{a}</button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Languages</p>
            <div className="flex flex-wrap gap-1.5">
              {LANGS.map((l) => (
                <button key={l} type="button" className={chip(draft.languages.includes(l))} onClick={() => setDraft({ ...draft, languages: toggleList(draft.languages, l) })}>{l}</button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Specialties</p>
            <div className="flex flex-wrap gap-1.5">
              {SPECIALTIES_ALL.map((sp) => (
                <button key={sp} type="button" className={chip(draft.specialties.includes(sp))} onClick={() => setDraft({ ...draft, specialties: toggleList(draft.specialties, sp) })}>{sp}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="prof-exp">Experience (years)</label>
              <input id="prof-exp" type="number" min={0} max={40} className={fieldInput} value={draft.exp} onChange={(e) => setDraft({ ...draft, exp: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="prof-hrs">Working hours</label>
              <input id="prof-hrs" className={fieldInput} value={draft.workingHours} onChange={(e) => setDraft({ ...draft, workingHours: e.target.value })} placeholder="Mon-Sat 07:00-20:00" />
            </div>
          </div>

          <div id="prof-sec-payout">
            <label className="mb-1.5 block font-label-lg text-label-lg text-on-surface" htmlFor="prof-upi">Payout UPI ID</label>
            <input id="prof-upi" className={fieldInput} value={draft.payoutUpi} onChange={(e) => setDraft({ ...draft, payoutUpi: e.target.value })} placeholder="yourname@okaxis" />
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">Earnings are paid to this UPI ID on payout day.</p>
          </div>

          <div id="prof-sec-creds">
            <p className="mb-1.5 font-label-lg text-label-lg text-on-surface">Certificates &amp; credentials</p>
            <div className="space-y-1.5">
              {draft.credentials.map((url, i) => (
                <div key={`${url}-${i}`} className="flex items-center gap-2">
                  <a href={url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate rounded-lg bg-surface-container px-3 py-2 font-body-sm text-body-sm text-primary">{url.split("/").pop()}</a>
                  <button type="button" aria-label="Remove certificate" className="rounded-lg border border-outline-variant px-2 py-1.5 font-label-sm text-label-sm" onClick={() => setDraft({ ...draft, credentials: draft.credentials.filter((_, j) => j !== i) })}>✕</button>
                </div>
              ))}
            </div>
            <label className="mt-2 inline-block cursor-pointer rounded-lg border border-outline-variant px-3 py-2 font-label-sm text-label-sm hover:bg-surface-container-low">
              Upload certificate photo
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []);
                  for (const f of files) {
                    try {
                      const url = await uploadToStorage(f, "credentials");
                      setDraft((d) => ({ ...d, credentials: [...d.credentials, url] }));
                    } catch (err) {
                      toast(err instanceof Error ? err.message : "Upload failed");
                    }
                  }
                  if (files.length) toast("Certificate uploaded — remember to Save");
                }}
              />
            </label>
          </div>

          <div className="flex gap-2 border-t border-outline-variant pt-5">
            <button className="flex-1 rounded-lg bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary disabled:opacity-45" disabled={saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button className="rounded-lg border border-outline-variant px-4 py-2.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => setEditOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
