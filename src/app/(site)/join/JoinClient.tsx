"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import posthog from "posthog-js";
import { createBrowserClient } from "@supabase/ssr";
import { toast } from "@/components/ui";
import { applyAsTrainer } from "@/lib/api";
import { AREAS } from "@/lib/data";
import { uploadToStorage } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import TrainerAgreementContent from "@/components/legal/TrainerAgreementContent";
import Reveal from "@/components/Reveal";
import { TRAINER_AGREEMENT_VERSION } from "@/lib/legal";

const ROLES = [
  { key: "physiotherapy", label: "Physiotherapist", services: ["physiotherapy", "rehab-program", "hospital-care"] },
  { key: "sports-massage", label: "Sports Massage Therapist", services: ["sports-massage", "home-massage"] },
  { key: "strength", label: "Strength & Conditioning Coach", services: ["strength-conditioning", "sports-training"] },
  { key: "wellness", label: "Wellness / Yoga Practitioner", services: ["home-massage", "steam-sauna"] },
];

const SPECIALTIES = ["Sports rehab", "Back pain", "Post-op care", "Mobility", "Deep tissue", "Elder care", "Yoga / breathwork", "Nutrition"];

export function JoinClient() {
  const { user: clerkUser } = useUser();
  const refCode = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") ?? undefined : undefined;
  const signedInEmail = clerkUser?.primaryEmailAddress?.emailAddress ?? null;
  const [prefilledFor, setPrefilledFor] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState(ROLES[0].key);
  const [specialties, setSpecialties] = useState<string[]>(["Sports rehab"]);
  const [exp, setExp] = useState(2);
  const [languages, setLanguages] = useState<string[]>(["Odia", "Hindi"]);
  const [areas, setAreas] = useState<string[]>(["Sector 5"]);
  const [gender, setGender] = useState<"m" | "f">("m");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [acceptedAgreement, setAcceptedAgreement] = useState(false);

  // Pre-fill name/email from the Clerk user when signed in (once per account).
  // Adjusting state during render is the React-recommended pattern here —
  // the Clerk user is an external value that arrives asynchronously.
  if (clerkUser && prefilledFor !== clerkUser.id) {
    setPrefilledFor(clerkUser.id);
    setName(clerkUser.fullName ?? "");
    setEmail(clerkUser.primaryEmailAddress?.emailAddress ?? "");
  }
  // Profile photo: a user-chosen upload wins; otherwise fall back to the
  // signed-in Clerk user's avatar (derived, no state needed).
  const effectivePhoto = photo ?? (clerkUser?.hasImage ? clerkUser.imageUrl : null);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast("Please choose an image file");
    setPhotoFile(f);
    setPhoto(URL.createObjectURL(f));
    setPhotoName(f.name);
  };

  const valid = name.trim().length > 1 && /.+@.+\..+/.test(email) && /^\d{10}$/.test(phone.replace(/\D/g, "")) && bio.trim().length > 10 && acceptedAgreement;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const r = ROLES.find((x) => x.key === role)!;
      let photoUrl: string | undefined;
      if (photoFile) {
        photoUrl = await uploadToStorage(photoFile, "trainers");
        try { if (process.env.NEXT_PUBLIC_POSTHOG_KEY) posthog.capture("trainer_photo_uploaded", { folder: "trainers" }); } catch { /* analytics optional */ }
      } else if (effectivePhoto && !effectivePhoto.startsWith("blob:")) {
        photoUrl = effectivePhoto;
      }
      await applyAsTrainer({
        name: name.trim(),
        email: email.trim() || signedInEmail || "",
        phone: "+91 " + phone.replace(/\D/g, "").slice(-10),
        role: r.label,
        services: r.services,
        specialties,
        exp: Number(exp),
        languages,
        areas,
        bio: bio.trim(),
        gender,
        photo: photoUrl ?? undefined,
        refCode,
        acceptedTrainerAgreement: true,
      });
      try { if (process.env.NEXT_PUBLIC_POSTHOG_KEY) posthog.capture("trainer_application_submitted", {
        role: r.label,
        experience_years: Number(exp),
        specialty_count: specialties.length,
        area_count: areas.length,
        has_photo: Boolean(photoUrl),
        linked_to_account: Boolean(clerkUser),
      }); } catch { /* analytics optional */ }
      setDone(true);
    } catch (e) {
      try { if (process.env.NEXT_PUBLIC_POSTHOG_KEY) posthog.capture("trainer_application_failed", { message: e instanceof Error ? e.message : "unknown" }); } catch { /* analytics optional */ }
      // Surface the server's own message (validation / rate limit / login
      // required) instead of hiding every failure behind one generic toast.
      toast(e instanceof Error && e.message ? e.message : "Could not submit your application — please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center">
          <span className="material-symbols-outlined mx-auto text-[48px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>assignment_turned_in</span>
          <h1 className="mt-3 font-headline-md text-headline-md text-on-surface">Application submitted 🎉</h1>
          <p className="mt-2 font-body-md text-body-md text-on-surface-variant">
            Thanks, {name.split(" ")[0]}! Our owner reviews every application. Once approved, you can sign in and start taking bookings.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" className="rounded-lg bg-primary-container px-6 py-3 font-label-lg text-label-lg text-on-primary transition-colors hover:bg-primary">Back to website</Link>
            <Link href="/sign-in" className="rounded-lg border border-outline-variant bg-surface-container-lowest px-6 py-3 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low">
              Sign in when approved
            </Link>
          </div>
          {!clerkUser && (
            <p className="mt-4 font-body-sm text-body-sm text-on-surface-variant">
              Tip: create a free account now to link this application to your login — after approval, that account becomes your trainer app.
            </p>
          )}
        </div>
      </div>
    );
  }

  const input = "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 font-body-md text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container";
  const label = "mb-1.5 block font-label-lg text-label-lg text-on-surface";

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <Reveal enter>
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-surface-container px-3.5 py-1.5 font-label-sm text-label-sm text-primary">
            <span className="h-2 w-2 rounded-full bg-secondary" /> Trainer onboarding
          </span>
          <h1 className="mt-3 font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">Join the JK care team</h1>
          <p className="mt-2 max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Verified professionals across Rourkela — massage therapists, physiotherapists, coaches and yoga practitioners. Tell us about yourself, upload a photo, and we&apos;ll be in touch.
          </p>
        </div>
      </Reveal>

      <div className="space-y-6 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 md:p-8">
        {/* photo */}
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative shrink-0">
            {effectivePhoto ? (
              // Local preview may be a blob: URL — next/image does not support it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={effectivePhoto} alt="Profile preview" className="h-24 w-24 rounded-full border-2 border-primary-fixed object-cover" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-surface-container text-primary">
                <span className="material-symbols-outlined text-[36px]">person</span>
              </div>
            )}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <p className="font-headline-sm text-headline-sm text-on-surface">Profile photo</p>
            <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">A clear, professional headshot helps customers trust you.</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
            <button className="mt-3 inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container-low" onClick={() => fileRef.current?.click()}>
              <span className="material-symbols-outlined text-[18px] text-primary">add_a_photo</span>
              {photoName ?? "Upload photo"}
            </button>
          </div>
        </div>

        {/* name / email / phone */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="j-name">Full name</label>
            <input id="j-name" className={input} placeholder="e.g. Ananya Patnaik" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="j-phone">Phone (WhatsApp)</label>
            <input id="j-phone" className={input} inputMode="tel" placeholder="+91 98XXX XXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="j-email">Email</label>
            <input id="j-email" type="email" className={input} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="flex items-end">
            {clerkUser ? (
              <div className="w-full rounded-lg border border-primary-container bg-primary-fixed/40 px-4 py-3">
                <p className="font-label-sm text-label-sm text-primary">✓ Will be linked to your account</p>
                <p className="mt-0.5 font-body-sm text-body-sm text-on-surface">{signedInEmail}</p>
              </div>
            ) : (
              <div className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3">
                <p className="font-label-sm text-label-sm text-on-surface-variant">Applying without an account</p>
                <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                  That&apos;s fine — we&apos;ll review your application. Sign in first to link it to your login instead.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* role */}
        <div>
          <p className={label}>I want to work as</p>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button key={r.key} type="button" onClick={() => setRole(r.key)} className={cn("rounded-full px-4 py-2 font-label-lg text-label-lg transition-colors", role === r.key ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* specialty + experience + gender */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className={label}>Specialties</p>
            <div className="flex flex-wrap gap-2">
              {SPECIALTIES.map((s) => (
                <button key={s} type="button" onClick={() => toggle(specialties, setSpecialties, s)} className={cn("rounded-full px-3.5 py-1.5 font-label-sm text-label-sm transition-colors", specialties.includes(s) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <div>
              <label className={label} htmlFor="j-exp">Experience (years)</label>
              <input id="j-exp" type="number" min={0} max={40} className={input} value={exp} onChange={(e) => setExp(Number(e.target.value))} />
            </div>
            <div>
              <p className={label}>Gender</p>
              <div className="flex gap-2">
                {(["m", "f"] as const).map((g) => (
                  <button key={g} type="button" onClick={() => setGender(g)} className={cn("flex-1 rounded-lg px-4 py-2.5 font-label-lg text-label-lg transition-colors", gender === g ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                    {g === "m" ? "Male" : "Female"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* languages + areas */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <p className={label}>Languages</p>
            <div className="flex flex-wrap gap-2">
              {["Odia", "Hindi", "English", "Bengali"].map((l) => (
                <button key={l} type="button" onClick={() => toggle(languages, setLanguages, l)} className={cn("rounded-full px-3.5 py-1.5 font-label-sm text-label-sm transition-colors", languages.includes(l) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className={label}>Service areas (Rourkela)</p>
            <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
              {AREAS.map((a) => (
                <button key={a} type="button" onClick={() => toggle(areas, setAreas, a)} className={cn("rounded-full px-3.5 py-1.5 font-label-sm text-label-sm transition-colors", areas.includes(a) ? "bg-primary-container text-on-primary" : "border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low")}>
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* bio */}
        <div>
          <label className={label} htmlFor="j-bio">About you</label>
          <textarea id="j-bio" rows={4} className={input} placeholder="Credentials, experience, and what customers can expect from you…" value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>

        {/* Partner agreement (mandatory digital acceptance) */}
        <div>
          <p className={label}>Trainer Partner Agreement · {TRAINER_AGREEMENT_VERSION}</p>
          <div
            aria-label="Trainer Partner, Confidentiality and Non-Circumvention Agreement"
            className="max-h-72 overflow-y-auto rounded-xl border border-outline-variant bg-surface-container-low p-5"
          >
            <TrainerAgreementContent />
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={acceptedAgreement}
              onChange={(e) => setAcceptedAgreement(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-outline-variant text-primary-container focus:ring-2 focus:ring-primary-container"
            />
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              I have read and agree to the Trainer Partner, Confidentiality &amp; Non-Circumvention Agreement ({TRAINER_AGREEMENT_VERSION}),
              including the non-circumvention covenant, in-app routing of extensions, and the 60/40 revenue share. I understand
              my acceptance is recorded with a timestamp, IP address, and device details.
            </span>
          </label>
        </div>

        <button className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary-container font-label-lg text-label-lg text-on-primary transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-45" disabled={!valid || busy} onClick={submit}>
          <span className="material-symbols-outlined text-[20px]">send</span>
          {busy ? "Submitting…" : "Submit application"}
        </button>
        {!valid && <p className="text-center font-body-sm text-body-sm text-on-surface-variant">Complete all fields, accept the Partner Agreement, and use a 10-digit phone to submit.</p>}
      </div>
    </div>
  );
}
