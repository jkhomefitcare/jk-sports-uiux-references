# Clerk (auth) + Supabase (database) — setup & cutover runbook

**Architecture:** Clerk handles all login — manual email + password **and**
"Continue with Google" (`src/components/ui/pro-sign-in-animation.tsx` for
sign-in, `src/components/ui/pro-sign-up-animation.tsx` for sign-up, custom JK design).
Supabase is Postgres + Storage only; there is no Supabase Auth in the code,
and storage uploads fall back to the anon client if Supabase third-party
auth is not configured — so third-party auth is optional, not a blocker.

## Fastest fresh setup (recommended — just owner / small user base)

Forget the old half-configured Clerk apps, the custom domain, and the user
import. Fresh app + development keys works today with real Google sign-in:

1. [dashboard.clerk.com](https://dashboard.clerk.com) → **Create application**
   → name it **JK Home Fitcare** → Next.js → enable **Email** and **Google**.
2. Stay on the **Development** instance → **API keys** → copy `pk_test_…` +
   `sk_test_…`. Put *both* into Vercel (Production **and** Preview) and into
   `.env.local` (replace the old live values). Dev Google uses Clerk's shared
   credentials — real Google accounts work, no DNS/domain needed. Dev email
   verification test code is `424242`.
3. Supabase → SQL Editor → paste `drizzle/0006_clerk_user_ids.sql` → Run (once).
4. Sign up on the site with Google using the owner email
   (`jkhomefitcare@gmail.com`) — the app's admin-email list makes it owner.
   Skip user import / relinking / trainer metadata: new users sign up fresh;
   trainer approval sets the role automatically when their account exists.
5. Push code → Vercel deploys → test Google sign-in end-to-end.

**Later, proper production (optional upgrade, no code change):** on the same
app create the **Production** instance, enable Google there with your *own*
Google OAuth credentials, swap in the `pk_live_…` / `sk_live_…` keys, and
sign up fresh again on that instance. A custom Frontend API domain
(`clerk.jkhomefitcare.in`) is only branding — and if used, its Cloudflare
record must be **DNS-only (grey cloud)**, never proxied.

## 1. Add Clerk keys (do not share the secret key in chat)

Clerk Dashboard → your app → **API keys** → copy keys into `.env.local`
(and into Vercel → Settings → Environment Variables for production):

```env
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxx
CLERK_SECRET_KEY=sk_test_xxx
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

## 2. Clerk Dashboard settings

1. **User & authentication**: enable sign-up/sign-in with **email address**,
   **Verify at sign-up = Email verification code**, and **Password** sign-up.
   (Device Trust stays on — the custom sign-in form already handles its
   email-code step.)
2. **SSO connections → Google**: enable Google. For production, use your own
   Google OAuth client ID/secret (Clerk dashboard shows the redirect URI).
3. Keep account linking by **verified email** on, so a Google sign-in links
   to an imported account with the same verified email.

## 3. Supabase: trust Clerk (do this BEFORE deploying the new code)

1. Open Clerk's **Connect with Supabase** page
   (https://dashboard.clerk.com/setup/supabase) and finish it — it makes
   Clerk session tokens carry the `role` claim Supabase expects.
2. Supabase Dashboard → **Authentication → Third-Party Auth → Add Clerk** →
   enter your Clerk domain (e.g. `xxx.clerk.accounts.dev`, or your
   production domain).

Until this is done, signed-in storage uploads (trainer photos, gallery…)
will be rejected, because the app now presents the Clerk token to Supabase.

## 4. Database migration

Run `drizzle/0006_clerk_user_ids.sql` in Supabase → SQL Editor.
It renames the old Supabase user-ID columns to `clerk_user_id` (text) and
clears stale links (imported Clerk users get new IDs — re-link in step 6).

## 5. Import old Supabase users into Clerk (passwords carry over)

Run this yourself in a terminal on this machine — it needs your Clerk login
and your Supabase database password, which must never go into git or chat:

```sh
# One-time: sign in + link this project to YOUR Clerk app
npx -y clerk@latest auth login
npx -y clerk@latest link

# Supabase session-pooler connection string, postgres role:
# Supabase Dashboard -> Connect -> Session pooler (add DB password)
$env:SUPABASE_DB_URL = "postgresql://postgres.<ref>:<password>@<pooler-host>:5432/postgres"

npx -y clerk@latest migrate export supabase          # prints a run ID
npx -y clerk@latest migrate import <export_run_id> --dry-run   # checks only
npx -y clerk@latest migrate import <export_run_id> --yes       # imports
npx -y clerk@latest users list                       # verify
```

Notes:

- Passwords: Supabase bcrypt hashes migrate, so users keep their password.
- Old Google-only Supabase users have no password — after import they sign
  in with **Continue with Google** in Clerk and link by verified email.
  If the dry run rejects unverified-email users, re-check with
  `--reserve-unverified`.
- Old `user_metadata.role` lands in Clerk `unsafeMetadata`, which the app
  deliberately ignores. The **owner** still works via the admin-email list
  (`jkhomefitcare@gmail.com`). For existing trainers, set
  `publicMetadata.role = "trainer"` per user in the Clerk Dashboard
  (new approvals set this automatically in
  `src/app/api/admin/trainers/[id]/decide/route.ts`).
- Nothing is deleted from Supabase Auth by the import — it is a copy.
  Do not disable Supabase Auth providers until the tests below pass.

## 6. Re-link trainer rows to Clerk IDs

After import, for each approved trainer, set their `clerk_user_id`
(Clerk Dashboard → user → ID) — e.g. in Supabase SQL Editor:

```sql
UPDATE trainers SET clerk_user_id = '<clerk_user_id>' WHERE code = '<trainer_code>';
UPDATE trainer_applications SET clerk_user_id = '<clerk_user_id>' WHERE email = '<trainer_email>';
```

## 7. Test checklist (after deploying)

- [ ] Owner `jkhomefitcare@gmail.com` signs in with password → lands on `/admin`
- [ ] New customer signs up manually → email code → lands on `/dashboard`
- [ ] "Continue with Google" works on both `/sign-in` and `/sign-up`
- [ ] An imported user signs in with their OLD Supabase password
- [ ] Trainer uploads a photo on `/join` while signed in; guest still can
- [ ] A trainer account opening `/admin` sees "Wrong role"

## Rollback

Revert the Clerk migration commit and redeploy. Supabase Auth users were
not touched by the code deploy, so rollback is safe until you choose to
disable/remove them.
