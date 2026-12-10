# 06 — Authentication & Roles

## 1. Model

Three actor types:

| Actor | Auth | Sessions |
|---|---|---|
| **Owner** | Email + password or Google (Clerk) | Clerk cookie session, role `owner` |
| **Trainer** | Email + password or Google (Clerk) | Clerk cookie session, role `trainer`, linked to `trainers.id` via `trainers.clerk_user_id` |
| **Customer** | Email + password or Google (Clerk); legacy phone lookup without login | Clerk cookie session when signed in; booking lookup by phone |

Auth provider is **Clerk** (email/password + Google OAuth). Supabase is used
for Postgres + Storage only — see `docs/clerk-supabase-setup.md` for the
Clerk ↔ Supabase third-party-auth and user-import runbook.

Customer convenience: a **phone OTP lookup** for "Track my booking" is acceptable (SMS OTP to view bookings) — optional enhancement, not required for v1 (v1 uses phone number entry without proof, per demo).

## 2. Data model integration

- One Clerk user per owner + trainer + signed-in customer (email/password or Google).
- Roles live in Clerk `publicMetadata.role` (`owner` | `trainer` | `customer`, default `customer`). Never trust `unsafeMetadata` (imported Supabase users land there and users can edit it). Owner is also forced by the admin-email list in `src/lib/roles.ts` (`ADMIN_EMAILS`).
- `trainers.clerk_user_id` (text, Clerk `user_…` ID) links trainer app sessions to trainer records; `trainer_applications.clerk_user_id` links an application submitted while signed in.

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

- Sessions via Clerk cookies (managed by Clerk), HttpOnly, Secure, SameSite=Lax.
- Sliding expiry: 7 days idle max; refresh on activity.
- On password change → revoke other sessions.
- Logout clears cookies + invalidates server session.

## 5. Auth UI

- Shared `/sign-in` and `/sign-up` (custom Clerk flows in your own design): both pages use the animated portal components (`src/components/ui/pro-sign-in-animation.tsx`, `src/components/ui/pro-sign-up-animation.tsx`, styles in `globals.css`, logic in `use-sign-in-flow.ts` / `use-sign-up-flow.ts`). Sign-in accepts email or username + password, device-trust/MFA code step, forgot-password reset, and "Continue with Google". Sign-up collects name + username + email + password (username required by the Clerk instance), email-verification code step, missing-requirements continuation, and Google. Both use Clerk `signIn.sso()` / `signUp.sso()` with callback at `/auth/callback`, role landing at `/auth/land`.
- Demo password-less `?as=<trainerId>` switcher is NOT production behavior — remove.

## 6. Security requirements (auth-specific)

- bcrypt/argon2 password hashing (Clerk default; imported Supabase bcrypt hashes carry over).
- Rate limit login (5/15min per email + IP).
- Lockout after repeated failures.
- OTP (customer verification, if used) similar to booking OTP: hashed, expiring, rate-limited.
- All auth endpoints require HTTPS.
- Never log passwords/OTPs/private keys.
