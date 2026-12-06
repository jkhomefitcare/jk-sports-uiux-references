import { err } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/payments/verify — no gateway configured; never fake-verifies. */
export async function POST() {
  return err("not_implemented", "Online payment verification is not available until a payment gateway is configured.", 501);
}
