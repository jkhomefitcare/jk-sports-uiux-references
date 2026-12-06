# 13 — Testing Strategy

## 1. Test levels & tooling

| Level | Tool | Scope |
|---|---|---|
| Unit | Vitest | services, validation, money math, status machine, coupon calc |
| Integration | Vitest + Supabase test project | API/server actions against DB |
| E2E | Playwright | critical flows across website/CRM/trainer |
| Security | CodeQL / eslint-plugin-security / manual | OWASP checks, authz, OTP, webhook |
| Accessibility | axe-core (Playwright/a11y) | WCAG 2.1 AA |
| Performance | Lighthouse CI | LCP, CLS on key pages |
| Visual | Playwright screenshots (optional) | regressions |

## 2. Unit test targets (must-have)

- `inr()` formatting; paise conversions.
- Coupon: JK10 → 10%, rounding, invalid codes.
- Booking total = price − discount; never negative.
- Status machine transition table (valid/invalid transitions).
- Trainer availability logic (off_duty, on_job derivation).
- OTP: hash/verify, expiry, attempt counting.
- Phone normalization (±91, stripping).
- Slot logic: past/blocked/full.
- Commission: 60% rounding.

## 3. Integration test targets

- createBooking happy path + validation failures (bad phone, past slot, invalid coupon, disallowed mode).
- confirm/assign/auth transitions with role enforcement (owner vs trainer vs anon).
- markArrived/completeService with correct vs wrong OTP.
- Payment verify: valid/invalid signature; amount mismatch; idempotent double-webhook.
- Reviews: one-per-booking rule; status gate.
- Complaints lifecycle transitions.
- Customers upsert by phone.

## 4. E2E flows (Playwright)

1. User books home massage (same-day) with coupon → sees confirmation → owner sees new booking.
2. Owner confirms → assigns trainer → trainer sees job.
3. Trainer arrives with OTP (wrong then right) → start → complete with checklist → depart.
4. Customer sees timeline update → leaves review → owner sees review.
5. Customer files complaint → owner resolves → closed.
6. Online payment flow: pay via Razorpay (test mode) → webhook marks paid.
7. Permissions: anon blocked from /admin, /trainer; trainer blocked from /admin.
8. Mobile viewport: booking wizard + trainer job usable at 375px.

## 5. Security test checklist

- [ ] OTP brute force (6th attempt blocked).
- [ ] Webhook signature rejection on bad secret.
- [ ] Payment success faked by client → remains pending until verify/webhook.
- [ ] Ownership: trainer B cannot act on trainer A's booking.
- [ ] Phone enumeration: using another phone cannot see bookings (v1 lookup is public by design — documented tradeoff; v2 OTP-gated).
- [ ] Injection probes on search inputs.
- [ ] XSS: stored review text renders escaped.
- [ ] Rate limits trigger and recover.
- [ ] No PII in error payloads/logs.

## 6. Accessibility checks

- Keyboard navigation full flows; visible focus; label association; contrast; reduced-motion; aria-live toasts; timer announces.

## 7. Performance budget (CI)

- LCP < 2.5s (4G throttle); CLS < 0.1; TBT < 200ms on book page.
- Main bundle < 250KB gzip (route-split).

## 8. Test data

- Seed factory mirrors demo fixtures (10 trainers, customers, bookings across statuses, events, products).
- Separate test Supabase project; migrations applied before suite.
