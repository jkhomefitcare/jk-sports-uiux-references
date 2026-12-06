import { createTrainerApplication } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, unpackError } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/trainers/apply — public self-service onboarding */
export async function POST(request: Request) {
  if (!rateLimit(`trainer-apply:${clientIp(request)}`, 10)) return err("rate_limited", "Too many requests — try again in a minute", 429);
  const body = await readJson(request);
  const b = (body ?? {}) as Record<string, unknown>;
  const required = ["name", "email", "phone", "password", "role", "specialties", "services", "exp", "languages", "areas", "bio", "gender"];
  for (const k of required) {
    if (b[k] === undefined || b[k] === null || b[k] === "") {
      return err("validation_error", `Missing field: ${k}`);
    }
  }
  if (typeof b.password !== "string" || b.password.length < 6) {
    return err("validation_error", "Password must be at least 6 characters");
  }
  try {
    const app = await createTrainerApplication({
      name: String(b.name),
      email: String(b.email),
      phone: String(b.phone),
      password: String(b.password),
      role: String(b.role),
      specialties: (b.specialties as string[]) ?? [],
      services: (b.services as string[]) ?? [],
      exp: Number(b.exp),
      languages: (b.languages as string[]) ?? [],
      areas: (b.areas as string[]) ?? [],
      bio: String(b.bio),
      gender: b.gender === "f" ? "f" : "m",
      photo: typeof b.photo === "string" ? b.photo : undefined,
    });
    return ok({ id: app.code, status: app.status }, 201);
  } catch (e) {
    return unpackError(e);
  }
}
