"use client";

import { useRef, useState } from "react";
import { PageHeader } from "@/components/admin";
import { toast } from "@/components/ui";
import { addGalleryItem, removeGalleryItem, useAdminData } from "@/lib/api";
import { uploadToStorage } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export default function AdminGallery() {
  const s = useAdminData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const upload = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast("Please choose an image file");
      return;
    }
    setPendingFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const publish = async () => {
    if (!preview || !pendingFile) return;
    setBusy(true);
    try {
      const url = await uploadToStorage(pendingFile, "gallery");
      await addGalleryItem({ src: url, caption: caption || undefined });
      toast("Photo published to the website gallery");
      setPreview(null);
      setPendingFile(null);
      setCaption("");
      if (fileRef.current) fileRef.current.value = "";
      await s.refresh?.();
    } catch {
      toast("Publish failed — try again");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    await removeGalleryItem(id);
    toast("Photo removed from gallery");
    await s.refresh?.();
  };

  return (
    <>
      <PageHeader title="Gallery" sub="Upload photos from here — they appear instantly on the public website's gallery page." />

      {/* Upload zone */}
      <div
        className={cn(
          "mb-6 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          drag ? "border-primary bg-primary-fixed/30" : "border-outline-variant bg-surface-container-lowest"
        )}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
      >
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files)} />
        <span className="material-symbols-outlined text-[40px] text-primary">add_photo_alternate</span>
        <p className="mt-2 font-headline-sm text-headline-sm text-on-surface">Drop a photo here or <button className="text-primary underline underline-offset-4" onClick={() => fileRef.current?.click()}>browse</button></p>
        <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">JPG / PNG · auto-compressed for the web</p>

        {preview && (
          <div className="mt-5 rounded-xl border border-outline-variant bg-surface-container-low p-4 text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Preview" className="max-h-64 w-full rounded-lg object-cover" />
            <input
              className="input mt-3"
              placeholder="Caption (optional) — e.g. Sector 5 studio session"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-primary btn-sm" disabled={busy} onClick={publish}>
                <span className="material-symbols-outlined text-[18px]">publish</span> Publish to gallery
              </button>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => { setPreview(null); setCaption(""); if (fileRef.current) fileRef.current.value = ""; }}>
                Discard
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Existing items */}
      <div className="flex items-center justify-between">
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Published photos ({s.gallery.length})</h2>
        <span className="font-label-sm text-label-sm text-on-surface-variant">Live on /gallery</span>
      </div>
      {s.gallery.length === 0 ? (
        <p className="mt-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center font-body-sm text-body-sm text-on-surface-variant">
          No photos yet — upload your first one above.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {s.gallery.map((g) => (
            <figure key={g.id} className="group relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.src} alt={g.caption ?? ""} className="aspect-[4/3] w-full object-cover" />
              <figcaption className="flex items-center justify-between gap-2 bg-surface/95 px-3 py-2">
                <span className="truncate font-label-sm text-label-sm text-on-surface">{g.caption ?? (g.source === "upload" ? "Uploaded photo" : "JK Sports & Wellness")}</span>
                {g.source === "upload" && (
                  <button
                    className="shrink-0 rounded-full p-1 text-on-surface-variant transition-colors hover:bg-error/10 hover:text-error"
                    aria-label="Remove photo"
                    onClick={() => remove(g.id)}
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
