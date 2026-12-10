import { updateTrainerApplication } from "@/db/repo";
import { err, ok, readJson, unpackError } from "@/lib/api-server";
import { getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* PATCH /api/admin/trainers/[id] — owner edits an approved trainer's profile */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const body = ((await readJson(request)) ?? {}) as Record<string, unknown>;
  const patch: {
    name?: string; role?: string; specialties?: string[]; services?: string[];
    exp?: number; languages?: string[]; areas?: string[]; bio?: string; photo?: string;
  } = {};
  if (typeof body.name === "string") patch.name = body.name;
  if (typeof body.role === "string") patch.role = body.role;
  if (Array.isArray(body.specialties)) patch.specialties = body.specialties;
  if (Array.isArray(body.services)) patch.services = body.services;
  if (typeof body.exp === "number") patch.exp = body.exp;
  if (Array.isArray(body.languages)) patch.languages = body.languages;
  if (Array.isArray(body.areas)) patch.areas = body.areas;
  if (typeof body.bio === "string") patch.bio = body.bio;
  if (typeof body.photo === "string") patch.photo = body.photo;
  try {
    const done = await updateTrainerApplication(id, patch);
    if (!done) return err("not_found", "Trainer not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
