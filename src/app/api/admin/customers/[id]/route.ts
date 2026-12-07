import { db } from "@/db/index";
import { customers as customersTable } from "@/db/schema";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";
import { sql } from "drizzle-orm";

const updateCustomerSchema = z.object({
  notes: z.string().max(1000).optional(),
  address: z.string().max(300).optional(),
  area: z.string().max(100).optional(),
});

export const dynamic = "force-dynamic";

/* PATCH /api/admin/customers/:id — owner edits customer profile/notes */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  const parsed = updateCustomerSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", "Invalid customer update");
  try {
    const [row] = await db
      .update(customersTable)
      .set(parsed.data)
      .where(sql`${customersTable.code} = ${id} OR ${customersTable.id}::text = ${id}`)
      .returning({ id: customersTable.id });
    if (!row) return err("not_found", "Customer not found", 404);
    return ok({ ok: true });
  } catch (e) {
    return unpackError(e);
  }
}
