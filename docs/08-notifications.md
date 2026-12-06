# 08 — Notifications (WhatsApp / SMS / Email)

## 1. Channels & priority

| Channel | Provider | Use | Cost |
|---|---|---|---|
| WhatsApp | Meta WhatsApp Business Cloud API | Confirmations, assignments, feedback links, campaigns  | 1,000 free **service** messages/mo per number; utility ~₹0.35, marketing ~₹0.73 per delivered msg |
| SMS | Fast2SMS / MSG91 (transactional, DLT-registered sender) | OTP delivery, fallback for non-WhatsApp users | ~₹0.20–0.30 per SMS |
| Email | Resend | Booking receipts, session reports, owner daily digest | Free 3,000/mo |

Rules:
- WhatsApp: only to numbers that have a WhatsApp account and have **opted in**. Send templates only outside the 24h customer-service window; free-form replies only inside it.
- SMS: only for OTP + critical updates; respect DLT (registered templates).
- Email: receipts mandatory when paying online; optional digest to owner.

## 2. Notification trigger map (authoritative)

| Event | To | Channel | Template ref |
|---|---|---|---|
| Booking created | Owner | WhatsApp/email | `owner_new_booking` |
| Booking confirmed | Customer | WhatsApp + SMS | `customer_confirmed` |
| Trainer assigned | Customer | WhatsApp (trainer profile + OTP) | `customer_trainer_assigned` |
| Trainer assigned | Trainer | WhatsApp (job alert) | `trainer_new_job` |
| Arrived | Owner | WhatsApp (activity) | `owner_live_event` |
| Completed | Owner | WhatsApp (activity) | `owner_live_event` |
| Departed | Customer | WhatsApp (feedback link) | `customer_feedback_request` |
| Payment reminder (pending >24h) | Customer | WhatsApp/SMS | `customer_payment_reminder` |
| Online payment success | Customer | Email (receipt) + WhatsApp | `customer_payment_receipt` |
| Event registered  | Customer | WhatsApp (ticket/QR) | `event_confirmation` |
| Order placed  | Owner + customer | WhatsApp | `order_notification` |
| Campaign  | Segment | WhatsApp/SMS/Email | per template |

## 3. WhatsApp template catalogue (text to use verbatim)

All templates require Meta approval. Suggested names + content (variables in `{{}}`):

1. `customer_confirmed`
   > Hi {{first_name}} 👋 Your booking {{booking_no}} for {{service_name}} on {{date}} at {{time}} is confirmed. Our team will assign a verified trainer shortly. — JK Sports & Wellness

2. `customer_trainer_assigned`
   > Hi {{first_name}}, your trainer is {{trainer_name}} ({{trainer_role}}, ⭐ {{rating}}). Your arrival OTP is {{otp}}. Share it when they arrive. Track: {{track_url}}

3. `trainer_new_job`
   > New job: {{service_name}} · {{customer_name}} · {{area}} · {{date}} {{time}}. Open the trainer app.

4. `customer_feedback_request`
   > How was your session? Rate it in 1 tap: {{review_url}} (Or report an issue there.)

5. `customer_payment_reminder`
   > Hi {{first_name}}, gentle reminder — payment ₹{{amount}} for {{booking_no}} is pending. Pay via UPI {{upi_id}} or cash on next visit.

6. `customer_payment_receipt` (email): subject `Receipt for booking {{booking_no}}` — full breakdown, booking id, service, date/time, amount, paid method, thank-you.

7. `owner_new_booking` (email/whatsapp): `New booking {{booking_no}} · {{service_name}} · {{customer_name}} · {{phone}} · {{area}} · {{date}} {{time}}` + CRM link.

8. `event_confirmation` : ticket QR + event details + venue + check-in note.

## 4. SMS templates (DLT)

- OTP: `Your JK Sports & Wellness OTP is {{otp}}. Valid for 10 minutes. Do not share.`
- Confirmation fallback: `Booking {{booking_no}} confirmed for {{service_name}} on {{date}} {{time}}. — JK Sports & Wellness`

## 5. OTP delivery logic

- Generate 4-digit numeric OTP server-side; store hash + expiry (10 min).
- Preferred delivery: SMS. If gateway fails → WhatsApp auth template fallback (if contact on WhatsApp).
- Demo: OTP displayed for QA/testing only — behind a **development-only flag** (`NODE_ENV != 'production'`), NEVER in prod.
- Resend: max 3 per booking; invalidates previous.

## 6. Opt-in & consent

- WhatsApp/SMS consent captured at booking (checkbox) — store boolean on customer.
- Marketing campaigns only to opted-in numbers; include "Reply STOP to unsubscribe" handling .
- Privacy: DPDP Act — purpose limitation; data used only for service communications.

## 7. Delivery reliability

- Retry 3× exponential backoff for WhatsApp/email; SMS immediate retry once.
- Log delivery statuses per booking (activity + timeline).
- Fallback chain: WhatsApp → SMS → Email (per channel capabilities).
- Do not block the booking flow on notification failure (fire-and-forget with logging + retry queue).
