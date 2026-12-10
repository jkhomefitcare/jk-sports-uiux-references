/**
 * Supabase browser client for Storage only (browser-safe, uses the
 * publishable/anon key). Authentication is Clerk's job — when a user is
 * signed in, uploads present the Clerk session token so Supabase's
 * third-party-auth RLS can authorize the write; guests upload anonymously
 * (bucket-scoped RLS policy) exactly as before.
 *
 * If Clerk → Supabase third-party auth is configured, the Clerk token is
 * honored by RLS; if it is not (yet), the upload falls back to the anon
 * client once — uploads keep working either way (see
 * docs/clerk-supabase-setup.md for the optional proper setup).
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

declare global {
  interface Window {
    Clerk?: { session?: { getToken: () => Promise<string | null> } | null };
  }
}

async function getClerkToken(): Promise<string | null> {
  try {
    return (await window.Clerk?.session?.getToken()) ?? null;
  } catch {
    return null;
  }
}

/** Upload a File to Supabase Storage and return its public URL. */
export async function uploadToStorage(file: File, folder: string): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const safeName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_").slice(0, 80);
  const path = `${folder}/${Date.now()}-${safeName}.${ext}`;
  const options = { cacheControl: "3600", upsert: false };

  const token = typeof window !== "undefined" ? await getClerkToken() : null;
  if (token) {
    // Preferred: Clerk token (honored when Supabase third-party auth is on).
    const sbToken = createBrowserClient(url!, anon!, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const first = await sbToken.storage.from(BUCKET).upload(path, file, options);
    if (!first.error && first.data) {
      return sbToken.storage.from(BUCKET).getPublicUrl(first.data.path).data.publicUrl;
    }
    // Fall through: third-party auth not configured (yet) — retry anon below.
  }

  const sb = createBrowserClient(url!, anon!);
  const { data, error } = await sb.storage.from(BUCKET).upload(path, file, options);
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
