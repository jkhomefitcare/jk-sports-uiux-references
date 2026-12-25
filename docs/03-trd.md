# 03 — Technical Requirements Document (TRD)

## 1. Chosen stack (authoritative)

| Layer | Technology | Version / plan | Purpose |
|---|---|---|---|
| Framework | **Next.js** (App Router, React Server Components) | 16.x | Full-stack web app |
| Language | **TypeScript** | 5.9+ | Type safety everywhere |
| Styling | **Tailwind CSS** | 4.x | UI (design system in 09) |
| ORM | **Drizzle ORM** | 0.45+ | Typed DB access (already used in prototype) |
| Database | **PostgreSQL via Supabase** | Free tier | Data, Storage, Auth, Realtime (optional) |
| Auth | **Supabase Auth** | Built-in | Owner/trainer logins, sessions |
| File storage | **Supabase Storage** | Free 1GB | Session photos, QR images, campaign assets |
| Payments | **Razorpay** | Standard | Online payment + webhook verification |
| WhatsApp | **WhatsApp Business Cloud API** | Meta | Confirmations, assignments, feedback, campaigns |
| SMS | **Fast2SMS or MSG91** (transactional) | — | OTP delivery, fallback |
| Email | **Resend** | Free 3k/mo | Receipts, reports, owner alerts |
| Hosting | **Vercel** (Hobby) | Free | Deploy, CDN, SSL, cron |
| QR | `qrcode` (server) | npm | Real event tickets |
| Monitoring | Vercel logs + Sentry free (optional) | — | Errors |
| Git | GitHub (private) | — | Source control |

### Why (constraints honored)
- Prototype already uses Next.js + TS + Tailwind + Drizzle + pg → maximum reuse.
- Supabase is PostgreSQL: `drizzle-orm/node-postgres` works against it; the demo's `src/db/index.ts` pattern carries over.
- Free tiers are sufficient for the projected volume (see 6).

## 2. Architecture

```
┌────────────────────────────────────────────┐
│  Vercel (Next.js App Router)               │
│  · Public website routes (/book, /services…│
│  · Owner CRM routes (/admin/*)             │
│  · Trainer app routes (/trainer/*)         │
│  · Server Actions / API routes (/api/*)    │
│  · Cron jobs (backup, reminders)           │
└──────┬──────────────────────────┬──────────┘
       │ HTTPS                    │ HTTPS
┌──────▼──────────┐   ┌───────────▼───────────┐
│ Supabase (PG)   │   │ External services      │
│ · tables        │   │ · Razorpay (payments)  │
│ · auth          │   │ · WhatsApp Cloud API   │
│ · storage       │   │ · SMS gateway          │
│ · realtime (opt)│   │ · Resend (email)       │
└─────────────────┘   └───────────────────────┘
```

- **Server-side data access:** all mutations run server-side (Server Actions or POST /api routes) with input validation. The browser never writes to the DB directly.
- **No login for customers:** booking identity = phone number; lookups by normalized phone.
- **Times:** store UTC; render IST (Asia/Kolkata) for India users.
- **Money:** store integer paise (`price` in ₹ → store ×100 or use numeric with 2dp — choose INTEGER paise) to avoid float errors. ALL currency formatting via one `inr()` util.

## 3. Environment variables (PLACEHOLDER values marked)

```
DATABASE_URL=postgresql://...            # Supabase connection string (PLACEHOLDER)
NEXT_PUBLIC_SUPABASE_URL=...             # (PLACEHOLDER)
NEXT_PUBLIC_SUPABASE_ANON_KEY=...        # (PLACEHOLDER)
SUPABASE_SERVICE_ROLE_KEY=...            # server-only (PLACEHOLDER)
RAZORPAY_KEY_ID=...                      # (PLACEHOLDER)
RAZORPAY_KEY_SECRET=...                  # server-only (PLACEHOLDER)
RAZORPAY_WEBHOOK_SECRET=...              # server-only (PLACEHOLDER)
WHATSAPP_TOKEN=...                       # Meta permanent token (PLACEHOLDER)
WHATSAPP_PHONE_NUMBER_ID=...             # (PLACEHOLDER)
WHATSAPP_BUSINESS_ACCOUNT_ID=...         # (PLACEHOLDER)
SMS_API_KEY=...                          # Fast2SMS/MSG91 (PLACEHOLDER)
SMS_SENDER_ID=...                        # registered DLT sender (PLACEHOLDER)
RESEND_API_KEY=...                       # (PLACEHOLDER)
OWNER_PHONE=...                          # for owner alerts (PLACEHOLDER)
NEXT_PUBLIC_SITE_URL=https://jksportswellness.in  # (PLACEHOLDER)
NEXT_PUBLIC_POSTHOG_KEY=...                # PostHog project key (PLACEHOLDER)
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com  # or EU/self-hosted (PLACEHOLDER)
SENTRY_DSN=...                             # Sentry server/edge DSN (PLACEHOLDER)
NEXT_PUBLIC_SENTRY_DSN=...                 # Sentry client DSN (PLACEHOLDER)
SENTRY_AUTH_TOKEN=...                      # Sentry source-map upload token, build-time only (PLACEHOLDER)
```

## 4. Non-functional requirements

| Category | Requirement |
|---|---|
| Performance | LCP < 2.5s on 4G; bookings pages server-rendered where possible; images optimized (next/image) |
| Availability | Target 99.9%; graceful errors; database connection pooling via Supabase pooler |
| Security | HTTPS only; RBAC on all admin/trainer routes; input validation (zod) on every mutation; OTP verified server-side; Razorpay webhook signature checked; secrets server-only; rate-limit OTP & login attempts |
| Accessibility | WCAG 2.1 AA: focus states, labels, contrast (see 09/13) |
| SEO | Per page: title, meta description, OG tags, canonical, sitemap.xml, robots.txt, JSON-LD LocalBusiness/Service (see 14) |
| Privacy | India DPDP Act 2023 alignment: consent for WhatsApp/SMS/GPS, data minimization, deletion request path (see 12) |
| Data integrity | Foreign keys, constraints, soft-state via status machine; audit timeline per booking |
| Testability | Unit (services), integration (API + DB), E2E (Playwright), security scan (see 13) |

## 5. Data integrity rules

- Booking IDs: `JK-####` sequential per demo (keep pattern).
- Customer IDs: `C-###`.
- All references use stable UUID or demo-style IDs — choose UUID PKs in production with friendly business IDs as separate indexed columns (recommended).
- Every mutating action writes a timeline/activity record.
- Monetary values integer paise; taxes only at payment-provider level (Razorpay fee is provider-side).

## 6. Capacity & free-tier fit (justification)

| Item | Projected (steady) | Free-tier headroom |
|---|---|---|
| Bookings | ~200–600/mo | — |
| Customers | ~1–3k | 50k MAU (Supabase) |
| DB size | <100MB | 500MB |
| Online payments | ≤100/mo | no cap (2% fee) |
| WhatsApp service msgs | <1,000/mo | 1,000 free/mo |
| SMS OTP | ~600/mo | small fee per message |
| Email | <500/mo | 3,000/mo |
| Vercel compute | trivial | 4h CPU, 1M invocations |

## 7. Deployment model

- Staging branch previews + production on main (Vercel).
- DB: one Supabase project (production); dev can use local Postgres via docker or second free project.
- Migrations via `drizzle-kit push` (dev) → committed SQL migrations (prod) (see 15).

## 8. Key implementation notes (to avoid common mistakes)

1. Do NOT use the browser `localStorage` store in production — replace with server data access.
2. Do NOT trust the client for payment success — only a verified Razorpay webhook (or server-side order fetch) may set `payment.status=paid`.
3. Do NOT send OTPs to the client for display in production (demo only). Real OTP goes via SMS/WhatsApp; store only a hash + expiry, verify server-side.
4. All dates for slots compare in IST; same-day cutoff uses IST server time (not client clock alone).
5. Trainer assignment candidates must filter by `trainer.services ⊇ serviceId`, skip off-duty, and sort by preference match then availability, then rating.
6. Status transitions must be enforced server-side (single source of truth) — never derived only from UI.
