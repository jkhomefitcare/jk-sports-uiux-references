-- 0025: WhatsApp session completion reports (admin-driven, wa.me click-to-chat).
-- No external API key, no per-message cost. Admin composes a message and the
-- customer is redirected to wa.me with the text pre-filled.

-- Track what was sent, to whom, when, and the message text (audit trail, no duplicates).
CREATE TABLE IF NOT EXISTS whatsapp_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  trainer_name TEXT NOT NULL,
  service_name TEXT NOT NULL,
  session_date TEXT NOT NULL,
  session_time TEXT NOT NULL,
  checklist JSONB NOT NULL DEFAULT '[]'::jsonb,
  trainer_notes TEXT DEFAULT '',
  trainer_rating INTEGER,
  message_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | sent | skipped
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS whatsapp_reports_status_idx ON whatsapp_reports(status);
CREATE INDEX IF NOT EXISTS whatsapp_reports_booking_idx ON whatsapp_reports(booking_id);
CREATE UNIQUE INDEX IF NOT EXISTS whatsapp_reports_booking_unique_idx ON whatsapp_reports(booking_id) WHERE status IN ('pending', 'sent');

-- Admin cadence + default template (stored in app_settings key "whatsapp_report").
-- Cadence: daily | weekly | monthly | custom.
-- Template supports placeholders: {customer_name}, {trainer_name}, {service_name},
-- {session_date}, {session_time}, {checklist}, {trainer_notes}, {trainer_rating}.
