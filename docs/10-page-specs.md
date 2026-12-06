# 10 — Page & Screen Specs

> Every screen from the prototype is specified here. Build exactly these screens with these elements. Data references → `04-database-schema.md`; copy → `16-content-copywriting.md`.

---

## PART 1 — Public website

### 1. Home `/`
Sections in order:
1. Hero: badge "Now serving all of Rourkela"; H1 "Wellness that comes *to you.*"; subcopy; CTAs `Book a service` / `Explore services`; trust row (4.9★ · 1,200+ sessions · ID-verified trainers · Pay after service); hero image with floating "Arun is on the way" card + "Rated 4.9/5" card.
2. Offer strip: festive offer, coupon `JK10`, CTA `Use at checkout`.
3. Services grid (8 cards: image, emoji, badge, name, tagline, price-from, duration).
4. How it works (4 numbered cards).
5. Trainers preview (4 cards).
6. Events preview (3 cards) .
7. Testimonials (4).
8. FAQ (details accordion).
9. Final CTA band.

### 2. Services `/services`
grid of service cards (same card) + intro.

### 3. Service detail `/services/[slug]`
Left: image, type badge, name, tagline, description, "Includes", "Benefits", checklist preview. Right card: price-from, duration, modes available, `Book this service` button → `/book?service=<slug>`.

### 4. Booking `/book` (wizard)
Steps bar: Service → When & where → Your details → Review & pay.
- Step 0: 8 service option cards (image, emoji, name, 60px, price).
- Step 1: Same-day / Schedule toggle; mode chips; 7-day date strip; time-slot grid (disabled past/full); therapist pref chips.
- Step 2: name, phone (+91 prefix, numeric), address, area chips, pain-area chips, notes.
- Step 3: summary rows; coupon apply (JK10 → "✓ JK10 applied — you save ₹X"); payment choice cards; submit.
- Success screen: ✅, Booking ID, summary, "What happens next" steps, WhatsApp previews, actions: Track my booking / See in Owner CRM / Back home.

### 5. Track booking `/my-bookings?phone=`
Phone input card + demo shortcuts (remove in prod). Booking cards as in FRD A5.

### 6. Review `/review/[id]`
Two tabs: Rating (5 stars × overall/punctuality/quality/behaviour + comment) | Report a problem (category select, text). Submit → confirmation. Blocked if already reviewed.

### 7. Contact `/contact`
Business card (PLACEHOLDER phone/email/address, map embed), WhatsApp CTA, form (name/phone/message → WhatsApp deep link or email).

### 8. Events `/events` + `/events/[id]` 
As FRD A8. Progress: `base + registrations` vs max.

### 9. Store `/store` 
Product grid card: emoji, name, category, MRP strikethrough + price, stock note, blurb, Add-to-order. Order modal: name, phone, payment method (UPI/COD) → success.

### 10. Gallery `/gallery` 
Image grid + news cards (title, tag, date, excerpt).

---

## PART 2 — Owner CRM `/admin/*`

Shell: sidebar/topbar with sections — Dashboard, Bookings, Live, Customers, Trainers, Payments, Feedback, Events , Store , Marketing ; user menu (logout).

### 2.1 Dashboard `/admin`
Metric grid (8 cards) → revenue bar chart (7d) → Today's schedule → Live activity feed.

### 2.2 Bookings `/admin/bookings`
Filters (status/date/search) + table + BookingDrawer (FRD B2).

### 2.3 Live `/admin/live`
Active sessions cards with LiveTimer + timestamps.

### 2.4 Customers `/admin/customers`
Search + table (name, phone, area, address, notes, joined, bookings count) + customer drawer.

### 2.5 Trainers `/admin/trainers`
Cards (FRD B5) + status controls.

### 2.6 Payments `/admin/payments`
Table: booking, customer, amount, method, status, date; actions mark-paid/reminder/refund.

### 2.7 Feedback `/admin/feedback`
Tabs: Reviews | Complaints. Complaint drawer with status flow + resolution.

### 2.8 Events/Store/Marketing  — per FRD B8/B9/B10.

---

## PART 3 — Trainer app `/trainer/*`

Mobile-first, single column, bottom nav: Jobs | Earnings.
- `/trainer` — stats row; next/current highlighted card; later list; completed list.
- `/trainer/job/[id]` — job header (service, id, date/time, duration), customer block (name, phone, address, area, mode, pain areas, notes), Navigate + Call; stepper (Arrived/Started/Completed/Departed); status-specific action cards (FRD C2).
- `/trainer/earnings` — totals + list.

---

## Shared states (apply to every screen)

- Loading: skeleton cards.
- Empty: friendly illustration + guidance + next-step CTA.
- Error: inline message + retry.
- Offline: cached static shell; mutations disabled with toast.
- Demo-only affordances (Reset demo bar, OTP hints, "See in Owner CRM" links, `?as=` trainer switcher) — **must not exist in production**.
