/**
 * Supabase browser client for Storage only (browser-safe, uses the
 * publishable/anon key). Authentication is Clerk's job; Clerk tokens are
 * deliberately NOT presented to Supabase here — Clerk third-party auth is
 * not configured on this project (supabase-jk-sports,
 * ulkppopxilhyyydfdowz), so Storage rejects the Clerk RS256 JWT with
 * `"alg" (Algorithm) Header Parameter value not allowed`. The jk-media
 * bucket is public with anon INSERT/UPDATE/DELETE policies, so uploads
 * go through the anon client directly.
 *
 * Server-side auth helpers live in ./auth-server (never import that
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

/**
 * Upload a File to Supabase Storage via the server-mediated /api/uploads
 * route (validates type/size/folder server-side) and return its public URL.
 * Large images are downscaled client-side first to save storage/egress.
 */
export async function uploadToStorage(file: File, folder: string): Promise<string> {
  let uploadFile: File | Blob = file;
  if (file.type.startsWith("image/") && file.size > 2_000_000) {
    try {
      const blob = await (await fetch(await fileToDataUrl(file))).blob();
      if (blob && blob.size < file.size) uploadFile = blob;
    } catch {
      // Compression unavailable/failed — fall back to the original file.
    }
  }

  const form = new FormData();
  form.append("file", uploadFile, file.name);
  form.append("folder", folder);
  const res = await fetch("/api/uploads", { method: "POST", body: form });
  const payload = (await res.json().catch(() => null)) as { url?: string; error?: { message?: string } } | null;
  if (!res.ok || !payload?.url) throw new Error(payload?.error?.message ?? "Upload failed");
  return payload.url;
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
