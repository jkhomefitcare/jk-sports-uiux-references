import { createTrainerApplication, updateTrainerApplication } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";
import { getCurrentUserRole, getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

/* POST /api/trainers/apply — public self-service onboarding.
 * Hybrid: guests may apply without an account. If a Supabase session exists,
 * the application is linked to that user ID so the owner can later approve
 * and activate the same login as a "trainer".
 */
export async function POST(request: Request) {
  if (!rateLimit(`trainer-apply:${clientIp(request)}`, 10)) return err("rate_limited", "Too many requests — try again in a minute", 429);

  const body = await readJson(request);
  const b = (body ?? {}) as Record<string, unknown>;
  const required = ["name", "email", "phone", "role", "specialties", "services", "exp", "languages", "areas", "bio", "gender"];
  for (const k of required) {
    if (b[k] === undefined || b[k] === null || b[k] === "") {
      return err("validation_error", `Missing field: ${k}`);
    }
  }
  try {
    const app = await createTrainerApplication({
      name: String(b.name),
      email: String(b.email),
      phone: String(b.phone),
      password: "", // Supabase handles authentication; no password stored
      role: String(b.role),
      specialties: (b.specialties as string[]) ?? [],
      services: (b.services as string[]) ?? [],
      exp: Number(b.exp),
      languages: (b.languages as string[]) ?? [],
      areas: (b.areas as string[]) ?? [],
      bio: String(b.bio),
      gender: b.gender === "f" ? "f" : "m",
      // Only accept public storage URLs or data URLs for the photo (never raw paths).
      photo:
        typeof b.photo === "string" &&
        (b.photo.startsWith("https://") || b.photo.startsWith("data:image/")) &&
        b.photo.length < 3_000_000
          ? b.photo
          : undefined,
    });
    // Link the Supabase user ID to the application (only when signed in)
    const supabase = await getServerSupabase();
    if (!app.code) return err("internal_error", "Failed to create application", 500);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await updateTrainerApplication(app.code, { supabaseUserId: String(user.id) });
    }
    return ok({ id: app.code, status: app.status, linked: Boolean(user) }, 201);
  } catch (e) {
    return unpackError(e);
  }
}
