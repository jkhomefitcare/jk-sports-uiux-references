-- =============================================================================
-- JK Sports & Wellness — Initial schema migration
-- Source of truth: docs/04-database-schema.md
-- Dialect: PostgreSQL (Supabase). Run once on a fresh database.
-- NOTE: `auth.users` FK assumes Supabase Auth. If using another PG host,
--       create the auth schema/users table first or drop those FKs.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Sequences (human-friendly business IDs)
-- ---------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS booking_seq START WITH 1001;
CREATE SEQUENCE IF NOT EXISTS customer_seq START WITH 101;
CREATE SEQUENCE IF NOT EXISTS registration_seq START WITH 2001;
CREATE SEQUENCE IF NOT EXISTS order_seq START WITH 501;
CREATE SEQUENCE IF NOT EXISTS complaint_seq START WITH 1;

-- ---------------------------------------------------------------------------
-- 2. Enum types
-- ---------------------------------------------------------------------------
CREATE TYPE service_mode AS ENUM ('home', 'centre', 'hospital');
CREATE TYPE booking_status AS ENUM ('new', 'confirmed', 'assigned', 'arrived', 'in_service', 'completed', 'departed', 'cancelled');
CREATE TYPE booking_source AS ENUM ('website', 'whatsapp', 'phone');
CREATE TYPE payment_status AS ENUM ('pending', 'paid');
CREATE TYPE payment_method AS ENUM ('cash', 'upi', 'online', 'none');
CREATE TYPE therapist_pref AS ENUM ('any', 'male', 'female');
CREATE TYPE complaint_status AS ENUM ('new', 'review', 'assigned', 'resolved', 'closed');
CREATE TYPE order_status AS ENUM ('new', 'confirmed', 'delivered');
CREATE TYPE event_type AS ENUM ('Competition', 'Workshop', 'Fitness Run', 'Challenge');
CREATE TYPE activity_kind AS ENUM ('booking', 'assign', 'arrive', 'start', 'complete', 'review', 'complaint', 'payment', 'event', 'message', 'order');

-- ---------------------------------------------------------------------------
-- 3. services (catalog)
-- ---------------------------------------------------------------------------
CREATE TABLE services (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  tagline      text NOT NULL,
  emoji        text NOT NULL,
  price_paise  integer NOT NULL CHECK (price_paise >= 0),
  duration_min  integer NOT NULL,
  modes        service_mode[] NOT NULL,
  image_url    text NOT NULL,
  description  text NOT NULL,
  includes     text[] NOT NULL,
  benefits     text[] NOT NULL,
  checklist    text[] NOT NULL,
  badge        text,
  active       boolean NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------------
-- 4. trainers
-- ---------------------------------------------------------------------------
CREATE TABLE trainers (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code          text NOT NULL UNIQUE,
  name          text NOT NULL,
  gender        text NOT NULL CHECK (gender IN ('m', 'f')),
  role          text NOT NULL,
  specialties   text[] NOT NULL DEFAULT '{}',
  service_slugs text[] NOT NULL DEFAULT '{}',
  experience_years integer NOT NULL DEFAULT 0,
  rating        numeric(2,1) NOT NULL DEFAULT 0,
  review_count  integer NOT NULL DEFAULT 0,
  languages     text[] NOT NULL DEFAULT '{}',
  area          text,
  phone         text NOT NULL,
  jobs_done     integer NOT NULL DEFAULT 0,
  off_duty     boolean NOT NULL DEFAULT false,
  color         text,
  bio           text,
  auth_user_id  uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE INDEX idx_trainers_off_duty ON trainers (off_duty);

-- ---------------------------------------------------------------------------
-- 5. customers
-- ---------------------------------------------------------------------------
CREATE TABLE customers (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code      text NOT NULL UNIQUE DEFAULT ('C-' || nextval('customer_seq')),
  name      text NOT NULL,
  phone_e164 text NOT NULL UNIQUE,
  area      text,
  address   text,
  notes     text NOT NULL DEFAULT '',
  joined_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 6. bookings
-- ---------------------------------------------------------------------------
CREATE TABLE bookings (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_no               text NOT NULL UNIQUE DEFAULT ('JK-' || nextval('booking_seq')),
  service_id               uuid NOT NULL REFERENCES services(id),
  customer_id              uuid REFERENCES customers(id) ON DELETE SET NULL,
  customer_name            text NOT NULL,
  customer_phone           text NOT NULL,
  address                  text NOT NULL,
  area                     text NOT NULL,
  mode                     service_mode NOT NULL,
  date                     date NOT NULL,
  "time"                  time NOT NULL,
  duration_min             integer NOT NULL,
  price_paise             integer NOT NULL CHECK (price_paise >= 0),
  discount_paise          integer NOT NULL DEFAULT 0,
  coupon_code              text,
  therapist_pref          therapist_pref NOT NULL DEFAULT 'any',
  same_day                 boolean NOT NULL DEFAULT false,
  notes                    text NOT NULL DEFAULT '',
  pain_areas               text[] NOT NULL DEFAULT '{}',
  source                   booking_source NOT NULL DEFAULT 'website',
  status                   booking_status NOT NULL DEFAULT 'new',
  trainer_id               uuid REFERENCES trainers(id) ON DELETE SET NULL,
  otp_hash                 text,
  otp_expires_at           timestamptz,
  created_at               timestamptz NOT NULL DEFAULT now(),
  arrived_at               timestamptz,
  started_at               timestamptz,
  completed_at             timestamptz,
  departed_at              timestamptz,
  report_checklist          text[],
  report_notes             text,
  payment_status           payment_status NOT NULL DEFAULT 'pending',
  payment_method           payment_method NOT NULL DEFAULT 'none',
  payment_razorpay_order_id text,
  payment_razorpay_payment_id text,
  payment_settled_at       timestamptz,
  CONSTRAINT chk_discount_le_price CHECK (discount_paise <= price_paise),
  CONSTRAINT chk_mode_in_service CHECK (mode = ANY (
    (SELECT modes FROM services WHERE services.id = bookings.service_id)
  ))
);
CREATE INDEX idx_bookings_phone ON bookings (customer_phone);
CREATE INDEX idx_bookings_status ON bookings (status);
CREATE INDEX idx_bookings_date_time ON bookings (date, "time");
CREATE INDEX idx_bookings_trainer_status ON bookings (trainer_id, status);
CREATE INDEX idx_bookings_service ON bookings (service_id);

-- ---------------------------------------------------------------------------
-- 7. booking_timeline (audit log)
-- ---------------------------------------------------------------------------
CREATE TABLE booking_timeline (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  at         timestamptz NOT NULL DEFAULT now(),
  label      text NOT NULL,
  actor_role text
);
CREATE INDEX idx_timeline_booking ON booking_timeline (booking_id, at);

-- ---------------------------------------------------------------------------
-- 8. reviews (one per booking)
-- ---------------------------------------------------------------------------
CREATE TABLE reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id  uuid NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  rating      integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  punctuality integer NOT NULL CHECK (punctuality BETWEEN 1 AND 5),
  quality     integer NOT NULL CHECK (quality BETWEEN 1 AND 5),
  behaviour   integer NOT NULL CHECK (behaviour BETWEEN 1 AND 5),
  text        text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 9. complaints
-- ---------------------------------------------------------------------------
CREATE TABLE complaints (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_no text NOT NULL UNIQUE DEFAULT ('CMP-' || lpad(nextval('complaint_seq')::text, 2, '0')),
  booking_id   uuid REFERENCES bookings(id) ON DELETE SET NULL,
  name         text NOT NULL,
  phone        text NOT NULL,
  category     text NOT NULL,
  text         text NOT NULL,
  status       complaint_status NOT NULL DEFAULT 'new',
  assignee     text,
  resolution   text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_complaints_status ON complaints (status);

-- ---------------------------------------------------------------------------
-- 10. events
-- ---------------------------------------------------------------------------
CREATE TABLE events (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug                 text NOT NULL UNIQUE,
  name                 text NOT NULL,
  type                 event_type NOT NULL,
  fee_paise           integer NOT NULL CHECK (fee_paise >= 0),
  early_bird_paise    integer,
  early_bird_deadline date,
  date                 date NOT NULL,
  deadline             date NOT NULL,
  venue                text NOT NULL,
  max_participants     integer NOT NULL CHECK (max_participants > 0),
  base_registrations   integer NOT NULL DEFAULT 0,
  image_url            text,
  description          text,
  categories           text[] NOT NULL DEFAULT '{}',
  highlights           text[] NOT NULL DEFAULT '{}',
  active               boolean NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------------
-- 11. event_registrations
-- ---------------------------------------------------------------------------
CREATE TABLE event_registrations (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reg_no               text NOT NULL UNIQUE DEFAULT ('REG-' || nextval('registration_seq')),
  event_id             uuid NOT NULL REFERENCES events(id),
  name                 text NOT NULL,
  phone                text NOT NULL,
  category             text NOT NULL,
  amount_paise        integer NOT NULL,
  method               text,
  razororpay_order_id  text,
  checked_in           boolean NOT NULL DEFAULT false,
  created_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_registrations_event ON event_registrations (event_id);

-- ---------------------------------------------------------------------------
-- 12. products
-- ---------------------------------------------------------------------------
CREATE TABLE products (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  category     text NOT NULL,
  price_paise integer NOT NULL CHECK (price_paise >= 0),
  mrp_paise  integer NOT NULL CHECK (mrp_paise >= price_paise),
  emoji        text,
  stock        integer NOT NULL DEFAULT 0,
  tint         text,
  blurb        text,
  active       boolean NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------------
-- 13. orders
-- ---------------------------------------------------------------------------
CREATE TABLE orders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no      text NOT NULL UNIQUE DEFAULT ('ORD-' || nextval('order_seq')),
  name          text NOT NULL,
  phone         text NOT NULL,
  items         jsonb NOT NULL,
  total_paise  integer NOT NULL,
  payment_method text,
  status        order_status NOT NULL DEFAULT 'new',
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_status ON orders (status);

-- ---------------------------------------------------------------------------
-- 14. campaigns
-- ---------------------------------------------------------------------------
CREATE TABLE campaigns (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name      text NOT NULL,
  audience  text NOT NULL,
  message   text NOT NULL,
  count     integer,
  delivered integer,
  channel   text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- 15. activity (recent feed)
-- ---------------------------------------------------------------------------
CREATE TABLE activity (
  id   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  at   timestamptz NOT NULL DEFAULT now(),
  text text NOT NULL,
  kind activity_kind NOT NULL
);
CREATE INDEX idx_activity_at ON activity (at DESC);

-- ---------------------------------------------------------------------------
-- 16. coupons
-- ---------------------------------------------------------------------------
CREATE TABLE coupons (
  code          text PRIMARY KEY,
  discount_pct  numeric(5,2) NOT NULL CHECK (discount_pct > 0 AND discount_pct <= 100),
  active        boolean NOT NULL DEFAULT true,
  max_uses      integer,
  used_count    integer NOT NULL DEFAULT 0
);

-- =============================================================================
-- SEED DATA
-- =============================================================================

-- Services (exact copy per docs/16-content-copywriting.md; images PLACEHOLDER)
INSERT INTO services (slug, name, tagline, emoji, price_paise, duration_min, modes, image_url, description, includes, benefits, checklist, badge) VALUES
('home-massage', 'Home Massage', 'Swedish & deep-tissue relaxation at your doorstep', '🌿', 89900, 60, ARRAY['home'], '/images/services/home-massage.jpg',
 'A certified therapist visits your home with a portable massage setup, premium oils and fresh linen. Choose Swedish, deep-tissue or aromatherapy — we tailor pressure to you.',
 ARRAY['Certified therapist at your door', 'Premium oils & fresh linen', 'Swedish / deep-tissue / aroma', 'Post-session stretch & hydration tips'],
 ARRAY['Relieves stress & muscle tension', 'Improves sleep quality', 'Boosts circulation'],
 ARRAY['Neck & shoulders', 'Back & spine', 'Legs & feet', 'Full-body routine', 'Aromatherapy oil used'],
 'Most booked'),
('sports-massage', 'Sports Recovery Massage', 'Targeted recovery for athletes & weekend warriors', '🏃', 119900, 60, ARRAY['home','centre'], '/images/services/sports-massage.jpg',
 'Deep tissue, trigger-point and stretching work to speed up recovery after matches, training blocks and competitions. Delivered by sports-certified therapists.',
 ARRAY['Trigger-point release', 'Assisted stretching', 'Pre / post-event protocols', 'Recovery plan notes'],
 ARRAY['Faster muscle recovery', 'Reduced soreness', 'Injury-risk screening'],
 ARRAY['Calves & hamstrings', 'Quads & hips', 'Lower back', 'Shoulders & arms', 'Assisted stretching'],
 NULL),
('physiotherapy', 'Physiotherapy Session', 'One-to-one physio at home, hospital or our centre', '🩺', 79900, 45, ARRAY['home','centre','hospital'], '/images/services/physiotherapy.jpg',
 'Assessment, manual therapy and guided exercises from trained physiotherapists for back pain, joint stiffness, post-surgery mobility and sports injuries.',
 ARRAY['Initial assessment', 'Manual therapy', 'Guided exercise plan', 'Progress notes shared with you'],
 ARRAY['Pain relief', 'Better mobility', 'Safer return to activity'],
 ARRAY['Assessment done', 'Manual therapy', 'Exercise programme', 'Home-care advice given', 'Pain score recorded'],
 NULL),
('rehab-program', 'Rehabilitation Program', '4-week structured recovery · 12 sessions', '💪', 499900, 60, ARRAY['home','centre'], '/images/services/rehab-program.jpg',
 'A complete multi-week plan: initial assessment, 3 sessions every week, weekly progress check-ins and a personalised home-exercise routine. Best for post-injury and post-surgery recovery.',
 ARRAY['12 supervised sessions', 'Weekly progress check-in', 'Personal home-exercise plan', 'Dedicated care-team trainer'],
 ARRAY['Structured recovery', 'Measured progress', 'One trainer throughout'],
 ARRAY['Assessment / re-assessment', 'Strength work', 'Mobility work', 'Home-plan reviewed', 'Pain score recorded'],
 'Programme'),
('sports-training', 'Personal Sports Training', 'Cricket, football, athletics & fitness coaching', '🏏', 59900, 60, ARRAY['home','centre'], '/images/services/sports-training.jpg',
 'One-on-one coaching with a certified trainer — skills, conditioning and fitness plans designed for your sport and your goals. Kids, teens and adults welcome.',
 ARRAY['Skill & drill coaching', 'Fitness assessment', 'Personal plan', 'Progress tracking'],
 ARRAY['Skill improvement', 'Better stamina', 'Injury prevention'],
 ARRAY['Warm-up', 'Skill drills', 'Conditioning', 'Cool-down', 'Plan updated'],
 NULL),
('strength-conditioning', 'Strength & Conditioning', 'Build strength with a trainer who comes to you', '🏋️', 69900, 60, ARRAY['home','centre'], '/images/services/strength-conditioning.jpg',
 'Progressive strength programmes using minimal equipment — we bring bands, dumbbells and mats to your home, or train at our Rourkela centre.',
 ARRAY['Programme design', 'Equipment provided', 'Form correction', 'Monthly body check'],
 ARRAY['Lean muscle & strength', 'Posture improvement', 'Sustainable habits'],
 ARRAY['Warm-up', 'Main lifts', 'Accessory work', 'Mobility', 'Next-session plan'],
 NULL),
('steam-sauna', 'Steam & Sauna', 'Detox, relax & recover at our Rourkela centre', '♨️', 49900, 30, ARRAY['centre'], '/images/services/steam-sauna.jpg',
 'Private steam and sauna cabins at the JK centre. Perfect post-workout or as a relaxing add-on to a massage session. Towels and refreshments included.',
 ARRAY['Private cabin', 'Towels & amenities', 'Herbal tea', 'Attendant on call'],
 ARRAY['Muscle relaxation', 'Skin cleansing', 'Stress relief'],
 ARRAY['Cabin prepared', 'Safety briefing', 'Session monitored', 'Hydration provided'],
 NULL),
('hospital-care', 'Hospital & Elder-Care Visit', 'Gentle therapy for patients & seniors, wherever they are', '🏥', 99900, 60, ARRAY['hospital','home'], '/images/services/hospital-care.jpg',
 'Trained therapists visit hospitals, nursing homes or family homes for gentle mobility work, bed-side physiotherapy and relaxation therapy for elders.',
 ARRAY['Gentle mobility therapy', 'Bed-side physiotherapy', 'Caregiver guidance', 'Report to family'],
 ARRAY['Maintains mobility', 'Comfort & dignity', 'Peace of mind for family'],
 ARRAY['Vitals noted', 'Mobility therapy', 'Comfort therapy', 'Caregiver briefed', 'Report shared'],
 NULL);

-- Trainers (demo catalog)
INSERT INTO trainers (code, name, gender, role, specialties, service_slugs, experience_years, rating, review_count, languages, area, phone, jobs_done, off_duty, color, bio) VALUES
('t1', 'Arun Kumar', 'm', 'Sports Massage Therapist', ARRAY['Sports massage','Deep tissue'], ARRAY['home-massage','sports-massage','steam-sauna'], 6, 4.9, 214, ARRAY['English','Hindi','Odia'], 'Sector 5', '+91 98765 43201', 412, false, '#648761', 'Certified sports massage therapist, ex state-level athlete trainer.'),
('t2', 'Priya Das', 'f', 'Physiotherapist (BPT)', ARRAY['Back pain','Post-surgery rehab'], ARRAY['physiotherapy','rehab-program','hospital-care'], 8, 4.9, 189, ARRAY['English','Odia'], 'Civil Township', '+91 98765 43202', 366, false, '#c97b5a', 'BPT with 8 years in orthopaedic and neuro rehabilitation.'),
('t3', 'Rakesh Nayak', 'm', 'Sports Trainer', ARRAY['Cricket','Athletics'], ARRAY['sports-training','strength-conditioning','sports-massage'], 7, 4.7, 143, ARRAY['Hindi','Odia'], 'Udit Nagar', '+91 98765 43203', 298, false, '#4e6c4d', 'NIS-certified coach, trains school and district level players.'),
('t4', 'Sunita Mohanty', 'f', 'Wellness Therapist', ARRAY['Swedish massage','Aromatherapy'], ARRAY['home-massage','steam-sauna'], 5, 4.8, 176, ARRAY['English','Hindi','Odia'], 'Sector 7', '+91 98765 43204', 331, false, '#a6788f', 'Spa-trained therapist specialising in relaxation and women''s wellness.'),
('t5', 'Deepak Sahu', 'm', 'Strength Coach', ARRAY['Strength','Weight management'], ARRAY['strength-conditioning','sports-training'], 4, 4.6, 98, ARRAY['Hindi','Odia'], 'Chhend Colony', '+91 98765 43205', 187, false, '#6c7ea8', 'Certified strength & conditioning coach focused on beginner-friendly programmes.'),
('t6', 'Manoj Panda', 'm', 'Physiotherapist (MPT)', ARRAY['Sports injuries','Joint pain'], ARRAY['physiotherapy','rehab-program','sports-massage'], 9, 4.8, 207, ARRAY['English','Odia'], 'Basanti Colony', '+91 98765 43206', 401, false, '#8a7a4e', 'MPT (Sports) — worked with district football and hockey teams.'),
('t7', 'Ritu Behera', 'f', 'Elder-Care Therapist', ARRAY['Elder care','Bed-side physio'], ARRAY['hospital-care','physiotherapy','home-massage'], 6, 4.9, 121, ARRAY['English','Hindi','Odia'], 'Koel Nagar', '+91 98765 43207', 244, false, '#b0725e', 'Compassionate caregiver therapist, trained in geriatric rehabilitation.'),
('t8', 'Sourav Mishra', 'm', 'Athletics Coach', ARRAY['Running','Football'], ARRAY['sports-training','strength-conditioning'], 5, 4.7, 86, ARRAY['Hindi','English'], 'Fertilizer Township', '+91 98765 43208', 156, false, '#5f8f8a', 'Former district-level footballer turned fitness coach.'),
('t9', 'Anita Kerketta', 'f', 'Massage Therapist', ARRAY['Deep tissue','Prenatal care'], ARRAY['home-massage','steam-sauna','hospital-care'], 7, 4.8, 133, ARRAY['Hindi','Odia'], 'Panposh', '+91 98765 43209', 276, true, '#9a6b9a', 'Experienced therapist known for gentle, effective deep-tissue work.'),
('t10', 'Bikash Oram', 'm', 'Rehab Assistant', ARRAY['Mobility','Stretching'], ARRAY['rehab-program','physiotherapy','sports-massage'], 3, 4.5, 54, ARRAY['Hindi','Odia'], 'Bisra Road', '+91 98765 43210', 98, false, '#7a8f5e', 'Rehab assistant supporting multi-week recovery programmes.');

-- Coupons
INSERT INTO coupons (code, discount_pct, active, max_uses) VALUES ('JK10', 10.00, true, NULL);

-- Events
INSERT INTO events (slug, name, type, fee_paise, early_bird_paise, early_bird_deadline, date, deadline, venue, max_participants, base_registrations, image_url, description, categories, highlights, active) VALUES
('e1', 'Rourkela Fitness Challenge 2026', 'Challenge', 29900, 24900, DATE '2026-12-05', DATE '2026-12-20', DATE '2026-12-15', 'Biju Patnaik Stadium, Rourkela', 100, 54, '/images/events/fitness-challenge.jpg',
 'A one-day multi-station fitness challenge — strength, stamina and agility. Individual and team categories, medals for top three and certificates for every finisher.',
 ARRAY['Men (18–35)','Women (18–35)','Masters (35+)','Team of 3'],
 ARRAY['Digital certificate for all','Free recovery massage booth','Medals & trophies','T-shirt included'], true),
('e2', 'Rourkela 5K Wellness Run', 'Fitness Run', 19900, NULL, NULL, DATE '2027-01-10', DATE '2027-01-05', 'Hockey Stadium Loop, Rourkela', 300, 118, '/images/events/5k-run.jpg',
 'A friendly 5K community run for all fitness levels with timed results, post-run stretch zone and a JK physiotherapist on-site.',
 ARRAY['5K Run','5K Walk','Kids 1.5K'],
 ARRAY['Timing chip','Hydration points','Finisher medal','On-site physio'], true),
('e3', 'Sports Injury Prevention Workshop', 'Workshop', 49900, NULL, NULL, DATE '2026-12-06', DATE '2026-12-03', 'JK Centre, Rourkela', 40, 29, '/images/events/injury-workshop.jpg',
 'A hands-on workshop for athletes, parents and coaches — warm-up science, taping basics, early injury signs and return-to-play guidance with our physiotherapists.',
 ARRAY['Athlete','Coach','Parent'],
 ARRAY['Hands-on practice','Take-home guide','Certificate','Q&A with physios'], true),
('e4', 'Back-Pain Rehab Workshop', 'Workshop', 34900, NULL, NULL, DATE '2026-12-13', DATE '2026-12-10', 'JK Centre, Rourkela', 30, 12, '/images/events/backpain-workshop.jpg',
 'Desk-job back pain? Learn posture fixes, mobility drills and a daily 10-minute routine taught by our physio team.',
 ARRAY['Beginner','Office-goer'],
 ARRAY['Personal posture check','10-minute daily routine','Printed plan','Free 15-min consult'], true);

-- Products
INSERT INTO products (slug, name, category, price_paise, mrp_paise, emoji, stock, tint, blurb, active) VALUES
('p1', 'Premium Yoga Mat 6mm', 'Fitness', 79900, 109900, '🧘', 24, '#e4ebe0', 'Non-slip, eco-friendly TPE', true),
('p2', 'Resistance Bands Set (5)', 'Fitness', 59900, 79900, '🪢', 40, '#f6e4da', 'Five resistance levels', true),
('p3', 'Adjustable Dumbbells 20kg', 'Strength', 249900, 319900, '🏋️', 11, '#e9e4f0', 'Quick-lock plates', true),
('p4', 'Foam Roller – Deep Tissue', 'Recovery', 69900, 89900, '🧱', 30, '#e4eef0', 'Textured recovery roller', true),
('p5', 'Massage Gun Pro', 'Recovery', 329900, 449900, '🔫', 8, '#f0ece0', '6 heads · 30 speeds', true),
('p6', 'Kashmir Willow Cricket Bat', 'Sports', 189900, 240000, '🏏', 9, '#f6ead4', 'Grade-1 willow', true),
('p7', 'Match Football – Size 5', 'Sports', 89900, 120000, '⚽', 18, '#e4ebe0', 'Hand-stitched, match grade', true),
('p8', 'Knee Support Brace', 'Rehab', 54900, 79900, '🦵', 22, '#f6e4da', 'Breathable compression', true);

COMMIT;
