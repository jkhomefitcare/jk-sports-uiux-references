import { claimTrainerJob, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err, ok, readJson, trainerAgreementBlocked } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/trainer/claim — signed-in trainer claims an open confirmed job. */
export async function POST(request: Request) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[trainer/claim] Clerk session lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "trainer") return err("forbidden", "Trainer login required", 403);
  if (await trainerAgreementBlocked(session)) return err("agreement_required", "Please accept the current Trainer Partner Agreement to continue", 403);

  const body = await readJson(request);
  const bookingId = (body as { bookingId?: unknown })?.bookingId;
  if (typeof bookingId !== "string" || !bookingId) {
    return err("validation_error", "bookingId required");
  }

  try {
    const row = await resolveTrainerRowForClerk(session.userId, session.email);
    if (!row?.code) return err("not_found", "No trainer profile linked to this account", 404);
    await claimTrainerJob(bookingId, row.code);
    return ok({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "not_found") return err("not_found", "Booking not found", 404);
    if (msg === "job_unavailable") return err("conflict", "This job is no longer available", 409);
    if (msg === "service_mismatch") return err("validation_error", "This job is outside your listed services", 400);
    if (msg === "trainer_unavailable") return err("conflict", "You are marked off duty — turn duty on to claim jobs", 409);
    if (msg === "trainer_not_found") return err("not_found", "Trainer profile not found", 404);
    console.error("[trainer/claim] failed", e);
    return err("internal_error", "Could not claim this job");
  }
}

