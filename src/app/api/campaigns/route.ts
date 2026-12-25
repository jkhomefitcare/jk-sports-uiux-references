import { createCampaign } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { createCampaignSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/campaigns — owner creates/sends a campaign */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = createCampaignSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid input");
  try {
    const campaign = await createCampaign(parsed.data);
    return ok(campaign, 201);
  } catch (e) {
    return unpackError(e);
  }
}

