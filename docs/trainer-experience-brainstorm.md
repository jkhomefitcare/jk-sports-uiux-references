# Trainer Experience — Brainstorm & Build Report

Date: 2026-12-13 · Status: proposal (nothing here is built yet)

## 1. TL;DR

- The trainer *screens* mostly exist and follow your Stitch references
  (`stitch_jk_sports_wellness/t1–t8`) closely. The problem is the **data
  underneath**: public/admin/trainer surfaces still show the 10 hardcoded
  demo trainers (`src/lib/data.ts → TRAINERS`), while the real database has
  **0 trainer rows and 1 application** (status `applied`, 2026-12-12).
- A real trainer who logs in today would **not reliably see themselves**:
  `buildAdminState()` hardcodes `activeTrainerId: "t1"` (Arun Kumar), and the
  trainer app reads the owner-only `/api/admin/state` bundle (every booking
  and customer) instead of an own-jobs-only view.
- Approval flow exists (apply → admin Approve → trainer row + Clerk
  `role=trainer`) but **drops the profile photo**: the `trainers` table has
  no `photo` column, so an approved trainer's public profile has no picture.
- Admin asks are mostly small extensions of what exists: the Care Team page
  already has Approve/Reject, an Edit drawer (onboarded trainers only), and
  Set off-duty. Missing: **edit for all trainers**, and **access-control
  buttons** (grant/revoke trainer app, grant admin panel, suspend login).

## 2. Current state (verified in code + DB)

### 2.1 Where the 10 demo trainers leak into the real app

`TRAINERS` (t1–t10, `src/lib/data.ts:185`) is imported by http-mode surfaces:

| Surface | File | Behaviour |
|---|---|---|
| Admin Care Team | `src/app/admin/trainers/page.tsx:46` | Directory = 10 static + onboarded DB trainers merged; stats mix both |
| Service detail | `src/app/(site)/services/[slug]/page.tsx:45` | "Our team" = first 4 static trainers for the service |
| Client dashboard | `src/app/(site)/dashboard/ClientDashboard.tsx:125` | Therapist names resolved from static list |
| Trainer app | `src/app/trainer/{page,earnings,profile}` | Falls back to `TRAINERS[0]`; profile photo falls back to a hardcoded Google image |

### 2.2 Identity chain is broken for real trainer logins

- `src/db/repo.ts:1018` — `activeTrainerId: "t1"` hardcoded in
  `buildAdminState()`. There is **no mapping from the signed-in Clerk user →
  their trainer row** (`trainers.clerk_user_id` exists but is never read for
  the trainer app). The demo `?as=` view-as param only works in demo mode.
- `/api/admin/state` is owner-gated, yet the trainer app depends on it
  (via `useAdminData`). A real trainer either gets 403 → infinite loading
  (see earlier fix: error now surfaces), or — if we simply allow trainer
  role on that route — would receive **all customers' bookings and phone
  numbers**. Needs a scoped trainer endpoint (own bookings, own profile,
  own earnings).

### 2.3 Approval → profile gaps

- `decideTrainerApplication` (`src/db/repo.ts:900`) promotes the application
  to a `trainers` row **without `photo`** — and `trainers` has no photo
  column at all (`src/db/schema.ts:41`). Rating/jobsDone legitimately start
  at 0; photo is a data-loss bug.
- `decide` route (`src/app/api/admin/trainers/[id]/decide/route.ts`) sets
  Clerk `publicMetadata.role = "trainer"` by matching **email** (works even
  for guest applications if the person later signs up with that email), and
  back-fills `trainers.clerk_user_id`. Good bones; keep.
- Edit drawer (`admin/trainers/page.tsx:291`) edits role/specialties/
  services/languages/exp/areas/bio — but **not name, phone, gender, photo,
  or rating**, and only renders for `source === "onboarded"` rows (static
  demo trainers can't be edited at all).

### 2.4 Trainer app parity vs Stitch refs

All four tabs exist (Today/Jobs/Earnings/Profile + job detail). Gaps:

- **Profile**: Edit button is decorative (no handler); settings rows are
  `href="#"`; sectors hardcoded `[t.area, "Civil Township", "Studio"]`;
  working hours hardcoded `Mon–Sat 07:00–20:00`; availability toggle is
  local state, never persisted; photo falls back to a hardcoded Google URL.
- **Earnings**: week and month totals are the **same number** (no date
  filter — `earnings/page.tsx:18-19`); Pending/Paid-Out count *visits*, not
  ₹ amounts (ref `t7` shows ₹9,720 pending / ₹24,840 paid out); payout date
  hardcoded "Mon"; download button does nothing.
- **Today**: availability toggle (`trainer/page.tsx:91`) is local state only
  — owner assigning jobs cannot see it. Next-visit/upcoming logic is solid.

## 3. Target lifecycle

```
Guest ──/join form──▶ trainer_applications (applied)
                          │  admin reviews (can EDIT draft before deciding)
                          ▼
              Approve ──▶ trainers row (photo copied!) + Clerk role=trainer
                          │  + clerk_user_id linked
                          ▼
        Public profile live (Care Team page) + Trainer app unlocks
                          │
        Admin controls ───┴──▶ Edit profile · Off duty · Hide from public
                               Revoke trainer app · Suspend login · Grant admin panel
```

Design principle: **three independent switches per person** (today these are
conflated):

1. **Panel access** — Clerk role: `customer` (no staff panel) · `trainer`
   (trainer app) · `owner` (admin panel). Set by admin buttons only.
2. **Listed publicly** — profile appears on Care Team / booking picker.
3. **Duty status** — available / on-job / off-duty (assignable or not).

Suggested admin buttons (Care Team row + application card):

| Button | Effect |
|---|---|
| Approve / Reject | Existing; Approve also creates profile + sets `role=trainer` |
| Edit profile | Existing drawer, extended: name, phone, photo upload, gender |
| Trainer app: On/Off | `role=trainer` ↔ `role=customer` (keeps profile; login lands on client dashboard) |
| Admin panel: Grant | `role=owner` behind a confirm dialog (danger zone) |
| Suspend login | Clerk `banned=true` (true lockout) vs role revoke (soft) — pick one, see §7 |
| Listed toggle | `listed` flag on trainers row (new column) |
| Set off duty | Existing |

## 4. What a trainer sees after login (spec, per Stitch t1–t8)

**Today (`t1`)** — greeting with *their own* name; persisted availability
pill; Next Visit card (customer, area + distance, service + duration, time,
payment state, Navigate / Call / Arrived-OTP); Upcoming Today list; earnings
preview strip ("Today's Earnings Preview ₹1,620 · 60% share · 3 visits").
Add: alert chips (report due, payment to collect).

**Jobs (`t2` + detail `t3–t6`)** — tabs by status; job detail: arrival OTP
verify, session timer, completion checklist + notes + proof photos, payment
collection (UPI verified / cash). Mostly built; verify parity per screen.

**Earnings (`t7`)** — week/month segmented control over **date-filtered**
completed visits; big summary (earned, visits, billed); payout-scheduled
pill with real next-Monday date; ₹ totals strip (month total / pending /
paid out); visit rows (+share, billed amount, UPI Verified / Paid Out /
Pending pills); statement download (CSV).

**Profile (`t8`)** — real photo (own upload, admin-editable), name + role +
credentials line ("MPT (Sports), MIAP"), rating pill computed from reviews,
Verified badge, assigned sectors = trainer's actual `areas[]`, working
hours, availability mode toggles (persisted), then working rows:
Credentials & Certifications, Payout UPI/Bank, Safety/OTP guidelines,
Support. **Edit button opens a real self-edit form** (subset of admin
fields; role/services-locked fields stay admin-only).

**Auto-generated stats** (no manual entry): experience = application/admin
value; services served = completed bookings by service; clients served =
unique customers; jobs done = completed count; rating = reviews average.
Inspiration: Urban Company Partner app — duty toggle, job cards, passbook
earnings, and a **profile-completeness bar** nudging pros to finish photos/
payout details. That single pattern would fit JK's partner model best.

**Public face (`p5` Care Team)** — specialty + availability filters, photo
cards (rating pill, credentials, specialty chips, sectors), "Book with
Specialist" → booking preselected with that therapist. Today there is no
public team page; service pages show the static four. Build `/team` from
the `trainers` table (approved + listed), then retire static `TRAINERS`
from all http-mode surfaces (keep it only as demo-mode seed).

## 5. Inspirations

- **Your own Stitch set** (`t1–t8`, `p5`, `c5`): already the design system
  for this product — the work is parity + real data, not new visuals.
- **Urban Company Partner app**: closest operating model (home visits,
  duty on/off, OTP arrival, % share earnings, passbook).
- **Practo-style specialist profiles**: credentials, experience, languages,
  consultation types — for the public card fields.
- **Fresha/Booksy pro apps**: services menu + calendar earnings views, if
  trainers later manage their own slots.

## 6. Phased plan

- **Phase 0 — data truth (do first):** add `photo` (+ `listed`) to
  `trainers`; copy photo on approval; resolve trainer identity from Clerk
  session in a new scoped `GET /api/trainer/me/state` (own bookings/
  earnings/profile); stop hardcoding `activeTrainerId`.
- **Phase 1 — admin control:** seed-or-retire decision for the 10 demo
  trainers; directory reads DB only; Edit-all (name/phone/photo added);
  access buttons (trainer app on/off, suspend, owner grant w/ confirm,
  listed toggle); Clubs: Customers page gets the same role buttons for
  non-trainer users so "allow admin panel" works for any account.
- **Phase 2 — trainer app parity:** working Edit + settings rows, persisted
  availability, earnings date math + ₹ pending/paid + CSV download, real
  photo/sectors/hours, auto stats.
- **Phase 3 — public profiles:** `/team` page + booking picker from DB;
  remove static `TRAINERS` from http surfaces.
- **Phase 4 — polish:** profile completeness, credential document uploads,
  payout-details capture, WhatsApp notifications on assign/approve.

## 7. Decisions needed from the owner

1. **The 10 demo trainers**: seed them into the DB as real profiles
   (needs real names/photos from the client — admin can edit them after),
   or start empty and let only approved applicants appear?
2. **Suspend meaning**: hard lockout (Clerk ban — can't sign in at all) or
   soft revoke (role → customer, can still use client side)?
3. **Self-edit scope**: can trainers edit photo/bio/areas themselves
   instantly, or does every change need admin approval?
4. **Commission**: flat 60% for everyone (current UI) or per-trainer %?
5. **New approvals**: listed publicly by default, or admin flips the
   toggle after reviewing the profile?
