# 00 — Project Overview

## One-paragraph summary

JK Sports & Wellness is a sports-therapy and wellness services business based in **Rourkela, Odisha, India**. It sends verified, ID-checked professionals — massage therapists, physiotherapists, sports trainers, and strength coaches — to customers' **homes, hospitals, or its own centre (JK Centre, Rourkela)**. Customers book online (or via WhatsApp/phone), the owner confirms and assigns a trainer, the trainer visits and logs the visit with OTP verification, and the customer reviews the session afterwards.

The business also runs:
- Paid sports events/workshops (fitness challenge, 5K run, injury-prevention workshops) with online registration and QR tickets.
- A small fitness/sports equipment store (pickup/COD/UPI).
- WhatsApp marketing campaigns to its customer base.

## What we are building

A production web platform with three connected surfaces sharing one database:

| Surface | Users | Purpose |
|---|---|---|
| **Public website** | Customers | Discover services, book sessions, pay, track bookings, review, register for events, buy products |
| **Owner CRM** | Owner (Jay) + admin | Confirm bookings, assign trainers, track live sessions, manage payments, customers, complaints, events, store orders, marketing |
| **Trainer app** | Trainers (~10) | See assigned jobs, OTP-verify arrival, run session with timer, submit report, collect payment, see earnings |

## Business facts (authoritative)

- Business name: **JK Sports & Wellness** (PLACEHOLDER if renamed)
- City: Rourkela, Odisha, India
- Contact (PLACEHOLDER): phone `+91 98765 43200`, email `hello@jksportswellness.in`, address `Plot 42, Sector 5, Rourkela, Odisha 769002`
- Owner name (demo): "Jay" — the CRM greets the owner by name
- Service area: Rourkela localities (see `11-business-logic.md` for the area list)
- Currency: **INR (₹)** — all pricing in Indian Rupees
- Trainer commission: **60% of the session price** goes to the trainer (used in trainer earnings display)

## Core promise (from the demo's marketing copy)

> "Wellness that comes to you. Book certified massage therapists, physiotherapists and sports trainers at your home, hospital or our centre. Verified professionals, transparent prices, OTP-secured visits."

## Key differentiators (keep in the real build)

1. **No account needed for customers** — booking is by mobile number only.
2. **OTP-secured visits** — trainer must enter the customer's OTP at arrival and at completion.
3. **Transparent pricing** — full price shown upfront; no hidden fees; pay after service or online.
4. **Owner-confirmed, trainer-assigned** — a human confirms availability and matches the right trainer.
5. **Single shared data model** — the same booking is visible (with appropriate permissions) in website, CRM, and trainer app simultaneously.

## High-level data flow

```
Customer (website) → Booking request → Owner CRM: confirm → assign trainer
→ Trainer app: arrives (OTP) → service in progress (timer) → complete (OTP + report)
→ Depart → Customer gets feedback link → Review/complaint → CRM dashboard
```

## The demo → production gap

| Capability | Demo | Production |
|---|---|---|
| Data | localStorage, seeded | PostgreSQL (Supabase) |
| Auth | None | Role-based: owner, trainer; customer = phone lookup |
| Payments | Fake Razorpay UI | Real Razorpay + server-side webhook verification |
| WhatsApp | Simulated bubbles | WhatsApp Business Cloud API + free tier |
| OTP | Shown on screen | Real OTP via SMS (+WhatsApp auth template) |
| GPS | Checkbox | Browser geolocation (consent) |
| Photos | Placeholder button | Real uploads to storage |
| QR tickets | Fake QR | Real scannable QR (qrcode) |
| Marketing campaigns | Simulated | Real API sends at launch |
| Backups | — | Scheduled DB dump |

## Design references (keep as visual north star)

| Reference | Pattern borrowed |
|---|---|
| Soothe | Calm sage-and-cream look, image-led service cards |
| Urban Company | OTP-verified home visits, partner app flow |
| Zeel | Same-day vs schedule toggle, therapist preference |
| Fresha / Mindbody | Dense CRM dashboard, metric cards, schedule |
| ClassPass | Event discovery, 1-tap review |
| Hinge Health | Care-team presentation, weekly check-ins |
