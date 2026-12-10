import { db } from "@/db/index";
import { trainers as trainersTable } from "@/db/schema";
import { err, ok } from "@/lib/api-server";
import { eq, sql } from "drizzle-orm";
import { getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/toggle-off — owner toggles a trainer's duty */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    const [row] = await db
      .select({ id: trainersTable.id, offDuty: trainersTable.offDuty })
      .from(trainersTable)
      .where(sql`${trainersTable.code} = ${id} OR ${trainersTable.id}::text = ${id}`)
      .limit(1);
    if (!row) return err("not_found", "Trainer not found", 404);
    await db.update(trainersTable).set({ offDuty: !row.offDuty }).where(eq(trainersTable.id, row.id));
    return ok({ ok: true, offDuty: !row.offDuty });
  } catch (e) {
    return err("internal_error", "Failed to update trainer availability");
  }
}
