# 01 — Product Requirements Document (PRD)

## 1. Product summary

A production web platform for a local sports-wellness business: customers book verified home/hospital/centre ** wellness services; the owner runs the business from a CRM; trainers execute jobs from a mobile-optimized app.

## 2. Goals & success metrics

| Goal | Metric |
|---|---|
| Customers can book a session in under 2 minutes | Median booking flow completion time |
| Increase confirmed bookings | % of booking requests confirmed by owner |
| Reduce no-shows | Show-up rate (arrived / confirmed) |
| Trust & safety | 100% of visits OTP-verified; trainer ID verification |
| Revenue visibility | Owner sees daily/weekly revenue (bookings + events + store) |
| Retention | % of customers who rebook within 60 days |
| Satisfaction | Average review rating ≥ 4.7; complaint resolution rate |

## 3. Users & personas

### 3.1 Customer (primary)
- Local residents of Rourkela (Sector 1/5/7/19, Civil Township, Udit Nagar, Chhend Colony, Basanti Colony, Panposh, Koel Nagar, Fertilizer Township, Bisra Road, other).
- Segments: home-relaxation (massage), sports/athletes (recovery, training), medical/rehab (physio, hospital/elder care), office workers (back pain), parents booking for children.
- Tech profile: mobile-first, WhatsApp-native, comfortable with UPI.
- Needs: transparent price, verified professionals, easy reschedule, no account creation.

### 3.2 Owner (Jay)
- Runs JK Sports & Wellness. Manages bookings, trainers, payments, events, store, marketing.
- Needs: at-a-glance dashboard, fast confirm/assign, live visibility of sessions, complaint handling, marketing tools.

### 3.3 Trainer
- ~10 professionals (massage therapists, physiotherapists, sports trainers, strength coaches, rehab assistants).
- Needs: clear job list, navigation, OTP verification, session timer, checklist reporting, payment collection, earnings.

## 4. Scope

### 4.1 In scope — initial live launch (everything ships)
1. Public website: home, services + service detail, booking wizard, my-bookings tracking, reviews, contact, FAQ, coupon.
2. Online payments via Razorpay (optional per booking; default pay-after-service).
3. Owner CRM: dashboard, bookings, assignment, payments, customers, trainers, complaints, live tracking.
4. Trainer app: jobs, job flow (OTP → timer → report → payment → depart), earnings.
5. Notifications: WhatsApp (confirm/assign/feedback), SMS OTP, email receipts/reports.
6. Authentication: owner + trainer logins; customer phone-only.
7. Events & competitions (registration, Razorpay fee, QR ticket, check-in).
8. Store (product catalog, orders, stock, statuses).
9. Marketing campaigns (WhatsApp/SMS/email bulk with segments).
10. Gallery/news/blog.
11. GPS check-in and photo uploads (before/after) on trainer job flow.
12. Privacy: DPDP-aligned consent, data access/erasure request flow.
13. Owner data export (CSV).

### 4.2 Out of scope (post-launch, not blockers)
- Mobile native apps (web app with mobile-first design is sufficient; PWA optional).
- Multi-language (English only for v1).
- Customer login accounts (tracking stays phone-based).
- Salary/payroll automation, accounting integration.

## 5. Functional pillars (detail in FRD)

1. Booking & service lifecycle
2. Trainer assignment & availability
3. OTP-secured visit flow
4. Payments & reconciliation
5. Notifications
6. Reviews & complaints
7. Events & store
8. Marketing
9. Admin dashboard & analytics

## 6. Non-functional goals (detail in TRD)

- Mobile-first responsive UI (website + CRM usable on phone; trainer app phone-first).
- Fast loads (<2.5s LCP on 4G).
- Secure by default (HTTPS, RBAC, OTP, payments verified server-side).
- Reliable (99.9% target; graceful offline states).
- Cost-efficient (free tiers; per-transaction cost only).

## 7. Key acceptance criteria (short form; full in 17)

- Customer books → booking appears in CRM as `new`.
- Owner confirms → customer gets WhatsApp confirmation, booking → `confirmed`.
- Owner assigns trainer → trainer sees job instantly; customer sees trainer + OTP.
- Trainer enters correct OTP → status → `arrived`; wrong OTP rejected.
- Timer starts; checklist report saved at `completed`; departure logged.
- Customer review appears in CRM; complaint has lifecycle.
- Online payment verified via Razorpay webhook before `paid` is set.
- Every state change is logged in the booking timeline.
