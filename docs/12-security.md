# 12 — Security Requirements

## 1. Trust model

- Public users: unauthenticated (phone-identified). Can only create bookings, track by phone, review, complain.
- Trainers: authenticated; may act only on their own assigned bookings.
- Owner: authenticated; full admin.
- System: server is the only writer to DB; client never writes directly (no RLS bypass, no client-side DB mutations).

## 2. Threat model (top risks)

| # | Threat | Mitigation |
|---|---|---|
| T1 | Booking spam / slot squatting | Rate limit per phone; slot capacity checks |
| T2 | OTP brute force | Hash + expiry + 5 attempts/10min block |
| T3 | Fake payment claim | Webhook signature + order fetch; never trust client |
| T4 | Trainer impersonation | Trainer auth required; actions scoped to booking.trainer_id |
| T5 | Admin access abuse | RBAC middleware on /admin/*; audit timeline |
| T6 | Data exposure (PII) | Minimal exposure in APIs; phone masking where possible; HTTPS; no PII in logs |
| T7 | XSS | React escaping; no dangerouslySetInnerHTML with user data; CSP headers |
| T8 | CSRF | SameSite cookies; server actions check origin; state-changing via POST only |
| T9 | Injection | Parameterized queries (Drizzle); never string-concat SQL |
| T10 | Dependencies | Keep updated; npm audit in CI |
| T11 | Insecure secrets | .env not committed; secrets server-only; rotate keys |
| T12 | WhatsApp/SMS abuse | Template approval; opt-in; rate limits; STOP processing |

## 3. OWASP Top-10 checklist (apply all)

1. Broken Access Control — RBAC middleware, ownership checks on every action (booking.trainer_id, phone match).
2. Cryptographic Failures — TLS 1.2+; OTP hashed; secrets at rest env-injected; no homegrown crypto.
3. Injection — ORM parameterization; validate all inputs (zod).
4. Insecure Design — status machine server-side; idempotent payments.
5. Security Misconfiguration — remove demo affordances; disable admin in prod without auth; headers (CSP, X-Frame-Options, HSTS); debug off.
6. Vulnerable Components — CI dependency audit; pinned + updated images.
7. Auth Failures — rate-limited login; lockout; session cookie flags; logout invalidates.
8. Software/Data Integrity — webhook signature checks; signed deploys; integrity of DB backups (encrypted).
9. Logging & Monitoring — structured logs; alert on repeated failures; activity feed audit.
10. SSRF — no user-supplied URL fetching (images only from configured CDN/storage).

## 4. Privacy — India DPDP Act 2023 (baseline)

- **Consent:** explicit at collection for WhatsApp/SMS/GPS; record consent timestamp per customer.
- **Purpose limitation:** data used only for services/communication; no selling.
- **Data minimization:** collect only required fields (name, phone, address, area, notes, pain areas).
- **Security safeguards:** encryption in transit; access controls; breach-notification procedure documented.
- **User rights:** data access + correction + erasure request flow (owner action: delete customer + related bookings in CRM) — implement in launch build.
- **Retention:** inactive customers anonymizable after 3y (policy note) — implement in launch build.

## 5. Security-relevant implementation rules

- All mutations via Server Actions / API with zod validation.
- Session cookies: HttpOnly, Secure, SameSite=Lax.
- CORS: restrict to site origin (API same-origin; webhook endpoint allows Razorpay user-agent+IP set).
- OTP: store `otp_hash` (argon2), `otp_expires_at`; never return OTP to any client (prod).
- Razorpay webhook: constant-time signature compare.
- Backups: encrypted at rest; stored off-primary (R2/private bucket).
- Admin & trainer passwords: enforced minimum 8 chars; enable MFA via Supabase.
- Audit: every booking state change in `booking_timeline`; login/logout logged.

## 6. Security testing (see 13)

- Static analysis (CodeQL/eslint security), dependency audit, manual authz tests, OTP brute-force test, webhook signature test, injection probes, a11y/UX security (no sensitive info in error messages).
