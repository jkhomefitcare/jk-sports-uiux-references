# 06 — Authentication & Roles

## 1. Model

Three actor types:

| Actor | Auth | Sessions |
|---|---|---|
| **Owner** | Email + password (Supabase Auth) | Cookie session, role `owner` |
| **Trainer** | Email + password (Supabase Auth) | Cookie session, role `trainer`, linked to `trainers.id` |
| **Customer** | None (phone-identified) | No login; booking lookup by phone |

Customer convenience: a **phone OTP lookup** for "Track my booking" is acceptable (SMS OTP to view bookings) — optional enhancement, not required for v1 (v1 uses phone number entry without proof, per demo).

## 2. Data model integration

- Supabase Auth user row per owner + trainer.
- `trainers.auth_user_id` → `auth.users.id` (nullable) links trainer app sessions to trainer records.
- Owner = a designated admin flag on a user (or a single app-level owner constant `OWNER_PHONE/EMAIL` as PLACEHOLDER).
- No `customers` auth users (per model).

## 3. RBAC matrix

| Capability | Owner | Trainer | Public |
|---|---|---|---|
| Browse public site / services / book | ✅ | ✅ | ✅ |
| Track bookings by phone | ✅ | — | ✅ |
| Submit review/complaint | — | — | ✅ |
| Admin dashboard + metrics | ✅ | — | — |
| Confirm / cancel bookings | ✅ | — | — |
| Assign / reassign trainer | ✅ | — | — |
| Mark paid (cash/UPI) / reminders | ✅ | — | — |
| Manage complaints, customers, trainers | ✅ | — | — |
| Manage events/store/marketing | ✅ | — | — |
| View assigned jobs | — | ✅ (own) | — |
| markArrived / startService / completeService / markDeparted | — | ✅ (own booking) | — |
| View own earnings | — | ✅ | — |
| View any booking detail | ✅ | job-scoped | phone-scoped |

**Enforcement:** middleware checks route prefix:
- `/admin/*` → require owner session.
- `/trainer/*` → require trainer session; each action validates `trainer_id === session.trainerId`.

## 4. Session rules

- Sessions via Supabase Auth SSR cookies (`@supabase/ssr`), HttpOnly, Secure, SameSite=Lax.
- Sliding expiry: 7 days idle max; refresh on activity.
- On password change → revoke other sessions.
- Logout clears cookies + invalidates server session.

## 5. Auth UI

- `/admin/login` and `/trainer/login` (or shared `/login` with role redirect): email + password, forgot-password (email reset via Supabase/Resend).
- Demo password-less `?as=<trainerId>` switcher is NOT production behavior — remove.

## 6. Security requirements (auth-specific)

- bcrypt/argon2 password hashing (Supabase default).
- Rate limit login (5/15min per email + IP).
- Lockout after repeated failures.
- OTP (customer verification, if used) similar to booking OTP: hashed, expiring, rate-limited.
- All auth endpoints require HTTPS.
- Never log passwords/OTPs/private keys.
