import { createCustomer } from "@/db/repo";
import { err, ok, readJson, requireApiRole, unpackError } from "@/lib/api-server";
import { z } from "zod";

const customerSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(10).max(16),
  area: z.string().max(100).optional(),
  address: z.string().max(300).optional(),
});

export const dynamic = "force-dynamic";

/* POST /api/admin/customers — add a patient manually (owner) */
export async function POST(request: Request) {
  if (!(await requireApiRole("owner"))) return err("unauthorized", "Owner login required", 401);
  const parsed = customerSchema.safeParse(await readJson(request));
  if (!parsed.success) return err("validation_error", parsed.error.issues[0]?.message ?? "Invalid customer");
  try {
    const customer = await createCustomer(parsed.data);
    return ok(customer, 201);
  } catch (e) {
    if (e instanceof Error && e.message === "customer_exists") {
      return err("conflict", "A customer with this phone number already exists", 409);
    }
    return unpackError(e);
  }
}
