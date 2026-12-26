import { resolveTrainerRowForClerk, withdrawTrainerInterest } from "@/db/repo";
import { apiSession, err, ok, readJson, trainerAgreementBlocked } from "@/lib/api-server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ bookingId: z.string().min(1) });

/* POST /api/trainer/interest/withdraw — trainer withdraws availability. */
export async function POST(request: Request) {
  let session;
  try {
    session = await apiSession();
  } catch (e) {
    console.error("[trainer/interest/withdraw] Clerk session lookup failed", e);
    return err("internal_error", "Authentication service unavailable. Please try again later.", 500);
  }
  if (!session) return err("unauthorized", "Login required", 401);
  if (session.role !== "trainer") return err("forbidden", "Trainer login required", 403);

  const parsed = bodySchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "bookingId required");

  try {
    const row = await resolveTrainerRowForClerk(session.userId, session.email);
    if (!row?.code) return err("not_found", "Trainer profile linked to this account not found", 404);
    await withdrawTrainerInterest(parsed.data.bookingId, row.code);
    return ok({ ok: true, status: "withdrawn" });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg === "not_found") return err("not_found", "Interest not found", 404);
    if (msg === "trainer_not_found") return err("not_found", "Trainer profile not found", 404);
    console.error("[trainer/interest/withdraw] failed", e);
    return err("internal_error", "Could not withdraw your interest");
  }
}
