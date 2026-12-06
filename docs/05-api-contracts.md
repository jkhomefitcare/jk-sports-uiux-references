# 05 — API Contracts

> All server interactions in production go through **Next.js Server Actions** for mutations (preferred) or POST /api routes where a callback/webhook is needed. All requests/response payloads are JSON.
>
> **Implementation status:** the routes below are implemented as Route Handlers in `src/app/api/**`, backed by a server-side demo store (`src/lib/server-store.ts`) so the frontend's `NEXT_PUBLIC_DATA_MODE=http` path works end-to-end without external services. The route layer is the contract: swap store internals for Postgres (Supabase) + Razorpay webhooks + WhatsApp later without changing the frontend.
>
> Conventions:
> - Auth: owner/trainer sessions via Supabase Auth cookie; customer endpoints are public (phone-identified).
> - Errors: `{ error: { code: string; message: string } }` with HTTP 400/401/403/404/409/500.
> - Money fields in **paise** (int).
> - Dates ISO-8601; slot time `HH:MM` (IST).

---

## 1. Booking lifecycle

### 1.1 Create booking (public)
`createBooking(input)` — Server Action / POST `/api/bookings`

Input:
```jsonc
{
  "serviceSlug": "home-massage",
  "mode": "home",                       // must be in service.modes
  "date": "2026-12-05",                 // IST date
  "time": "10:00",                      // slot
  "sameDay": false,
  "therapistPref": "any" | "male" | "female",
  "name": "Sneha Patra",
  "phone": "9876543210",                // 10-digit
  "address": "Flat 4B, Sunrise Apartments, Sector 5",
  "area": "Sector 5",
  "notes": "",
  "painAreas": ["Neck", "Shoulders"],
  "coupon": "JK10" | null,
  "payOnline": false                    // true → creates Razorpay order
}
```

Validation: phone regex `^\d{10}$`; address ≥5 chars; area in list; service exists; mode allowed; slot valid & not past; coupon exists & active.

Response (201):
```jsonc
{
  "booking": {
    "bookingNo": "JK-1001",
    "serviceSlug": "home-massage",
    "status": "new",
    "date": "2026-12-05", "time": "10:00",
    "mode": "home", "area": "Sector 5",
    "amountPaise": 89900,
    "discountPaise": 8990,
    "totalPaise": 80910,
    "paymentStatus": "pending",
    "paymentMethod": "none",
    "otp": null,                        // NEVER returned in production
    "timeline": [{ "at": "...", "label": "Booking request received" }]
  },
  "razorpayOrderId": null               // present if payOnline
}
```

Side effects: create/update customer by phone; persist booking; add timeline + activity; notify owner (WhatsApp/email); if `payOnline`, create Razorpay order (amount = totalPaise).

### 1.2 Confirm booking (owner)
`confirmBooking(bookingId)` — owner only

→ status `new` → `confirmed`; timeline "Confirmed by owner · WhatsApp sent"; send customer confirmation (WhatsApp + SMS); activity.

### 1.3 Cancel booking (owner or system)
`cancelBooking(bookingId, reason?)` — owner only
→ status → `cancelled`; timeline; notify customer.

### 1.4 Assign trainer (owner)
`assignTrainer(bookingId, trainerId)` — owner only

Validation: status must be `confirmed` (or reassign from `assigned`); trainer exists, offers the service, not off-duty.

→ status `assigned`; `trainer_id` =; timeline "`{TrainerName}` assigned"; activity; notify customer (trainer + OTP via WhatsApp) and trainer (job alert).

### 1.5 Mark arrived (trainer)
`markArrived(bookingId, otp)` — trainer of record

Validation: status `assigned`; OTP matches (hash, not expired).
→ status `arrived`; `arrived_at`; timeline; activity; owner notified.

### 1.6 Start service (trainer)
`startService(bookingId)` — status `arrived` → `in_service`; `started_at`; timeline.

### 1.7 Complete service (trainer)
`completeService(bookingId, { checklist, notes }, otp, collected?)`

Validation: status `in_service`; OTP matches; checklist length ≥1.
→ status `completed`; `completed_at`; report saved; if `collected` = cash|upi and payment pending → `payment_status=paid`, method=collected; timeline; activity.

### 1.8 Mark departed (trainer)
`markDeparted(bookingId)` — status `completed` → `departed`; `departed_at`; timeline; send feedback link (WhatsApp).

### 1.9 Get booking (public, by phone)
`GET /api/bookings?phone=9876543210` → bookings where normalized phone matches. Each item includes order, service, trainer (public profile), timeline, review state, payment summary. **Never** includes OTP.

---

## 2. Payments (Razorpay)

### 2.1 Create payment order
Used within createBooking/registerEvent when payOnline=true. Server calls Razorpay Orders API:
```
POST https://api.razorpay.com/v1/orders
{ amount: <totalPaise>, currency: "INR", receipt: "<bookingNo>", notes: { booking: "<bookingNo>" } }
```
Store `razorpay_order_id` on the booking. Return `{ razorpayOrderId, keyId, amountPaise, currency, prefill: {name, contact} }` to client.

### 2.2 Modal (client)
Client opens Razorpay checkout with `key_id`, `order_id`, `prefill`. On success client receives `payment_id`; the client then calls `verifyPayment` (below) — never trust client success alone.

### 2.3 Verify payment (server)
`POST /api/payments/verify` — body `{ orderId, paymentId, signature }`.
- Validate signature: `HMAC-SHA256(order_id|payment_id, RAZORPAY_KEY_SECRET) === signature`.
- Optionally fetch order from Razorpay to confirm `status == "paid"` and amount matches.
- Mark booking `payment_status=paid`, `payment_method=online`, `payment_settled_at=now()`; timeline; activity.

### 2.4 Webhook (authoritative)
Razorpay sends `payment.captured` webhook to `/api/webhooks/razorpay`:
- Verify signature `X-Razorpay-Signature` with `RAZORPAY_WEBHOOK_SECRET`.
- If event `payment.captured`: look up booking by `notes.booking` → set paid (idempotent: skip if already paid).
- If `order.paid` / `refund` → update state.
- Respond 200 fast; webhooks are the source of truth for reconciliation.

### 2.5 Pending payment actions (owner)
- `markPaid(bookingId, method: "cash"|"upi")` — owner records on-site collection.
- `sendPaymentReminder(bookingId)` — WhatsApp/SMS reminder.

---

## 3. Reviews & complaints (public)

- `submitReview(bookingId, { rating, punctuality, quality, behaviour, text })` — only if status in (`completed`,`departed`) and no existing review. One per booking.
- `fileComplaint({ bookingId?, name, phone, category, text })` → creates complaint; activity.

### Owner endpoints
- `updateComplaint(id, { status, assignee, resolution })`.

---

## 4. Trainer app

- `GET /api/trainer/jobs` — trainer's bookings (mine). Includes `status`, full detail for job page.
- `GET /api/trainer/earnings` — completed/departed jobs, sums `earnedPaise = round(totalPaise * 0.6)`.
- Actions: markArrived / startService / completeService / markDeparted (section 1) — authorized to trainer of record.

---

## 5. Admin (owner) data reads

- `GET /api/admin/overview` — metrics (new, today, live, available trainers, customers, completed, pending payments, open complaints) + 7-day revenue series + activity.
- `GET /api/admin/bookings?status=&date=&q=` — filtered list.
- `GET /api/admin/customers?q=`, `/api/admin/trainers`, `/api/admin/payments`, `/api/admin/feedback` (reviews + complaints).
- `GET /api/admin/events`, `/api/admin/store` (orders, products) — .
- `POST /api/admin/campaigns`  — create + track campaign.

---

## 6. Events 

- `registerEvent({ eventId, name, phone, category, payOnline })` → registration (status pending) + Razorpay order; on verified payment → `reg_no`, QR payload (`reg_no`), confirm WhatsApp.
- `checkInRegistration(regId)` — owner toggles `checked_in`.

## 7. Store 

- `GET /api/store/products` — active products.
- `placeOrder({ name, phone, items: [{id, qty}], paymentMethod })` → computes total server-side from product table (never from client); creates order; activity.
- `setOrderStatus(orderId, status)` — owner.

---

## 8. Authentication

- `POST /api/auth/login` (owner/trainer) — email + password → Supabase session cookie.
- `POST /api/auth/logout`.
- `GET /api/auth/me` → `{ role: "owner" | "trainer", ... }` or 401.
- Trainer routes require role=trainer; admin routes require role=owner.

---

## 9. Rate limiting & abuse

- OTP verify endpoints: max 5 attempts per booking per 10 min.
- Login: 5 attempts per email per 15 min.
- Booking create: 10/hour per phone.
- Implement with server-side limiter (Redis optional; simple in-memory per-instance acceptable at this scale, or Supabase-backed counter).

---

## 10. Error catalog (standard codes)

| code | meaning |
|---|---|
| `validation_error` | input invalid (field details included) |
| `unauthorized` | not logged in / role mismatch |
| `not_found` | booking/service/trainer missing |
| `wrong_otp` | OTP mismatch or expired |
| `bad_status_transition` | action not allowed in current status |
| `trainer_unavailable` | off-duty or busy |
| `coupon_invalid` | code unknown/inactive |
| `payment_verification_failed` | signature/amount mismatch |
| `conflict` | duplicate review, already paid, etc. |
| `rate_limited` | too many requests |
| `internal_error` | unexpected |
