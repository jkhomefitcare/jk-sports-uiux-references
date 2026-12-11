# Free WhatsApp setup — JK Home Fitcare

How clients reach you on WhatsApp for free, and what you control from the
admin panel (`/admin/whatsapp`). No WhatsApp API is used: every link opens
a real chat in the client's own WhatsApp (`wa.me`), which you reply to from
the WhatsApp Business App on your phone.

## Part 1 — On your phone (one-time, ~30 min, do this yourself)

You need a **dedicated business number** (a second SIM/eSIM works — not your
personal number, so chats, backups and broadcasts stay separate).

1. Install **WhatsApp Business** (free) and verify the business number with the OTP.
2. **Business profile** (Settings → Business profile): logo, business name
   “JK Home Fitcare”, address (Plot 42, Sector 5, Rourkela…), hours 7 AM–8 PM,
   email, website.
3. **Catalog** (Settings → Business tools → Catalog): add all 8 services with a
   photo, name and price. Clients can browse these inside the chat.
4. **Labels** (long-press a chat → label): create `New Lead`, `Booked`,
   `Completed`, `Physio`, `Massage`, `Training`, `Inactive`.
5. **Greeting message** (Business tools → Greeting message): ON —
   “Hi! Welcome to JK Home Fitcare. Tell us the service and your area, or tap Book to open our website.”
6. **Away message**: ON outside hours — “We’re closed right now (7 AM–8 PM). We’ll reply first thing in the morning.”
7. **Quick replies** (Business tools → Quick replies): add shortcuts
   `/price`, `/book`, `/address`, `/hours` using the texts from
   `/admin/whatsapp → Message templates` (the panel versions are your master
   copies — keep phone and panel in sync when you edit them).
8. Ask completed-session clients to **save your number** (“Save our number for
   reminders and offers”) — broadcast lists in the Business App only reach
   contacts who have saved you.

## Part 2 — Admin panel (`/admin/whatsapp`)

Everything below is editable without code changes:

- **Settings & stats** — the WhatsApp number, on/off switch for the floating
  button, the default pre-filled message, and a custom pre-filled message per
  service. Click statistics per link source (floating, footer, service-…, QRs).
- **Message templates** — reusable texts (price list, booking steps, address,
  reminder, feedback…). **Copy** a text straight into the Business App, or
  **Open in WhatsApp** to send it immediately.
- **Broadcast lists** — customers who ticked *“Send my booking updates and
  offers on WhatsApp”* on the booking form, segmented by last booked service
  or inactivity. Export CSV chunks (max 256 per list = Business App limit),
  copy the campaign message, send from the phone, then **log the campaign**
  here so the same segment isn’t spammed. Audience counts update automatically
  as new bookings opt in.
- **Links & QR codes** — tracked links (each click counted) and downloadable
  QR codes for the centre counter, packaging and pamphlets. Use a different
  source name per placement (e.g. `store-counter`) to tell clicks apart.

Tracked links (`/api/wa/<source>`) record the click, then redirect to
`wa.me/<your number>?text=<your message>`. Turning WhatsApp **off** in
Settings hides the floating button and stops tracked links (410).

## Rules that keep the number safe

- Only broadcast to **opted-in** customers (booking-form checkbox). Asking
  once, honestly, beats buying lists.
- End every offer broadcast with **“Reply STOP to opt out”**, and untick the
  customer’s opt-in in `/admin/customers` when they do.
- One marketing broadcast per segment per month is plenty — too frequent
  sends get numbers restricted.
- Never use unofficial “bulk sender” tools on this number; they get it banned.

## Later upgrade path (optional, paid per message)

The official WhatsApp Cloud API can plug into this same admin module later:
templates already exist as texts, segments and campaign logging are already
in place. That upgrade adds automatic confirmations/reminders sent from the
panel — until then, sending happens in the free Business App.
