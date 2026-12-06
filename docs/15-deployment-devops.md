# 15 — Deployment & DevOps

## 1. Environments

| Env | URL | Purpose |
|---|---|---|
| local | `localhost:3000` | dev |
| staging | `staging-<hash>.vercel.app` | preview per PR |
| production | `https://jksportswellness.in` (PLACEHOLDER) | live |

## 2. Source control & CI

- GitHub private repo, branch protection on main (require PR + checks).
- CI (GitHub Actions or Vercel Checks):
  - `pnpm lint`, `pnpm typecheck`, `vitest run`
  - `npx drizzle-kit check` (schema drift)
  - security: `npm audit` (or pnpm audit) gate
  - build + preview deploy (Vercel)
  - Playwright E2E against preview URL (staging, seeded).
- Secrets: environment variables in Vercel (per env), never in repo.

## 3. Database (Supabase)

- One production project + one test project (second free project).
- Migrations: committed SQL in `drizzle/`; apply via `drizzle-kit migrate` after review; never `push` to prod directly.
- Backups: free tier has no automated backups → **scheduled cron** (Vercel Cron) does `pg_dump` → uploads encrypted to private Cloudflare R2 (or private GitHub release) daily; retention 14 days.
- Restore runbook: download latest dump → `psql` into fresh project → verify counts.

## 4. Cron jobs (Vercel Cron — free)

- Daily 02:00 IST: DB backup dump.
- Hourly: payment reconciliation (fetch pending Razorpay orders).
- Daily 09:00 IST: payment reminders for pending >24h.
- Daily: campaign delivery reconciliation.

## 5. Monitoring & alerts

- Vercel: deployment + function error logs (Hobby: 1h log retention; acceptable at launch).
- Sentry (free tier, optional): client+server error tracking with release tagging — recommended once live.
- Uptime: free monitor (e.g., UptimeRobot) hitting `/api/health` + website.
- Alert channels: WhatsApp/email to owner on: >5% 5xx in an hour, cron failure, backup failure, payment webhook error rate.

## 6. Launch runbook

1. Verify PLACEHOLDER replacements (search whole repo).
2. Domain: buy `.in`/`.com` (PLACEHOLDER), point DNS to Vercel, add domain in Vercel, auto SSL.
3. Create Meta WhatsApp Business account + number (PLACEHOLDER), approve templates (start 2–3 weeks early).
4. Razorpay: KYC complete, keys for prod, webhook URL set + secret, test payment in live mode with ₹1.
5. Supabase: apply migrations, seed catalog; disable anon write; ensure RLS/roles correct.
6. Deploy staging → run E2E + smoke (book→confirm→assign→OTP→complete→review).
7. Deploy production; verify sitemap in Search Console; submit to Bing.
8. GTM/analytics consent banner (privacy).
9. Owner training: walkthrough of confirm/assign/live/payments screens.
10. Go-live checklist from `17-acceptance-criteria.md` all green.

## 7. Rollback

- Vercel instant rollback to previous deployment.
- DB: restore backup if migration breaks (document incident flow).
- Feature flags (optional): environment-gate new modules before release.

## 8. Cost guardrails

- Stay on free tiers; set spend caps (Supabase Pro toggle off; Vercel Hobby caps).
- Monitor Razorpay volume fees weekly; SMS/WhatsApp monthly usage.
- Alerts before crossing free-tier limits (track usage dashboard monthly).
