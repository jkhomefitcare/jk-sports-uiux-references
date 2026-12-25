import { db } from "@/db/index";
import { trainers as trainersTable } from "@/db/schema";
import { err, ok } from "@/lib/api-server";
import { sql } from "drizzle-orm";
import { getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/active — owner sets the active trainer (demo helper) */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    const [row] = await db
      .select({ id: trainersTable.id })
      .from(trainersTable)
      .where(sql`${trainersTable.code} = ${id} OR ${trainersTable.id}::text = ${id}`)
      .limit(1);
    if (!row) return err("not_found", "Trainer not found", 404);
    return ok({ ok: true, activeTrainerId: id });
  } catch (e) {
    return err("internal_error", "Failed to set active trainer");
  }
}
