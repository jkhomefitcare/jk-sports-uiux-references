import { renderToBuffer } from "@react-pdf/renderer";
import { getWorkoutsByPhone } from "@/db/repo";
import { err } from "@/lib/api-server";
import { getCurrentUser } from "@/lib/auth-server";
import { SummaryReportDocument } from "@/lib/workout-pdf";

export const dynamic = "force-dynamic";

/* GET /api/customer/reports/summary?days=7|30 — progress summary PDF for the
 * signed-in customer (owner may pass ?phone=). */
export async function GET(request: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user) return err("unauthorized", "Login required", 401);
  const url = new URL(request.url);
  const daysParam = Number(url.searchParams.get("days") ?? 30);
  const days = daysParam === 7 ? 7 : 30;
  const phone = user.role === "owner" ? url.searchParams.get("phone") || user.phone : user.phone;
  if (!phone) return err("validation_error", "No phone linked to your account — add your WhatsApp number in your profile first", 400);

  try {
    const all = await getWorkoutsByPhone(phone);
    const to = new Date();
    const from = new Date(to);
    from.setDate(from.getDate() - (days - 1));
    const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const fromStr = ymd(from);
    const toStr = ymd(to);
    const workouts = all.filter((w) => w.date >= fromStr && w.date <= toStr);
    const buffer = await renderToBuffer(SummaryReportDocument({
      customerName: user.name ?? "JK Customer",
      from: fromStr,
      to: toStr,
      workouts,
    }));
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="JK-Progress-${days}d.pdf"`,
      },
    });
  } catch (e) {
    console.error("[summary pdf] failed", e);
    return err("internal_error", "Failed to generate report");
  }
}

