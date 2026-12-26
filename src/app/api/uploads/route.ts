import { createClient } from "@supabase/supabase-js";
import { clientIp, err, ok, rateLimit } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/uploads (multipart: file, folder?) — server-mediated Storage upload.
 * Validates image type/size and folder allowlist before writing to the
 * jk-media bucket with the (server-only) service-role key when configured,
 * otherwise the anon key. Client code should use uploadToStorage() in
 * lib/supabase.ts instead of calling Supabase Storage directly — presenting
 * a Clerk RS256 token to Storage fails alg validation on this project
 * (no Clerk third-party auth), which is why uploads are mediated here.
 * Guests may upload (trainer applications), so no session is required;
 * abuse is bounded by strict type/size checks + per-IP rate limiting.
 */

const BUCKET = "jk-media"; // keep in sync with BUCKET in lib/supabase.ts
const MAX_BYTES = 5_000_000; // matches the jk_media_anon_upload RLS size policy
const ALLOWED_FOLDERS = new Set([
  "services",
  "trainers",
  "reviews",
  "credentials",
  "gallery",
  "products",
  "offers",
  "posts",
  "sessions",
  "complaints",
  "avatars",
  "exercises",
]);
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

export async function POST(request: Request) {
  if (!await await rateLimit(`uploads:${clientIp(request)}`, 20)) {
    return err("rate_limited", "Too many uploads — try again in a minute", 429);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return err("internal_error", "Upload storage is not configured", 500);
  // Service-role key (server-only env) bypasses RLS; fall back to anon key
  // (bucket allows anon INSERT) when it is not set.
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || anonKey;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return err("validation_error", "Expected a multipart form upload");
  }

  const file = form.get("file");
  if (!(file instanceof File)) return err("validation_error", "No file received");
  if (!ALLOWED_TYPES.has(file.type)) {
    return err("validation_error", "Only JPEG, PNG, WebP, GIF or AVIF images can be uploaded");
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return err("validation_error", "Image must be between 1 byte and 5 MB");
  }

  const rawFolder = String(form.get("folder") ?? "trainers");
  const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : "trainers";

  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const safeName = file.name
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_{2,}/g, "_")
    .slice(0, 80);
  const path = `${folder}/${Date.now()}-${safeName}.${ext}`;

  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: "3600",
    upsert: false,
  });
  if (error || !data) {
    console.error("[api/uploads] storage upload failed", error?.message);
    return err("internal_error", "Upload failed — please try again");
  }

  const publicUrl = sb.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl;
  return ok({ url: publicUrl, path: data.path }, 201);
}


