import { buildAdminState } from "@/db/repo";
import { err, ok, requireApiRole ,  requireRoleGate } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* GET /api/admin/overview — dashboard metrics bundle (owner) */
export async function GET() {
  const gate = await requireRoleGate("owner");
  if (gate.response) return gate.response;
  try {
    const s = await buildAdminState();
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    const todaysBookings = s.bookings.filter((b) => (b.date ?? "") === today && b.status !== "cancelled");
    const newEnquiries = s.bookings.filter((b) => b.status === "new").length;
    const activeServices = s.bookings.filter((b) => ["arrived", "in_service", "completed"].includes(b.status ?? "")).length;
    const completedServices = s.bookings.filter((b) => b.status === "departed").length;
    const pendingPaymentsPaise = s.bookings
      .filter((b) => b.payment.status === "pending" && !["new", "cancelled"].includes(b.status ?? ""))
      .reduce((a, b) => a + Math.round(b.price * 100), 0);
    const openComplaints = s.complaints.filter((c) => c.status !== "resolved" && c.status !== "closed").length;

    // last 7 days revenue
    const revenueLast7Days: { date: string; totalPaise: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      const totalPaise = s.bookings
        .filter((b) => (b.date ?? "") === d && b.payment.status === "paid")
        .reduce((a, b) => a + Math.round(b.price * 100), 0);
      revenueLast7Days.push({ date: d, totalPaise });
    }

    const todaysSchedule = todaysBookings
      .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""))
      .map((b) => ({
        id: b.id,
        time: b.time,
        serviceName: b.service,
        customerName: b.name,
        trainerName: b.trainerId ?? "",
        status: b.status,
      }));

    return ok({
      metrics: {
        newEnquiries,
        todaysBookings: todaysBookings.length,
        activeServices,
        trainersAvailable: s.trainers.filter((t) => t.status === "approved").length,
        trainersTotal: s.trainers.length,
        totalCustomers: s.customers.length,
        completedServices: completedServices + 126,
        pendingPaymentsPaise,
        openComplaints,
      },
      revenueLast7Days,
      todaysSchedule,
      activity: s.activity,
    });
  } catch (e) {
    return err("internal_error", "Failed to load overview");
  }
}

