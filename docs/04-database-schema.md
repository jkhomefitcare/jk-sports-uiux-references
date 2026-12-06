# 04 — Database Schema (authoritative)

> Source of truth: the demo's types in `src/lib/data.ts` and `src/lib/store.ts`. Production tables below mirror those types with production-grade concerns (UUID PKs, FKs, checks, indexes).
>
> **Money:** store as INTEGER **paise** (₹1 = 100 paise) in columns named `*_paise`. Display via a single `inr()` formatter.
>
> **IDs:** primary keys are `uuid`; keep human-friendly business IDs (`JK-1001`, `C-101`, `REG-2001`, `ORD-501`, `CMP-01`) as unique indexed columns for display/reference.
>
> **Timestamps:** `timestamptz` (UTC). All API inputs/outputs in ISO-8601; UI renders IST.

## Enum / lookup types

| Name | Values |
|---|---|
| `service_mode` | `home`, `centre`, `hospital` |
| `booking_status` | `new`, `confirmed`, `assigned`, `arrived`, `in_service`, `completed`, `departed`, `cancelled` |
| `booking_source` | `website`, `whatsapp`, `phone` |
| `payment_status` | `pending`, `paid` |
| `payment_method` | `cash`, `upi`, `online`, `none` |
| `therapist_pref` | `any`, `male`, `female` |
| `trainer_status` | derived (available / on_job / off) — not stored; computed |
| `complaint_status` | `new`, `review`, `assigned`, `resolved`, `closed` |
| `order_status` | `new`, `confirmed`, `delivered` |
| `event_type` | `Competition`, `Workshop`, `Fitness Run`, `Challenge` |
| `activity_kind` | `booking`, `assign`, `arrive`, `start`, `complete`, `review`, `complaint`, `payment`, `event`, `message`, `order` |

---

## Table: `services`

Static catalog. Seeded from demo data (fixed).

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `slug` | text unique not null | e.g. `home-massage` |
| `name` | text not null | e.g. "Home Massage" |
| `tagline` | text not null | |
| `emoji` | text not null | |
| `price_paise` | int not null check (>=0) | |
| `duration_min` | int not null | |
| `modes` | `service_mode[]` not null | allowed delivery modes |
| `image_url` | text not null | |
| `description` | text not null | |
| `includes` | text[] not null | |
| `benefits` | text[] not null | |
| `checklist` | text[] not null | trainer checklist items |
| `badge` | text null | e.g. "Most booked" |
| `active` | boolean default true | |

### Seed data (8 services)

| slug | name | price ₹ | min | modes |
|---|---|---|---|---|
| `home-massage` | Home Massage | 899 | 60 | [home] |
| `sports-massage` | Sports Recovery Massage | 1199 | 60 | [home, centre] |
| `physiotherapy` | Physiotherapy Session | 799 | 45 | [home, centre, hospital] |
| `rehab-program` | Rehabilitation Program | 4999 | 60 | [home, centre] |
| `sports-training` | Personal Sports Training | 599 | 60 | [home, centre] |
| `strength-conditioning` | Strength & Conditioning | 699 | 60 | [home, centre] |
| `steam-sauna` | Steam & Sauna | 499 | 30 | [centre] |
| `hospital-care` | Hospital & Elder-Care Visit | 999 | 60 | [hospital, home] |

Full copy for each service → `16-content-copywriting.md` (repeat exactly).

---

## Table: `trainers`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `slug`/`code` | text unique | demo: `t1`..`t10` |
| `name` | text not null | |
| `gender` | text check (m/f) | |
| `role` | text not null | e.g. "Sports Massage Therapist" |
| `specialties` | text[] | |
| `service_slugs` | text[] not null | references `services.slug` |
| `experience_years` | int | |
| `rating` | numeric(2,1) default 0 | avg review rating |
| `review_count` | int default 0 | |
| `languages` | text[] | |
| `area` | text | service area |
| `phone` | text not null | |
| `jobs_done` | int default 0 | |
| `off_duty` | boolean default false | |
| `color` | text | avatar color |
| `bio` | text | |
| `auth_user_id` | uuid null FK → `auth.users` | when trainer login exists |

**Off-duty** is a field (explicit). **on_job** is derived from active bookings (status in arrived/in_service/completed with no departure).

---

## Table: `customers`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `code` | text unique | demo: `C-101` |
| `name` | text not null | |
| `phone_e164` | text unique not null | normalized, e.g. `+919824011001` |
| `area` | text | |
| `address` | text | |
| `notes` | text default '' | |
| `joined_at` | timestamptz default now() | |

Phone normalization: strip non-digits, keep last 10, prefix `+91`.

---

## Table: `bookings`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_no` | text unique not null | `JK-` + seq |
| `service_id` | uuid FK → services not null | |
| `customer_id` | uuid FK → customers null | null until customer resolved |
| `customer_name` | text not null | denormalized snapshot |
| `customer_phone` | text not null | denormalized snapshot |
| `address` | text not null | |
| `area` | text not null | |
| `mode` | `service_mode` not null | |
| `date` | date not null | local (IST) date |
| `time` | time not null | slot start HH:MM |
| `duration_min` | int not null | snapshot from service |
| `price_paise` | int not null | snapshot from service |
| `discount_paise` | int default 0 | |
| `coupon_code` | text null | |
| `therapist_pref` | `therapist_pref` default 'any' | |
| `same_day` | boolean default false | |
| `notes` | text default '' | |
| `pain_areas` | text[] default '{}' | |
| `source` | `booking_source` default 'website' | |
| `status` | `booking_status` default 'new' | |
| `trainer_id` | uuid FK → trainers null | |
| `otp_hash` | text null | bcrypt/argon2 of 4-digit OTP |
| `otp_expires_at` | timestamptz null | |
| `created_at` | timestamptz default now() | |
| `arrived_at` | timestamptz null | |
| `started_at` | timestamptz null | |
| `completed_at` | timestamptz null | |
| `departed_at` | timestamptz null | |
| `report_checklist` | text[] null | delivered items |
| `report_notes` | text null | |
| `payment_status` | `payment_status` default 'pending' | |
| `payment_method` | `payment_method` default 'none' | |
| `payment_razorpay_order_id` | text null | |
| `payment_razorpay_payment_id` | text null | |
| `payment_settled_at` | timestamptz null | |

**Constraints:** `CHECK (discount_paise <= price_paise)`; `CHECK (mode = ANY (service.modes))` enforced in app; unique `(customer_phone, booking_no)` not needed (booking_no unique).

### `booking_timeline` table (audit log)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid FK → bookings not null | |
| `at` | timestamptz default now() | |
| `label` | text not null | e.g. "Confirmed by owner · WhatsApp sent" |
| `actor_role` | text | customer/owner/trainer/system |

### `reviews` table

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `booking_id` | uuid FK → bookings unique not null | one review per booking |
| `rating` | int check (1–5) not null | |
| `punctuality` | int check (1–5) not null | |
| `quality` | int check (1–5) not null | |
| `behaviour` | int check (1–5) not null | |
| `text` | text default '' | |
| `created_at` | timestamptz default now() | |

---

## Table: `complaints`

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `complaint_no` | text unique | `CMP-01` style |
| `booking_id` | uuid FK null | |
| `name` | text not null | |
| `phone` | text not null | |
| `category` | text not null | e.g. Late arrival, Billing, Behaviour… |
| `text` | text not null | |
| `status` | `complaint_status` default 'new' | |
| `assignee` | text null | |
| `resolution` | text null | |
| `created_at` | timestamptz default now() | |

---

## Table: `events` 

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `slug` | text unique | `e1`.. |
| `name` | text not null | |
| `type` | `event_type` not null | |
| `fee_paise` | int not null | |
| `early_bird_paise` | int null | |
| `early_bird_deadline` | date null | |
| `date` | date not null | |
| `deadline` | date not null | registration closes |
| `venue` | text not null | |
| `max_participants` | int not null | |
| `base_registrations` | int default 0 | demo offset |
| `image_url` | text | |
| `description` | text | |
| `categories` | text[] | |
| `highlights` | text[] | |
| `active` | boolean default true | |

### `event_registrations` 

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `reg_no` | text unique | `REG-2001` style |
| `event_id` | uuid FK → events not null | |
| `name` | text not null | |
| `phone` | text not null | |
| `category` | text not null | includes T-shirt size suffix |
| `amount_paise` | int not null | |
| `method` | text | UPI/Card/Netbanking |
| `razorpay_order_id` | text null | |
| `checked_in` | boolean default false | |
| `created_at` | timestamptz default now() | |

---

## Table: `products` 

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `slug` | text unique | `p1`.. |
| `name` | text not null | |
| `category` | text not null | |
| `price_paise` | int not null | |
| `mrp_paise` | int not null | |
| `emoji` | text | |
| `stock` | int default 0 | |
| `tint` | text | bg color |
| `blurb` | text | |
| `active` | boolean default true | |

### `orders` 

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `order_no` | text unique | `ORD-501` style |
| `name` | text not null | |
| `phone` | text not null | |
| `items` | jsonb not null | `[{id, qty}]` |
| `total_paise` | int not null | |
| `payment_method` | text | |
| `status` | `order_status` default 'new' | |
| `created_at` | timestamptz default now() | |

---

## Table: `campaigns` 

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `name` | text not null | |
| `audience` | text not null | segment label |
| `message` | text not null | |
| `count` | int | target |
| `delivered` | int | actual |
| `channel` | text | WhatsApp/SMS/Email |
| `created_at` | timestamptz default now() | |

---

## Table: `activity` (feed, recent 60)

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | |
| `at` | timestamptz default now() | |
| `text` | text not null | |
| `kind` | `activity_kind` not null | |

---

## Table: `coupons`

| Column | Type | Notes |
|---|---|---|
| `code` | text PK | `JK10` |
| `discount_pct` | numeric(5,2) not null | 10.00 |
| `active` | boolean default true | |
| `max_uses` | int null | |
| `used_count` | int default 0 | |

---

## Indexes (recommended)

- `bookings (customer_phone)`, `bookings (status)`, `bookings (date, time)`, `bookings (trainer_id, status)`
- `booking_timeline (booking_id, at)`
- `complaints (status)`, `event_registrations (event_id)`, `orders (status)`
- `customers (phone_e164)` unique

## Migration approach

- Create all tables via committed SQL migrations (`drizzle-kit generate`).
- Seed: services, trainers, coupons, events, products (from `16-content-copywriting.md` + demo data).
- Never hot-patch prod; migrations only via PR.
