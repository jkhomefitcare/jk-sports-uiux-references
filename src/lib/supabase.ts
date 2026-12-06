/**
 * Supabase Storage client (browser-safe, uses the publishable/anon key).
 * The `jk-media` bucket is public for reads; writes are allowed via a
 * bucket-scoped RLS policy. For production, replace with service-role
 * uploads + signed URLs.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const BUCKET = "jk-media";

export function getSupabase() {
  if (!url || !anon) throw new Error("Supabase env vars missing");
  return createClient(url, anon);
}

const safeName = (name: string) =>
  name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_").slice(0, 80);

/**
 * Upload a File to Supabase Storage and return its public URL.
 * folder: "gallery" | "trainers" | "avatars"
 */
export async function uploadToStorage(file: File, folder: string): Promise<string> {
  const sb = getSupabase();
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const allowed = ext === "jpg" || ext === "jpeg" || ext === "png" || ext === "webp" ? ext : "jpg";
  const path = `${folder}/${Date.now()}-${safeName(file.name)}.${allowed}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, {
    contentType: file.type || "image/jpeg",
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) throw new Error(error.message);
  const { data } = sb.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/** Convert an image File to a small data URL (preview only). */
export async function fileToDataUrl(file: File, maxDim = 1600, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const temp = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas");
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(temp);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch (e) {
        URL.revokeObjectURL(temp);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(temp);
      reject(new Error("image-load"));
    };
    img.src = temp;
  });
}
