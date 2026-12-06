# JK Sports & Wellness — DESIGN.md

## Purpose

Use this file as the single visual and interaction reference for the JK Sports & Wellness production platform. It adapts selected patterns from wellness, scheduling, marketplace, operations, payments, and commerce design systems into one consistent product language.

This is a project-specific system for:

1. The customer website: discover services, book sessions, pay, track bookings, review, register for events, and buy equipment.
2. The owner CRM: confirm bookings, assign trainers, monitor sessions, manage payments, customers, complaints, events, orders, and campaigns.
3. The trainer app: view assigned work, verify arrival with OTP, run a timed session, submit a report, collect payment, and see earnings.

Do not copy any referenced brand literally. Borrow interaction patterns, then apply the JK Sports & Wellness tokens below.

## Product character

JK Sports & Wellness should feel **calm, capable, local, and trustworthy**. It is not a luxury spa, a hospital portal, or a generic fitness marketplace. The interface should make a customer feel safe inviting a verified professional into a home or hospital, while helping the owner and trainer move quickly through operational tasks.

The core message is:

> Wellness that comes to you. Verified professionals, transparent prices, OTP-secured visits.

The experience should communicate four things before decoration:

- A real human confirms and assigns each booking.
- Professionals are verified and ID-checked.
- The price is visible before the customer commits.
- Arrival and completion are protected by OTP verification.

## Reference stack and what to borrow

### Primary reference: Oura

Borrow the warm-paper wellness mood, editorial photography, calm composition, and restrained earth palette. Use this for the public website, service storytelling, care-team profiles, testimonials, and post-session check-ins.

Do not copy Oura's premium wearable positioning or make the interface overly editorial. JK needs clearer booking actions and more practical local-service information.

Source: https://getdesign.md/oura/design-md

### Booking reference: Cal.com

Borrow the calendar-first structure, clean neutral surfaces, strong scheduling hierarchy, generous but practical spacing, and simple primary actions. Use this for service selection, date/time selection, locality selection, booking confirmation, and owner scheduling views.

Source: https://getdesign.md/cal/design-md

### Marketplace reference: Airbnb

Borrow photography-led service cards, clear metadata, ratings, filters, favorites, and a single-accent action hierarchy. Adapt property-card patterns into therapist, physiotherapist, trainer, and service cards.

Do not use a travel-style search bar or make the booking flow feel like a vacation rental. The primary customer question is: “Can the right verified professional come to me at the right time?”

Source: https://getdesign.md/airbnb/design-md

### Operations reference: Linear

Borrow dense but quiet operational layouts, compact navigation, surface hierarchy, status badges, keyboard-friendly tables, filters, and clear focus states. Use this for the owner CRM and trainer job list.

Do not use Linear's dark-first visual identity. JK's CRM should remain light, high-contrast, and readable on low-quality office displays and mobile screens.

Source: https://getdesign.md/linear.app/design-md

### Payment and commerce references: Stripe and Shopify

Borrow Stripe's clarity for money, tabular numerals, checkout confidence, confirmation states, and payment status. Borrow Shopify's separation between marketing storytelling and transactional commerce, but use a lighter, more local-friendly visual system.

Sources:

- https://getdesign.md/stripe/design-md
- https://getdesign.md/shopify/design-md

## Non-negotiable design decisions

- Use **warm cream as the brand canvas**, not pure white everywhere.
- Use **deep forest ink** for trust and readability.
- Use **sage green as the primary action color**.
- Use **terracotta only for human warmth and selected highlights**, never for every CTA.
- Use **blue only for links, payment-provider states, or informational trust details**.
- Keep public booking actions obvious and repeated at appropriate points.
- Keep CRM surfaces more compact than the public website.
- Keep trainer workflows one-handed, task-first, and usable outdoors.
- Never hide price, service duration, visit location, OTP status, or booking state.
- Never use decorative gradients behind critical text or form controls.

## Color tokens

```yaml
colors:
  canvas: "#F7F4EE"             # warm cream page background
  surface: "#FFFFFF"             # cards, sheets, forms
  surface-soft: "#EEF3EC"        # pale sage panels
  surface-warm: "#F2E6D8"        # warm service and testimonial sections
  surface-strong: "#E2EBE1"      # selected filters and highlighted panels

  ink: "#19352F"                 # primary text, headings, navigation
  ink-secondary: "#38534C"       # supporting text
  ink-muted: "#6F7E78"           # captions, metadata, helper text
  ink-disabled: "#AAB6B0"

  primary: "#2F7563"             # primary CTA, confirmed state, active controls
  primary-hover: "#245D50"
  primary-soft: "#DCEBE4"
  on-primary: "#FFFFFF"

  terracotta: "#C96F52"          # human warmth, selected editorial accents
  terracotta-soft: "#F3DDD3"
  mustard: "#C59B42"             # workshops, events, attention highlights
  sky: "#3978A8"                 # informational links and payment-provider info

  success: "#2F7563"
  warning: "#B7791F"
  error: "#B84A42"
  info: "#3978A8"

  border: "#DCE3DD"
  border-strong: "#B9C8BF"
  focus-ring: "#3978A8"
  scrim: "rgba(25, 53, 47, 0.45)"
```

Color rules:

- Use `primary` for the main action in a section. Do not place multiple competing filled CTAs beside one another.
- Use `terracotta` for warmth, testimonials, human stories, and occasional promotional emphasis.
- Use `mustard` for event and workshop labels, not for success states.
- Use semantic colors consistently. Green means completed or confirmed; amber means attention needed; red means blocked, failed, or unsafe.
- Text must remain readable against every surface. Do not place muted text on `surface-warm` without checking contrast.

## Typography

Use an open-source pairing that is easy to ship in India and on mobile:

```css
font-family: "DM Sans", "Inter", system-ui, sans-serif;
font-family-display: "Fraunces", Georgia, serif;
```

Use the serif only for public-facing emotional moments: the homepage headline, selected service-story headings, and testimonial pull quotes. Use the sans family for all booking, price, CRM, trainer, and form UI.

```yaml
typography:
  display-xl: "48px / 1.05 / 600"
  display-lg: "36px / 1.1 / 600"
  display-md: "28px / 1.15 / 600"
  heading-lg: "24px / 1.2 / 650"
  heading-md: "20px / 1.25 / 650"
  heading-sm: "17px / 1.3 / 650"
  body-lg: "18px / 1.5 / 400"
  body-md: "16px / 1.5 / 400"
  body-sm: "14px / 1.45 / 400"
  caption: "12px / 1.35 / 600"
  button: "15px / 1 / 650"
  numeric: "14px / 1.2 / 600, tabular-nums"
```

Typography rules:

- Use sentence case. Avoid all-caps navigation and long labels.
- Use tabular numerals for prices, durations, trainer earnings, order totals, and dashboard metrics.
- Keep customer-facing headlines warm and plain: “Book care that comes to you,” not “Unlock your peak performance.”
- Keep operational labels short: “Awaiting confirmation,” “Trainer assigned,” “OTP verified,” “Payment pending.”

## Layout and spacing

Use a 4px base grid.

```yaml
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 72px

layout:
  public-max-width: 1200px
  app-max-width: 1440px
  mobile-gutter: 16px
  desktop-gutter: 32px
```

Public pages should breathe, but service cards must remain scannable. CRM pages should prioritize information density over large decorative whitespace. Trainer screens should use one primary task per viewport wherever possible.

## Shape, borders, and elevation

```yaml
rounded:
  sm: 8px
  md: 12px
  lg: 18px
  xl: 24px
  pill: 9999px

shadow:
  card: "0 1px 2px rgba(25,53,47,0.05), 0 8px 24px rgba(25,53,47,0.06)"
  sheet: "0 14px 42px rgba(25,53,47,0.16)"
```

Use soft corners, but do not make every control a pill. Use pills for filters, statuses, OTP states, and compact tags. Use 12–18px corners for cards and forms. Prefer borders and surface changes over heavy shadows in the CRM.

## Core components

### Primary button

- Background: `primary`
- Text: `on-primary`
- Radius: `md`
- Height: 44px minimum; 48px for the main mobile booking CTA
- Label examples: “Book a session”, “Confirm booking”, “Assign trainer”, “Start visit”
- Include a loading state and prevent duplicate submissions.

### Secondary button

- White or transparent background
- `primary` text
- 1px `border-strong` border
- Use for “View details”, “Reschedule”, “Add to cart”, and “Message on WhatsApp”.

### Service card

A service card should contain:

1. Image or calm illustration.
2. Service name.
3. One-line outcome or use case.
4. Duration and starting price.
5. Service location chips: Home, Hospital, JK Centre.
6. Verification or suitability note when relevant.
7. One clear action.

Do not show more than two actions on the card.

### Professional card

Show the person's face only with consent and an appropriate professional image. Include name, role, verification status, experience, languages if known, rating, and next available slot. Never imply medical qualifications that have not been verified.

### Booking stepper

Use five visible steps:

1. Service
2. Place
3. Time
4. Details
5. Confirm

On mobile, show the current step and a compact progress indicator. Preserve entered data when moving backwards. Allow phone-only booking without forcing account creation.

### Price summary

Always show:

- Service price
- Any travel or location fee
- Discount, if applicable
- Total in INR
- Payment method or “Pay after service” option

Use `numeric` typography. Never hide the total behind a tooltip or collapsed accordion on the final confirmation screen.

### Status badge

Use short labels and semantic color:

- `Request received` — neutral
- `Awaiting confirmation` — mustard
- `Confirmed` — sage/green
- `Trainer assigned` — blue or sage
- `OTP verified` — green
- `In progress` — blue
- `Completed` — green
- `Payment pending` — amber
- `Cancelled` — red

### OTP component

Make OTP verification a first-class, high-trust component. Show the purpose, number of digits, expiry or resend action, and success state. Never expose the customer's OTP to the trainer before the trainer is physically at the location. The completion OTP must be visually distinct from arrival OTP.

### CRM metric card

Use compact cards for:

- New requests
- Today’s confirmed visits
- In-progress visits
- Payments pending
- Complaints needing attention
- Trainer availability

Each metric needs a label, current value, time scope, and direct link to the filtered list. Avoid decorative charts without a clear operational action.

### CRM table and schedule

The owner should be able to scan today’s work in one screen. Use:

- Sticky date and filter controls.
- Status-first row design.
- Customer name, locality, service, time, assigned trainer, payment state, and next action.
- Compact row height on desktop; stacked cards on mobile.
- Filters for date, status, locality, service, trainer, and payment state.
- Empty states that tell the owner what to do next.

### Trainer job card

The trainer app should show the next assigned visit first. Display customer first name, locality, service, arrival window, distance if permission is available, payment state, and the next required action. Keep “Navigate”, “Call”, “Arrived”, and “Start visit” easy to reach with one hand.

### Event card

Use `mustard` as the event accent. Include event name, date, venue, capacity or availability, fee, what is included, and “Register now”. Registration confirmation should include a QR ticket and plain-text fallback details.

### Store product card

Use the same card geometry as service cards, but make stock, price, pickup/COD/UPI options, and delivery or pickup timing visible. Do not let the store feel like a separate brand.

## Surface-specific guidance

### Public website

The homepage should use a calm cream canvas, a warm human image, and one dominant action: “Book a session”. Place trust signals near the first booking action: “Verified professionals”, “OTP-secured visits”, “Transparent prices”, and “Home, hospital, or JK Centre”.

Recommended sections:

1. Hero with booking CTA and WhatsApp/phone fallback.
2. Service cards.
3. How the verified visit works.
4. Professional trust and care-team cards.
5. Events and workshops.
6. Equipment store preview.
7. Local service area and contact details.
8. Reviews and final booking CTA.

Use images that reflect Rourkela and real service contexts when available. Avoid generic luxury-spa photography that suggests a different business model.

### Owner CRM

Use a light application shell:

- Left navigation on desktop; bottom navigation or compact drawer on mobile.
- Primary routes: Overview, Bookings, Schedule, Trainers, Customers, Payments, Events, Store, Campaigns, Complaints.
- Global search and a persistent “New booking” action.
- No marketing hero sections inside the CRM.
- Prefer lists, status badges, drawers, and confirmation dialogs.
- Show customer and booking history together so the owner can make a confident assignment.

### Trainer app

Use a high-contrast, mobile-first interface with large tap targets and minimal typing. The home screen is “Today” rather than an analytics dashboard. Use progressive disclosure: show only the next action until the trainer asks for more detail.

Required states:

- Assigned
- En route
- Arrived — request arrival OTP
- In progress — session timer
- Complete — report and completion OTP
- Payment collected or pending
- Follow-up submitted

When GPS or camera permission is unavailable, explain the fallback rather than blocking the entire workflow unless the business rule truly requires it.

## Responsive behavior and accessibility

- Minimum interactive target: 44px on touch devices.
- Maintain visible keyboard focus with `focus-ring`.
- Do not rely on color alone for status; pair colors with text and icons.
- Use semantic HTML, labels, error text, and accessible live regions for OTP and booking status updates.
- Below 768px, convert tables into stacked cards and keep the next action visible.
- Keep booking forms single-column on mobile.
- Keep bottom action bars above the safe-area inset on mobile.
- Support English first, but do not hard-code layouts that cannot accommodate longer Indian-language labels later.
- Use INR formatting consistently: `₹1,200`, with tabular numerals for totals.

## Voice and copy

Write like a helpful local service team:

- “We’ll confirm availability and assign the right professional.”
- “Your visit is protected by OTP verification.”
- “Pay online or after the session.”
- “Need help? WhatsApp us.”

Avoid:

- “Revolutionize your wellness journey.”
- “Elite practitioners” unless the claim is substantiated.
- Medical promises or guaranteed outcomes.
- Ambiguous labels such as “Proceed” when “Confirm booking” is clearer.

## Do and do not

### Do

- Combine Oura's calm wellness tone with Cal's scheduling clarity.
- Use Airbnb-like image-led cards for services and professionals.
- Use Linear-like density and status discipline in the CRM.
- Use Stripe-like price precision and payment confirmation.
- Keep the same booking status language across all three surfaces.
- Make WhatsApp and phone support visible without competing with booking.
- Design for real localities, INR, mobile networks, and human confirmation.

### Do not

- Do not mix unrelated dark mode, neon, glassmorphism, or crypto-style visuals into the product.
- Do not build three different brands for website, CRM, and trainer app.
- Do not use a giant dashboard hero with vanity metrics.
- Do not hide the owner-confirmed step behind automated language.
- Do not make a customer create an account before requesting a booking.
- Do not imply instant availability when the owner still needs to confirm.
- Do not show fake GPS, fake payment success, or fake OTP success in production.

## Implementation order for an AI coding agent

1. Create tokens and typography.
2. Build the shared shell, buttons, inputs, badges, cards, and bottom action bar.
3. Build the customer booking flow end to end.
4. Build the owner booking queue and assignment flow.
5. Build the trainer “Today” flow with OTP, timer, report, and payment states.
6. Add events, store, reviews, and marketing surfaces using the same tokens.
7. Test every state: loading, empty, error, offline, permission denied, payment pending, cancelled, and completed.

When making a visual change, update the token or shared component first. Do not patch individual pages with unrelated colors, spacing, radii, or button styles.
