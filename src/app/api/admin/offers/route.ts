import { createOffer, listOffers } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const offerSchema = z.object({
  title: z.string().min(1).max(120),
  subtitle: z.string().max(240).optional(),
  style: z.enum(["bar", "hero", "card"]).default("bar"),
  imageUrl: z.string().max(2000).optional(),
  couponCode: z.string().max(40).optional(),
  discountPct: z.coerce.number().min(0).max(100).optional(),
  discountFlatPaise: z.coerce.number().min(0).optional(),
  linkHref: z.string().max(300).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  active: z.boolean().optional(),
  sortOrder: z.coerce.number().optional(),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/offers — all offers (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok(await listOffers());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/offers — create an offer */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = offerSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid offer");
  try {
    const offer = await createOffer(parsed.data);
    return ok(offer, 201);
  } catch (e) {
    return unpackError(e);
  }
}

