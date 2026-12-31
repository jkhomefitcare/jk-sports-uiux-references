"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { uploadToStorage } from "@/lib/supabase";
import { toast } from "@/components/ui";
import { cn } from "@/lib/utils";

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const colorForName = (name: string) => {
  const colors = [
    "#2b392c", "#c97b5a", "#8a7a4e", "#648761", "#4a5d55", "#7a5c4a", "#5a7a4e",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

type Profile = {
  name: string;
  phone: string | null;
  photo: string | null;
  bio: string | null;
  area: string | null;
  address: string | null;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<{
    photo: string | null;
    bio: string;
  }>({ photo: null, bio: "" });
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/customer/profile", { cache: "no-store" });
        if (res.ok) setProfile((await res.json()) as Profile);
        else if (res.status === 404) setProfile(null);
        else toast("Could not load profile");
      } catch {
        toast("Could not load profile");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const startEdit = () => {
    if (!profile) return;
    setDraft({ photo: profile.photo, bio: profile.bio ?? "" });
    setEditing(true);
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setPhotoFile(f);
    try {
      const url = await uploadToStorage(f, "customers");
      setDraft((d) => ({ ...d, photo: url }));
      toast("Photo uploaded — tap Save");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Upload failed");
    }
    e.target.value = "";
  };

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo: draft.photo, bio: draft.bio.trim() || null }),
      });
      if (!res.ok) throw new Error("Save failed");
      setProfile((p) => (p ? { ...p, photo: draft.photo, bio: draft.bio.trim() || null } : p));
      setEditing(false);
      toast("Profile saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setDraft({ photo: profile?.photo ?? null, bio: profile?.bio ?? "" });
    setEditing(false);
    setPhotoFile(null);
  };

  const name = profile?.name ?? "Customer";
  const initials = initialsOf(name);
  const accent = colorForName(name);
  const photoUrl = draft.photo ?? profile?.photo ?? null;

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-6 py-12 flex items-center justify-center min-h-[60vh]">
        <span className="material-symbols-outlined text-[40px] text-on-surface-variant animate-pulse">person</span>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-10">
      {/* Header: title + Home button */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div className="space-y-1">
          <h1 className="font-headline-lg text-headline-lg text-on-surface">My Profile</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Manage your photo and personal note. Shown on your booking receipts and dashboard.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-primary-container px-4 py-2.5 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary"
        >
          <span className="material-symbols-outlined text-lg">home</span>
          <span>Home screen</span>
        </Link>
      </div>

      <section className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 md:p-8 shadow-sm">
        <div className="space-y-6">
          {/* Photo + name */}
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl}
                    alt={name}
                    className="h-24 w-24 rounded-full border-4 border-primary object-cover"
                  />
                ) : (
                  <div
                    className="h-24 w-24 rounded-full flex items-center justify-center border-4 border-primary"
                    style={{ backgroundColor: accent, color: "#ffffff" }}
                  >
                    <span className="text-2xl font-bold">{initials}</span>
                  </div>
                )}
                {editing && (
                  <label className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary object-cover">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handlePhoto}
                    />
                    <span className="material-symbols-outlined text-[16px] text-white">camera_alt</span>
                  </label>
                )}
              </div>
              <h2 className="font-headline-md text-headline-md text-on-surface">{name}</h2>
              {profile?.phone && (
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-[16px] text-on-surface-variant/70 mr-1">phone</span>
                  {profile.phone}
                </p>
              )}
            </div>

            {/* Bio */}
            <div className="flex-1 space-y-2">
              <p className="font-label-lg text-label-lg text-on-surface">About you</p>
              {editing ? (
                <textarea
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-4 py-3 font-body-md text-body-md text-on-surface focus:border-primary-container focus:outline-none focus:ring-2 focus:ring-primary-container"
                  rows={4}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  placeholder="Write a short line about yourself…"
                />
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
                  {profile?.bio ?? "No bio yet — tap Edit to add one."}
                </p>
              )}
            </div>
          </div>

          {/* Address + area */}
          {(profile?.address || profile?.area) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.area && (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
                  <p className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider">Area</p>
                  <p className="font-body-md text-body-md text-on-surface">{profile.area}</p>
                </div>
              )}
              {profile.address && (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low p-4">
                  <p className="text-[11px] font-label-sm text-on-surface-variant uppercase tracking-wider">Address</p>
                  <p className="font-body-md text-body-md text-on-surface">{profile.address}</p>
                </div>
              )}
            </div>
          )}

          {/* Edit controls */}
          {editing && (
            <div className="pt-4 flex gap-3">
              <button
                className="flex-1 rounded-lg bg-primary-container px-4 py-3 font-label-lg text-label-lg text-on-primary transition-colors duration-200 hover:bg-primary disabled:opacity-60"
                disabled={saving}
                onClick={save}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button
                className="flex-1 rounded-lg border border-outline-variant px-4 py-3 font-label-lg text-label-lg text-on-surface transition-colors duration-200 hover:bg-surface-container-low"
                onClick={cancel}
              >
                Cancel
              </button>
            </div>
          )}

          {!editing && (
            <div className="pt-4">
              <button
                className="inline-flex items-center gap-2 rounded-lg border border-outline-variant px-4 py-3 font-label-lg text-label-lg text-primary transition-colors duration-200 hover:bg-surface-container-low"
                onClick={startEdit}
              >
                <span className="material-symbols-outlined text-[18px]">edit</span>
                <span>Edit profile</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
