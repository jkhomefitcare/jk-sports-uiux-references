import { logAdminAction, markTrainerPaid } from "@/db/repo";
import { err, ok, unpackError } from "@/lib/api-server";
import { getCurrentUser, getCurrentUserRole } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

/* POST /api/admin/trainers/[id]/payout — owner marks a trainer's completed
 * unpaid jobs as paid out (pair with sending the UPI/bank payment). */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const role = await getCurrentUserRole();
  if (role !== "owner") return role ? err("forbidden", "Forbidden", 403) : err("unauthorized", "Owner login required", 401);
  const { id } = await params;
  try {
    const result = await markTrainerPaid(id);
    const me = await getCurrentUser().catch(() => null);
    await logAdminAction({
      actorClerkId: me?.id ?? null,
      actorEmail: me?.email ?? null,
      action: "trainer.payout",
      target: id,
      detail: `${result.count} jobs · ₹${result.totalRupees}`,
    });
    return ok({ ok: true, ...result });
  } catch (e) {
    if (e instanceof Error && e.message === "trainer_not_found") return err("not_found", "Trainer not found", 404);
    return unpackError(e);
  }
}
