import { createService, listAllServices } from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

/** Public catalogue surfaces refresh immediately after admin edits. */
function revalidateCatalog() {
  try {
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/book");
  } catch { /* ISR hourly fallback still applies */ }
}

const serviceSchema = z.object({
  slug: z.string().min(2).max(80),
  name: z.string().min(2).max(100),
  tagline: z.string().min(2).max(200),
  emoji: z.string().max(16).optional().default(""),
  pricePaise: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(5).max(480),
  modes: z.array(z.enum(["home", "centre", "hospital"])).min(1),
  imageUrl: z.string().trim().max(600).optional().transform((v) => (v && v.startsWith("https://") ? v : "")),
  description: z.string().min(10),
  includes: z.array(z.string()).min(1),
  benefits: z.array(z.string()).min(1),
  checklist: z.array(z.string()).min(1),
  badge: z.string().max(40).nullable().optional(),
  active: z.boolean().optional().default(true),
});

export const dynamic = "force-dynamic";

/* GET /api/admin/services — all services including inactive (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    return ok(await listAllServices());
  } catch (e) {
    return unpackError(e);
  }
}

/* POST /api/admin/services — create a service (owner) */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = serviceSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid service");
  try {
    const service = await createService(parsed.data);
    revalidateCatalog();
    return ok(service, 201);
  } catch (e) {
    return unpackError(e);
  }
}
