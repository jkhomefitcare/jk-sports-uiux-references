import { expressTrainerInterest, resolveTrainerRowForClerk } from "@/db/repo";
import { apiSession, err, ok, readJson, trainerAgreementBlocked } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  bookingId: z.string().min(1),
  note: z.string().max(300).optional(),
});

function mapInterestError(e: unknown) {
  const msg = e instanceof Error ? e.message : "";
  if (msg === "not_found") return err("not_found", "Booking not found", 404);
  if (msg === "job_unavailable") return err("conflict", "This request is no longer open", 409);
  if (msg === "service_mismatch") return err("validation_error", "This request is outside your listed services", 400);
  if (msg === "trainer_unavailable") return err("conflict", "You are marked off duty — turn duty on to express interest", 409);
  if (msg === "trainer_not_found") return err("not_found", "Trainer profile not found", 404);
  console.error("[trainer/interest] failed", e);
  return err("internal_error", "Could not record your interest");
}

/* POST /api/trainer/interest — trainer says "I'm available"; admin decides. */
export async function POST(request: Request) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[trainer/interest] Clerk session lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "trainer") return err("forbidden", "Trainer login required", 403);
  if (await trainerAgreementBlocked(session)) return err("agreement_required", "Please accept the current Trainer Partner Agreement to continue", 403);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "bookingId required");

  try {
    const row = await resolveTrainerRowForClerk(session.userId, session.email);
    if (!row?.code) return err("not_found", "Trainer profile linked to this account not found", 404);
    await expressTrainerInterest(parsed.data.bookingId, row.code, parsed.data.note);
    return ok({ ok: true, interested: true, status: "interested" });
  } catch (e) {
    return mapInterestError(e);
  }
}
