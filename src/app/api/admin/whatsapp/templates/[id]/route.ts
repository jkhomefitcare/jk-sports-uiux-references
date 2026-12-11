import { deleteWhatsAppTemplate, updateWhatsAppTemplate } from "@/db/repo";
import { err, ok, readJson, requireRoleGate, unpackError } from "@/lib/api-server";
import { whatsappTemplatePatchSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

/* PATCH /api/admin/whatsapp/templates/[id] — owner edits a template */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = whatsappTemplatePatchSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid template");
  }
  try {
    const { id } = await params;
    const row = await updateWhatsAppTemplate(id, parsed.data);
    if (!row) return err("not_found", "Template not found", 404);
    return ok(row);
  } catch (e) {
    return unpackError(e);
  }
}

/* DELETE /api/admin/whatsapp/templates/[id] — owner removes a template */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const { id } = await params;
    const removed = await deleteWhatsAppTemplate(id);
    if (!removed) return err("not_found", "Template not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
