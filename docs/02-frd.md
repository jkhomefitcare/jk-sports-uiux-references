# 02 — Functional Requirements Document (FRD)

Legend: all modules and actions listed below ship in the initial live launch; nothing is deferred.

---

## Module A — Public website

### A1. Home page 
- Hero: headline "Wellness that comes to you.", subcopy, CTAs `Book a service` and `Explore services`.
- Trust row: rating 4.9 / 1,200+ sessions, "ID-verified trainers", "Pay after service".
- Offer strip: festive coupon JK10 (10% off) with CTA to /book.
- Services grid: 8 services with image, emoji, tagline, price-from, duration; link to service detail.
- How-it-works: 4 steps (Choose & request → Owner confirms → Trainer assigned → Session & review).
- Trainers preview: first 4 trainers, rating, experience, languages, verified badge.
- Events preview : next 3 events.
- Testimonials (4), FAQ accordion, final CTA.

### A2. Services list [/services] 
- All services with price, duration, modes (home/centre/hospital), image.
- Filter/group optional; keep simple.

### A3. Service detail [/services/[slug]] 
- Name, emoji, tagline, price, duration, description.
- "Includes" list, benefits, checklist preview.
- Available modes with labels.
- CTA: `Book this service` → /book?service=<id>.

### A4. Booking wizard [/book] 
4 steps, no login:
1. **Service** — choose from 8; preselect via `?service=<id>`.
2. **When & where** — Same-day toggle vs schedule (7-day picker); mode chips (per service); time slots (disabled if past/today passed/full); therapist preference (Any/Female/Male).
3. **Your details** — full name, mobile (10-digit), address, area (chip list), optional notes, optional pain areas.
4. **Review & pay** — summary; coupon field (JK10); payment choice: `Pay after service` (default) or `Pay online now` (Razorpay).
- On submit: `createBooking` → confirmation screen with Booking ID, next steps, WhatsApp preview, links to /my-bookings.
- Validation: phone regex `^\d{10}$` (after stripping non-digits); address ≥5 chars; service/mode/date/time required.

### A5. Track booking [/my-bookings] 
- Input mobile → list bookings for that phone.
- Card per booking: service, ID, date/time, mode, status badge, timeline, trainer (name/role/rating/verified), OTP (when assigned/arrived/in_service), amount, review CTA (if departed & unreviewed), complaint CTA, rebook CTA.

### A6. Review [/review/[id]] 
- Star rating + punctuality/quality/behaviour sub-scores + optional text.
- Tabs: Rate experience / Report a problem (complaint form: category, text).
- One review per booking. Write-protected after submission.

### A7. Contact [/contact] 
- Business info (PLACEHOLDER), WhatsApp CTA, simple message form (mailto or WhatsApp deep-link).

### A8. Events (list + detail + registration) 
- List: type badge, fee, date, venue.
- Detail: description, categories, highlights, fee, early-bird, spots left (max − registrations), progress bar.
- Registration modal: name, mobile, category, T-shirt size → Razorpay fee → QR ticket (real QR) + registration ID.
- Check-in later by admin (Module D).

### A9. Store [/store] 
- Product grid: image/emoji, name, category, price, MRP, stock, blurb.
- Order modal: name, mobile, items (qty), payment method (UPI / COD) → order created in CRM.

### A10. Gallery & news [/gallery] 
- Image grid; news/blog cards (title, tag, date, excerpt, image).

### A11. FAQ data — from `11-business-logic.md` FAQ set.

---

## Module B — Owner CRM (/admin)

Auth: owner login required .

### B1. Dashboard [/admin] 
- Metric cards: New enquiries, Today's bookings, Active services, Trainers available, Total customers, Completed services (all time), Pending payments, Open complaints.
- Needs-action list: bookings in `new`/`confirmed` with `Review & confirm`/`Assign trainer`.
- Revenue chart (last 7 days: bookings + events + store).
- Today's schedule list.
- Live activity feed (icon per kind).

### B2. Bookings [/admin/bookings] 
- Table: ID, service, customer, date/time, mode, area, status, source (website/whatsapp/phone), amount, payment state.
- Drawer per booking:
  - Customer card (call, WhatsApp buttons).
  - Details: date, time, duration, mode, area, therapist pref, amount, coupon, payment, pain areas, address, notes.
  - Actions by status:
    - `new`: Confirm (→ WhatsApp confirmation) or Decline (cancel).
    - `confirmed`: Assign trainer (candidates = trainers offering service, sorted by preference match + availability; disabled if off-duty).
    - `assigned`: Reassign; open trainer app view.
    - Live (`arrived`/`in_service`/`completed`): Live timer, timestamps, payment collection controls.
    - After departure: report view, review view, payment: Mark paid (cash/UPI) or send WhatsApp reminder.
  - Timeline log (every state change).

### B3. Live tracking [/admin/live] 
- Active sessions: trainer, service, customer, arrived/started/completed times, live timer, status.

### B4. Customers [/admin/customers] 
- List with name, phone, area, address, notes, joined date, booking count.
- Search by name/phone.

### B5. Trainers [/admin/trainers] 
- Cards: avatar, role, specialties, services offered, rating, reviews, bio, area, languages, phone, jobs done, active/queued count, availability status.
- Actions: Set off-duty / available; "App view" link; Add trainer .
- Candidates list (for assignment) uses same data.

### B6. Payments [/admin/payments] 
- Payment records: booking, customer, method, status, amount; mark paid; reminders.

### B7. Feedback / complaints [/admin/feedback] 
- Reviews list (rating, sub-scores, text, booking).
- Complaints list with lifecycle: new → review → assigned → resolved → closed; assignee + resolution notes.

### B8. Events [/admin/events] 
- Event CRUD; registrations list; check-in toggle (QR scan or manual); spots left.

### B9. Store [/admin/store] 
- Product CRUD (name, price, MRP, stock, category); orders list; order status (new → confirmed → delivered).

### B10. Marketing [/admin/marketing] 
- Campaign builder: template, audience segment (with counts), channel (WhatsApp/SMS/Email), editable message with `{name}` placeholder, preview.
- Campaign history: name, audience, channel, delivered/count, sent time.
- Launch build sends via the official WhatsApp Business Cloud API (with manual export as a fallback option).

### B11. Admin auth & sessions 
- Login via email/password; session persistence; protect all /admin routes (RBAC: owner/admin only).

---

## Module C — Trainer app (/trainer)

Auth: trainer login required . Demo supports `?as=<trainerId>` for switching — production replaces with real auth scoped to the logged-in trainer.

### C1. Jobs home /trainer 
- Stats: Upcoming (queued+active), Live now, Completed.
- Next/current job card (highlighted) with open/continue CTA.
- Later jobs list (sorted by date+time).
- Completed jobs list.

### C2. Job flow /trainer/job/[id] 
Sequential by status:
- `assigned`: OTP arrival input (4 digits, numeric) + GPS consent checkbox → `Mark arrived` (validates OTP). Navigate & Call customer buttons.
- `arrived`: `Start service` → starts timer.
- `in_service`: LiveTimer (elapsed vs planned); delivered-checklist chips (from service.checklist); notes textarea; photo upload button ; payment collection toggle cash/UPI if pending; completion OTP → `Complete service` (requires ≥1 checklist selected + correct OTP).
- `completed`: `Mark departed` → sends feedback link.
- `departed`: summary — on-site minutes, earned (60%), report text, links to preview feedback / owner view.

### C3. Earnings /trainer/earnings 
- Per-job earnings (60% of collected amount), summary totals, period filter.

---

## Module D — Cross-cutting flows

### D1. Booking status machine 
```
new → confirmed → assigned → arrived → in_service → completed → departed
  ↘ cancelled (from new/confirmed/assigned)
```
Each transition appends timeline entry `{at, label}` and creates an activity item.

### D2. OTP rules 
- OTP: 4-digit numeric, generated server-side at booking creation.
- Delivery: SMS (primary) via gateway; shown in demo.
- Used at arrival and at completion. Each use verifies; wrong OTP rejected with error.
- OTP rotation/expiry: 2h window (configurable), regenerable by owner.

### D3. Notification triggers  (details in 08)
- Booking created → owner alert (WhatsApp/email).
- Confirmed → customer confirmation (WhatsApp + SMS).
- Trainer assigned → customer trainer+OTP (WhatsApp); trainer job alert.
- Arrived/Completed/Departed → owner activity; customer feedback link (WhatsApp).
- Payment reminder (if pending after 24h).
- Event confirm + QR . Order confirm . Campaign send .

### D4. Search & analytics (admin) 
- Search bookings/customers by name, phone, ID; filter by status/date.
- Revenue chart data = sum of paid bookings + registrations + orders per day.

---

## Error & edge-case requirements

- Booking with expired slot → disallow same-day past slots in UI.
- Trainer off-duty must not be assignable.
- Duplicate payment attempt → idempotent (one payment per booking).
- OTP wrong → show "Wrong OTP — ask the customer again".
- Phone with non-10-digit → red block text, submit disabled.
- No bookings found for phone → explicit empty state.
- All API failures → user-friendly toast/alert; never silent.
