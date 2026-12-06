import { db } from "@/db/index";
import { trainers as trainersTable } from "@/db/schema";
import { err, ok, requireOwner } from "@/lib/api-server";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

/* GET /api/admin/trainers — roster (static + onboarded) for owner surfaces */
export async function GET() {
  if (!(await requireOwner())) return err("unauthorized", "Owner login required", 401);
  try {
    const rows = await db.select().from(trainersTable).orderBy(desc(trainersTable.jobsDone));
    return ok(rows);
  } catch (e) {
    return err("internal_error", "Failed to load trainers");
  }
}
