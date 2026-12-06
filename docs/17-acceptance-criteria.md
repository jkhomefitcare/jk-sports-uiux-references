# 17 — Acceptance Criteria (full launch)

> Sign-off gate: every check green before going live. The full product (website, CRM, trainer app, events, store, marketing, gallery, GPS/photos, privacy flows) ships at launch. Mark status as you go.

## A. Platform & deployment

- [ ] Next.js app deploys to Vercel (staging + prod) with custom domain (PLACEHOLDER).
- [ ] Supabase project connected; migrations applied; seed data present (services, trainers, coupons, events, products).
- [ ] HTTPS enforced; robots.txt + sitemap live; llms.txt present.
- [ ] All PLACEHOLDER values replaced.
- [ ] CI passes: lint, typecheck, unit tests, E2E, dependency audit.

## B. Booking core

- [ ] Public booking wizard works end-to-end (all 8 services, modes, same-day/schedule, slots, preferences).
- [ ] Coupon JK10 applies 10% correctly.
- [ ] Booking appears in CRM as `new` instantly.
- [ ] Customer can track booking by phone; sees timeline/trainer/OTP.
- [ ] Owner confirm → customer notified; assign trainer → trainer sees job instantly.
- [ ] OTP flow: wrong OTP rejected; right OTP advances status; expiry + resend works.
- [ ] Live timer accurate; report saved with checklist; departure ends job; feedback link sent.
- [ ] All status transitions logged in timeline.

## C. Payments

- [ ] Pay-after-service default: cash/UPI recorded correctly.
- [ ] Online pay: Razorpay order created; checkout works; verify endpoint validates signature; webhook marks paid; double-payment prevented.
- [ ] Pending payment reminders + mark-paid actions work.
- [ ] Refunds (owner) work and are reflected on booking + ledger.
- [ ] Payment reconciliation cron runs daily.

## D. Auth & security

- [ ] Owner login protects /admin/*; trainer login protects /trainer/*; anonymous blocked.
- [ ] Trainer actions scoped to own jobs.
- [ ] Rate limits, validation, and error codes per `05-api-contracts.md`.
- [ ] No demo affordances in production (reset bar, hints, `?as=`).
- [ ] Security checklist (`13-testing-strategy.md` §5) all green; OWASP review done.

## E. Notifications

- [ ] WhatsApp: confirm/assign/feedback + event/order templates approved and sending.
- [ ] SMS OTP delivered; email receipts sent on online payment.
- [ ] Delivery failures logged but never block the flow.
- [ ] Consent recorded per customer for WhatsApp/SMS.

## F. Reviews & complaints

- [ ] One review per booking; sub-scores saved; complaint lifecycle works in CRM.

## G. Events

- [ ] Event list/detail render from DB; capacity/early-bird logic correct.
- [ ] Registration + Razorpay fee + QR ticket generated (scannable).
- [ ] Check-in toggle works; registration state reflected in CRM.

## H. Store

- [ ] Catalog renders from DB; stock enforced.
- [ ] Order totals computed server-side; status flow new → confirmed → delivered.

## I. Marketing

- [ ] Campaign builder: segments with live counts, templates with `{name}` personalization, preview.
- [ ] Sending works (API) with delivered tracking; history shows.
- [ ] Stop/unsubscribe respected.

## J. Trainer app extras

- [ ] GPS check-in (consent) recorded per arrival.
- [ ] Photo uploads (before/after) stored and visible to owner/customer.

## K. Admin essentials

- [ ] Dashboard metrics correct; bookings list filters; payments page; customers; trainers (off-duty); feedback tabs.
- [ ] Data export (CSV) for bookings/customers/payments.

## L. Non-functional gates

- [ ] Lighthouse ≥ 90 performance/accessibility on home + book.
- [ ] Playwright E2E suite green (website + CRM + trainer + payments).
- [ ] Backup cron proven with a restore test.
- [ ] Free-tier usage tracked monthly; spend guardrails active.

## M. Launch sign-off checklist

- [ ] Business details replaced (NAP, domain, keys).
- [ ] Google Business Profile claimed; schema deployed; Search Console submitted.
- [ ] WhatsApp templates approved; payment tested live (₹1).
- [ ] Owner trained on CRM flows.
- [ ] Legal pages live (privacy/terms/refunds).
- [ ] Monitoring + alerts configured (health, cron, errors).
- [ ] Rollback + restore runbooks verified.

## N. Explicitly out of scope for this launch (not blockers)

- Native iOS/Android apps.
- Multi-language versions.
- Customer login accounts.
- Payroll/accounting integrations.
