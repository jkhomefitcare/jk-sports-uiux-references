import { resolveTrainerRowForClerk, updateTrainerApplication } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* PATCH /api/admin/trainers/[id] — profile edit.
 * Owner: full edit. Trainer: own profile only, role/services locked (admin-only fields). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return err("unauthorized", "Login required", 401);
  const { id } = await params;

  const isOwner = user.role === "owner";
  if (!isOwner) {
    if (user.role !== "trainer") return err("forbidden", "Forbidden", 403);
    const own = await resolveTrainerRowForClerk(user.id, user.email);
    if (!own?.code || own.code !== id) return err("forbidden", "You can only edit your own profile", 403);
  }

  const body = ((await readJson(request)) ?? {}) as Record<string, unknown>;
  const patch: {
    name?: string; role?: string; specialties?: string[]; services?: string[];
    exp?: number; languages?: string[]; areas?: string[]; bio?: string; photo?: string;
    phone?: string; listed?: boolean; workingHours?: string; payoutUpi?: string; offDuty?: boolean;
    commissionPct?: number; credentials?: string[];
  } = {};
  if (typeof body.name === "string") patch.name = body.name;
  if (isOwner && typeof body.role === "string") patch.role = body.role;
  if (Array.isArray(body.specialties)) patch.specialties = body.specialties;
  if (isOwner && Array.isArray(body.services)) patch.services = body.services;
  if (typeof body.exp === "number") patch.exp = body.exp;
  if (typeof body.phone === "string") patch.phone = body.phone;
  if (Array.isArray(body.languages)) patch.languages = body.languages;
  if (Array.isArray(body.areas)) patch.areas = body.areas;
  if (typeof body.bio === "string") patch.bio = body.bio;
  if (typeof body.photo === "string") patch.photo = body.photo;
  if (isOwner && typeof body.listed === "boolean") patch.listed = body.listed;
  if (typeof body.workingHours === "string") patch.workingHours = body.workingHours;
  if (typeof body.payoutUpi === "string") patch.payoutUpi = body.payoutUpi;
  if (typeof body.offDuty === "boolean") patch.offDuty = body.offDuty;
  if (isOwner && typeof body.commissionPct === "number") patch.commissionPct = body.commissionPct;
  if (Array.isArray(body.credentials)) patch.credentials = body.credentials.filter((x): x is string => typeof x === "string");
  try {
    const done = await updateTrainerApplication(id, patch);
    if (!done) return err("not_found", "Trainer not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
