import { z } from "zod";
import { acceptTrainerAgreementForClerk } from "@/db/repo";
import { err, ok, readJson, requestAuditMeta, requireRoleGate, unpackError } from "@/lib/api-server";
import { TRAINER_AGREEMENT_VERSION } from "@/lib/legal";

export const dynamic = "force-dynamic";

const acceptSchema = z.object({
  accepted: z.literal(true, { message: "Please accept the Trainer Partner Agreement to continue" }),
});

/* POST /api/trainer/accept-agreement — trainer digitally signs the current
 * Partner & Non-Circumvention Agreement (logs Clerk ID, IP, user-agent,
 * timestamp). Required by the /trainer gate when agreementAcceptedAt is
 * null or the stored version is outdated. */
export async function POST(request: Request) {
  const gate = await requireRoleGate("trainer", { skipAgreementGate: true });
  if (gate.response) return gate.response;
  const parsed = acceptSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Agreement acceptance is required");
  try {
    const meta = requestAuditMeta(request);
    const done = await acceptTrainerAgreementForClerk(gate.session!.userId, gate.session!.email, {
      version: TRAINER_AGREEMENT_VERSION,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
    if (!done) return err("not_found", "No trainer profile is linked to this account yet", 404);
    return ok({ ok: true, agreementVersion: TRAINER_AGREEMENT_VERSION, agreementAcceptedAt: new Date().toISOString() });
  } catch (e) {
    return unpackError(e);
  }
}

