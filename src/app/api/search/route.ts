import { searchCustomers, searchTrainers } from "@/db/repo"
import { err, ok, unpackError } from "@/lib/api-server"
import { getCurrentUserRole } from "@/lib/auth-server"

export const dynamic = "force-dynamic"

/* GET /api/search?type=customer|trainer&q=... — owner only (customer results include PII) */
export async function GET(request: Request) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { searchParams } = new URL(request.url)
  const type = searchParams.get("type")
  const q = searchParams.get("q") ?? ""
  if (!type || (type !== "customer" && type !== "trainer")) {
    return err("validation_error", "type must be 'customer' or 'trainer'")
  }
  if (q.trim().length === 0) {
    return err("validation_error", "q is required")
  }
  try {
    const results = type === "customer" ? await searchCustomers(q) : await searchTrainers(q)
    return ok({ ok: true, results })
  } catch (e) {
    return unpackError(e)
  }
}

