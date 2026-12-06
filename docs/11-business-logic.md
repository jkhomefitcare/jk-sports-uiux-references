# 11 — Business Logic Rules

## 1. Services & pricing (fixed)

Authoritative price table (₹, inclusive of all fees; no hidden charges):

| Service | Price | Duration | Modes |
|---|---|---|---|
| Home Massage | ₹899 | 60 min | home |
| Sports Recovery Massage | ₹1,199 | 60 min | home, centre |
| Physiotherapy Session | ₹799 | 45 min | home, centre, hospital |
| Rehabilitation Program (4-wk, 12 sessions) | ₹4,999 | 60 min | home, centre |
| Personal Sports Training | ₹599 | 60 min | home, centre |
| Strength & Conditioning | ₹699 | 60 min | home, centre |
| Steam & Sauna | ₹499 | 30 min | centre |
| Hospital & Elder-Care Visit | ₹999 | 60 min | hospital, home |

## 2. Coupons

- Catalog: `JK10` → 10% off (round to nearest ₹).
- Rules: one per booking; applied before payment; store code + discount on booking; validate active & unused-cap.
- Disable coupon display if expired (offer strip ties to campaign calendar).

## 3. Booking status machine

```
new → confirmed → assigned → arrived → in_service → completed → departed
  ↘ cancelled              (cancellable from new/confirmed/assigned)
```

| Transition | Allowed by | Side effects |
|---|---|---|
| new→confirmed | owner | WhatsApp/SMS confirm, timeline, activity |
| confirmed→assigned | owner | trainer set; notify both |
| assigned→arrived | trainer (OTP) | arrived_at; notify owner |
| arrived→in_service | trainer | started_at; live timer |
| in_service→completed | trainer (OTP + checklist) | completed_at; report; optional collect |
| completed→departed | trainer | departed_at; feedback link |
| any→cancelled | owner | notify customer; refund if paid online |

Invalid transitions rejected `400 bad_status_transition`.

## 4. Trainer availability

- `off_duty` flag → not assignable.
- `on_job` derived: any booking with trainer_id and status in (arrived, in_service, completed) — i.e., busy until departed.
- Assignment candidates: trainers whose `service_slugs` includes booking service; sorted: preference match (therapist_pref vs gender) first, then available before busy, then rating desc.
- One trainer can hold multiple queued assignments (status assigned) but only one live job.

## 5. Time slots

- Slots: 07:00, 08:00 … 12:00, 14:00 … 19:00 (12 slots).
- Same-day: past slots blocked by server time (IST) +1h buffer; schedule mode: next 7 days.
- Slot capacity: demo marks pseudo-random "full" slots; production: capacity per slot = configurable (default e.g. 4 concurrent) based on available trainers; enforce server-side.

## 6. Pricing & payments model

- Pay-after-service default (cash/UPI at door). `payment_status=pending` until `markPaid`/completeService collect.
- Pay online: Razorpay; only webhook-verified = paid.
- Trainer earned amount = `round(totalPaise * 0.60)` (60% commission) — displayed in trainer earnings only.
- Owner revenue view: booking totals + event fees + store totals.

## 7. Customers

- Keyed by normalized phone (`+91` + last 10 digits).
- New phone → new customer; existing phone → update name/address, append notes.
- `joined_at` preserves earliest creation; rebook stays same customer.

## 8. Reviews & complaints

- Review fields: rating, punctuality, quality, behaviour (1–5), text optional. One per booking; only after completed/departed.
- Complaint categories: Late arrival, Billing, Behaviour, Quality, Other.
- Complaint lifecycle: new → review → assigned → resolved → closed; resolution note required before resolved.

## 9. Events 

- Capacity = `max_participants`; shown spots = max − (base + registrations).
- Early bird: fee override before deadline (e.g. Challenge ₹249 till 5 Dec).
- Registration includes category + T-shirt size; QR payload = reg_no; check-in toggles `checked_in`.

## 10. Store 

- Price = product price; MRP shown strikethrough for discount display; stock decrements on order confirm.
- Order totals computed server-side from product prices.
- Status: new → confirmed → delivered.

## 11. Marketing 

- Segments with counts (All customers, Massage customers, Sports training, Event participants, Inactive 30+ days) — computed from DB.
- Templates support `{name}` personalization; delivered count tracked; preview shows sample.
- Compliance: only opted-in; STOP handling; WhatsApp template approval.

## 12. Operator/edge case rules

- No show: booking remains `assigned` past slot → owner may cancel + note.
- OTP expiry: 10 min; 3 resends; wrong 5× → block 10 min.
- Same mobile booking rate limit: 10/hour.
- All price displays use `inr()`; totals = price − discount; never charge GST to customer (inclusive).
- Rounding: discount = round(price × pct); total = price − discount.
