import { err } from "@/lib/api-server";

export const dynamic = "force-dynamic";

/* POST /api/payments/order — online payment gateway is not yet configured.
   Returns 501 so clients never assume a charge was created. */
export async function POST() {
  return err("not_implemented", "Online payment gateway is not configured yet — pay at the visit (cash / UPI).", 501);
}
