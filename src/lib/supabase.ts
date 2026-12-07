/**
 * Supabase browser client (browser-safe, uses the publishable/anon key).
 * The `jk-media` bucket is public for reads; writes are allowed via a
 * bucket-scoped RLS policy. For production, replace with service-role
 * uploads + signed URLs.
 *
 * Server-side auth helpers live in ./supabase-server (never import that
 * module from a Client Component).
 */

import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const BUCKET = "jk-media";

export function getSupabase() {
  if (!url || !anon) throw new Error("Supabase env vars missing");
  return createBrowserClient(url, anon);
}

/** Upload a File to Supabase Storage and return its public URL. */
export async function uploadToStorage(file: File, folder: string): Promise<string> {
  const sb = getSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_").slice(0, 80);
  const path = `${folder}/${Date.now()}-${safeName}.${ext}`;
  const { data, error } = await sb.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });
  if (error || !data) throw new Error(error?.message ?? "Upload failed");
  return sb.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl;
}

/** Downscale an image File to a data URL (client-side, for previews). */
export async function fileToDataUrl(file: File, maxDim = 1600, quality = 0.82): Promise<string> {
  const img = new Image();
  const objectUrl = URL.createObjectURL(file);
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = objectUrl;
  });
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(img, 0, 0, w, h);
  URL.revokeObjectURL(objectUrl);
  return canvas.toDataURL("image/jpeg", quality);
}
