import { createTrainerApplication, findPendingTrainerApplication, updateTrainerApplication } from "@/db/repo";
import { err, ok, readJson, rateLimit, clientIp, requestAuditMeta, unpackError } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";
import { TRAINER_AGREEMENT_VERSION } from "@/lib/legal";

export const dynamic = "force-dynamic";

/* POST /api/trainers/apply — public self-service onboarding.
 * Hybrid: guests may apply without an account. If a Clerk session exists,
 * the application is linked to that user ID so the owner can later approve
 * and activate the same login as a "trainer".
 */
export async function POST(request: Request) {
  if (!await await await rateLimit(`trainer-apply:${clientIp(request)}`, 10)) return err("rate_limited", "Too many requests — try again in a minute", 429);

  const body = await readJson(request);
  const b = (body ?? {}) as Record<string, unknown>;
  const required = ["name", "email", "phone", "role", "specialties", "services", "exp", "languages", "areas", "bio", "gender"];
  for (const k of required) {
    if (b[k] === undefined || b[k] === null || b[k] === "") {
      return err("validation_error", `Missing field: ${k}`);
    }
  }
  // Mandatory Partner Agreement acceptance (digital signature audit trail).
  if (b.acceptedTrainerAgreement !== true) {
    return err("validation_error", "Please accept the Trainer Partner Agreement to apply");
  }
  // Dedupe: one pending application per email/phone.
  const existingApplication = await findPendingTrainerApplication(
    String(b.email),
    String(b.phone).replace(/\D/g, "").slice(-10)
  ).catch(() => null);
  if (existingApplication) {
    return err("conflict", "An application with this email or phone is already under review", 409);
  }
  try {
    const audit = requestAuditMeta(request);
    const app = await createTrainerApplication({
      name: String(b.name),
      email: String(b.email),
      phone: String(b.phone),
      password: "", // Clerk handles authentication; no password stored
      role: String(b.role),
      specialties: (b.specialties as string[]) ?? [],
      services: (b.services as string[]) ?? [],
      exp: Number(b.exp),
      languages: (b.languages as string[]) ?? [],
      areas: (b.areas as string[]) ?? [],
      bio: String(b.bio),
      refCode: typeof b.refCode === "string" ? b.refCode.slice(0, 32) : undefined,
      gender: b.gender === "f" ? "f" : "m",
      // Only accept public storage URLs or data URLs for the photo (never raw paths).
      photo:
        typeof b.photo === "string" &&
        (b.photo.startsWith("https://") || b.photo.startsWith("data:image/")) &&
        b.photo.length < 3_000_000
          ? b.photo
          : undefined,
      agreementVersion: TRAINER_AGREEMENT_VERSION,
      agreementAcceptedAt: new Date(),
      agreementAcceptedIp: audit.ip,
      agreementUserAgent: audit.userAgent,
    });
    // Link the Clerk user ID to the application (only when signed in).
    // Best-effort: a linking failure must not fail an otherwise-created
    // application (the owner can still review the unlinked row).
    if (!app.code) return err("internal_error", "Failed to create application", 500);
    let linked = false;
    try {
      const user = await getCurrentUser();
      if (user) {
        await updateTrainerApplication(app.code, { clerkUserId: user.id });
        linked = true;
      }
    } catch (e) {
      console.error("[trainers/apply] Clerk link failed", e);
    }
    return ok({ id: app.code, status: app.status, linked }, 201);
  } catch (e) {
    return unpackError(e);
  }
}

