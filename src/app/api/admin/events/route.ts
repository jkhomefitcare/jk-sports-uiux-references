import { createEvent, listEvents } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";

const eventSchema = z.object({
  name: z.string().min(3).max(120),
  type: z.enum(["Competition", "Workshop", "Fitness Run", "Challenge"]),
  feePaise: z.coerce.number().int().min(0),
  date: z.string().min(1),
  deadline: z.string().min(1),
  venue: z.string().min(2).max(200),
  maxParticipants: z.coerce.number().int().min(1),
  imageUrl: z.string().max(500).optional(),
  description: z.string().max(2000).optional(),
  categories: z.array(z.string()).max(12).optional(),
  highlights: z.array(z.string()).max(12).optional(),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/events — all events (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok(await listEvents());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/events — create an event (owner) */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = eventSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid event");
  try {
    const event = await createEvent(parsed.data);
    return ok(event, 201);
  } catch (e) {
    return unpackError(e);
  }
}

