import { createWhatsAppTemplate } from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { whatsappTemplateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* POST /api/admin/whatsapp/templates — owner adds a quick-reply template */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = whatsappTemplateSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid template");
  }
  try {
    const row = await createWhatsAppTemplate(parsed.data);
    return ok(row, 201);
  } catch (e) {
    return unpackError(e);
  }
}

