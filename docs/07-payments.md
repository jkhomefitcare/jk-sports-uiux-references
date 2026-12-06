# 07 — Payments (Razorpay) Specification

## 1. Business rules

- Default: **Pay after service** (cash or UPI directly to trainer). No gateway cost.
- Optional: **Pay online in advance** via Razorpay (UPI / cards / netbanking).
- The chosen model is recorded per booking: `payment_status` + `payment_method`.
- Trainer can collect cash/UPI on-site; owner records it in CRM (`markPaid`).
- Online payment is only "paid" after **server-side verification** (webhook or order fetch). Never from client success callback.

## 2. Pricing & fees (reseller note)

- Razorpay fee: **2% + 18% GST on the fee** per successful online transaction (flat platform fee; no setup/AMC).
- UPI QR (Razorpay QR product): 0.99% per transaction.
- Cost is borne by the business (merchant). Site copy must not mislead customers (they pay the listed price; business absorbs fees).

## 3. Integration flow

```
[Customer] pick pay online
   → Server: create Razorpay Order (amount = totalPaise, receipt = bookingNo)
   → Store order_id on booking (payment_status stays pending)
   → Client: Razorpay Checkout with key_id, order_id, prefill
   → Success: client gets payment_id + signature → POST /api/payments/verify
   → Server: verify signature + fetch order status → set paid → confirm UI
   → Webhook (payment.captured) also arrives → idempotent guard
```

## 4. Webhook safety

- Endpoint: `POST /api/webhooks/razorpay`.
- Verify `X-Razorpay-Signature` = HMAC-SHA256(raw_body, RAZORPAY_WEBHOOK_SECRET).
- Events handled: `payment.captured` (mark paid), `payment.failed` (status note), `order.paid`, `refund.processed` (mark reversed/refund note).
- Idempotency: if `payment_settled_at` already set for that payment_id → return 200 no-op.
- Set webhook URL in Razorpay dashboard (PLACEHOLDER), events: payment.captured, payment.failed, refund.

## 5. Reconciliation (daily)

- Cron: for bookings with `razorpay_order_id` but payment still pending > 24h → fetch order status from Razorpay API; update if paid.
- Owner's Payments page shows: pending online orders, captured payments, refunds.
- Export CSV (receipt no, amount, method, date, status) — owner export feature.

## 6. Refunds

- Owner can refund via Razorpay API (full/partial) from the booking drawer.
- Store refund in `payment` state (status `refunded` / note) + timeline + activity.
- Refund fee: ₹0 (Razorpay charges no refund fee; gateway-side settled refunds are immediate for UPI).

## 7. Edge cases

| Case | Behavior |
|---|---|
| Customer closes modal | Order remains pending; booking still created; customer can "Pay now" later via link; no double charge risk |
| Double payment attempt | One order per booking; second attempt reuses existing order_id or is blocked |
| Amount mismatch | Verify order amount == totalPaise at verify step; reject if not |
| Webhook arrives before verify call | Order-of-events safe: both paths idempotent |
| Trainer collected cash but customer also paid online | Owner review: if payment already captured, trainer collection is refunded manually — flag in UI |
| INR only | Currency fixed INR |

## 8. Store & event payments

- Event registrations: same pattern → `event_registrations.razorpay_order_id`.
- Store orders: UPI QR / COD at launch, with online via the same verified Razorpay flow.

## 9. Compliance notes

- PCI scope minimized: card data never touches our server (Razorpay handles).
- Keep communication of payment state in booking timeline (audit).
- GST: gateway fee GST handled by Razorpay invoicing; business must account in books (out of app scope).
