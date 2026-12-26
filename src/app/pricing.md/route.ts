import { BUSINESS, MODE_LABEL } from "@/lib/data";

/* GET /pricing.md — machine-readable pricing generated from the DB
 * catalog (admin-controlled single source of truth). */
export async function GET() {
  let catalog: Awaited<ReturnType<typeof import("@/db/repo").listCatalogServices>> = [];
  try {
    const { listCatalogServices } = await import("@/db/repo");
    catalog = await listCatalogServices();
  } catch {
    catalog = [];
  }
  const rows = catalog.map(
    (s) =>
      `| ${s.name} | ₹${s.price.toLocaleString("en-IN")} | ${s.duration} min | ${s.modes
        .map((m) => MODE_LABEL[m] ?? m)
        .join(", ")} |`
  ).join("\n");
  const waDigits = BUSINESS.phone.replace(/\D/g, "");

  const md = `# Pricing — ${BUSINESS.name}

## Service Prices (Rourkela, Odisha)

| Service | Price | Duration | Locations |
|---------|-------|----------|-----------|
${rows}

## Payment
- UPI
- Card
- Cash (pay after session)

## Booking
- No app download or account required
- Confirmation call from Rourkela care coordinator
- OTP-secured visit (4-digit OTP at arrival)
- Pay after session or online in advance via Razorpay

## Hours
Mon – Sun, ${BUSINESS.hours}

## Contact
- Phone: ${BUSINESS.phone}
- WhatsApp: https://wa.me/${waDigits}
- Email: ${BUSINESS.email}
- Address: ${BUSINESS.address}
`;

  return new Response(md, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
