# Environments & connected projects

## Supabase (canonical for this repo)

- **Project:** `jk-sports` — ref **`ulkppopxilhyyydfdowz`**
- **URL:** `https://ulkppopxilhyyydfdowz.supabase.co`
- **Region:** ap-northeast-1 (pooler `aws-0-ap-northeast-1.pooler.supabase.com`, user `postgres.ulkppopxilhyyydfdowz`)
- **Storage bucket:** `jk-media` (public; uploads are mediated by
  `POST /api/uploads`, see `src/lib/supabase.ts`)
- Both `.env.local` and `.env.production.local` must point at this project.
- The MCP connection named **`supabase-jk-sports`** targets this project.
  The default `supabase` MCP connection is a *different* project
  (`aejvxilhydyfbwkhjpdt`) — do not use it for this app.

## Clerk

- Local `.env.local` / `.env.production.local` currently use the **test**
  instance `feasible-bedbug-3441.clerk.accounts.dev` (`pk_test_`/`sk_test_`).
- Production deployments (Vercel Production env) must use a **live**
  instance's keys (`pk_live_`/`sk_live_`) — test instances have dev-mode
  limitations (interstitials, email limits) and should never serve prod.
- Clerk JWTs are RS256; never present them to Supabase Storage (third-party
  auth is not configured on the Supabase project — see `src/lib/supabase.ts`).

## Server-only secrets

- `SUPABASE_SERVICE_ROLE_KEY` (optional today): when set in the server
  environment, `/api/uploads` uses it (bypasses RLS). Never expose it as
  `NEXT_PUBLIC_*`. After setting it, the anon INSERT storage policy can be
  dropped (see `drizzle/0016_storage_upload_policies.sql`).

## Database migrations

- Migrations are the hand-written SQL files in `drizzle/*.sql`, applied
  **manually in filename order** against `DATABASE_URL` (e.g. with `psql`
  or a small `pg` script). They are written idempotently
  (`ADD COLUMN IF NOT EXISTS`, `CREATE ... IF NOT EXISTS`) so re-running
  the sequence is safe.
- **Do not run `drizzle-kit migrate`:** `drizzle/meta/_journal.json` stops
  at `0001` (pre-existing repo state), so drizzle-kit would try to replay
  `0000`/`0001` and never apply the rest. `drizzle.config.json` carries a
  placeholder local URL for the same historical reason — the live config
  is `DATABASE_URL` in your env files.
- Status (verified against the live DB): `0000`–`0014` applied;
  `0015_booking_consent_audit` and `0016_storage_upload_policies` applied
  2026-12-21. All `schema.ts` tables/columns/enums match the live DB;
  RLS is enabled on all public tables with no permissive policies (the
  app's server connection bypasses RLS as table owner; the public anon
  key cannot read data via PostgREST).

## Env files

`.env.local` and `.env.production.local` are git-ignored and must never be
committed. Start from `.env.example`.
