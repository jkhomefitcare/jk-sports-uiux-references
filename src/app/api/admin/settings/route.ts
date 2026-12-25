import { setSetting } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError ,  requireRoleGate } from "@/lib/api-server";
import { z } from "zod";
import { whatsappSettingsSchema } from "@/lib/validation";

const ALLOWED_KEYS = new Set(["promo_broadcast", "whatsapp"]);

const settingsSchema = z.object({
  key: z.string().min(1).max(60),
  value: z.record(z.string(), z.unknown()),
});

export const dynamic = "force-dynamic";

/* POST /api/admin/settings — owner updates an app setting (only allowlisted keys) */
export async function POST(request: Request) {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  const parsed = settingsSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid setting");
  if (!ALLOWED_KEYS.has(parsed.data.key)) return err("validation_error", "Setting not allowed", 400);
  if (parsed.data.key === "whatsapp") {
    const wa = whatsappSettingsSchema.safeParse(parsed.data.value);
    if (!wa.success) return err("validation_error", wa.error.issues[0]?.message ?? "Invalid WhatsApp settings");
    try {
      await setSetting("whatsapp", wa.data as unknown as Record<string, unknown>);
      return ok({ ok: true });
    } catch (e) {
      return unpackError(e);
    }
  }
  try {
    await setSetting(parsed.data.key, parsed.data.value);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}

